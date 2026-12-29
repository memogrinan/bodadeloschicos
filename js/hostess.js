/* Motor compartido de Check-in para Hostess (Viernes Civil & Sábado Fiesta)
 * Usa Firebase Realtime Database en nodos aislados (/checkin/, /checkin_sandbox/, /checkin_roster/)
 * SIN tocar /players/ ni /inventory/ ni /redemptions/.
 */
(function () {
    "use strict";

    const CFG = window.HOSTESS_CONFIG || {
        day: "sabado",
        label: "Sábado · Boda y Fiesta",
        showTables: true,
        onlyCivil: false
    };

    const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwzF6-fMJJeXgOj3djFSm_vo1ZEteYRIj0PFXXhq_4q7eLcoCVmuTNRcKto2GSR-G8XSQ/exec";
    const HOSTESS_PIN = "trapiche";

    const firebaseConfig = {
        apiKey: "AIzaSyB66MnDDjpH7XILpVqfh2JLFz0nrPnTcSQ",
        authDomain: "boda-los-chicos.firebaseapp.com",
        databaseURL: "https://boda-los-chicos-default-rtdb.firebaseio.com",
        projectId: "boda-los-chicos",
        storageBucket: "boda-los-chicos.firebasestorage.app",
        messagingSenderId: "898026641890",
        appId: "1:898026641890:web:6467dc77ffeda37d5581bb",
        measurementId: "G-FB0N5FTMJZ"
    };

    if (!firebase.apps.length) {
        firebase.initializeApp(firebaseConfig);
    }
    const db = firebase.database();

    const LS_AUTH = "bodachicos_hostess_auth";
    const LS_PIN = "bodachicos_hostess_pin";
    const LS_STATION = "bodachicos_hostess_station";
    const LS_SANDBOX = "bodachicos_hostess_sandbox";
    const LS_ROSTER = "bodachicos_hostess_roster_v1";

    let station = sessionStorage.getItem(LS_STATION) || "Entrada 1";
    let isSandbox = sessionStorage.getItem(LS_SANDBOX) === "true";
    let currentTab = "checkin";
    let currentFilter = "all";
    let statusSubTab = "alerts";
    let selectedPartyId = null;
    let showModalPrivateInfo = false;

    let rawGuests = [];
    let lastSyncAt = null;
    let checkins = {};
    let checkinRef = null;
    let qrScanner = null;
    let isQrOpen = false;
    let toastTimer = null;

    function isPermissionError(err) {
        if (!err) return false;
        const code = (err.code || "").toString().toUpperCase();
        const msg = (err.message || String(err)).toUpperCase();
        return code === "PERMISSION_DENIED" || msg.includes("PERMISSION_DENIED");
    }

    function setPermissionWarning(show) {
        const banner = el("fbPermBanner");
        if (banner) banner.classList.toggle("hidden", !show);
    }

    function el(id) {
        return document.getElementById(id);
    }

    function escapeHtml(str) {
        return (str === undefined || str === null ? "" : String(str))
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function normalizeText(str) {
        return (str || "")
            .toString()
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .trim();
    }

    function showToast(msg) {
        const t = el("toast");
        if (!t) return;
        t.textContent = msg;
        t.classList.remove("hidden");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => t.classList.add("hidden"), 2300);
    }

    function formatShortTime(isoStr) {
        if (!isoStr) return "";
        try {
            const d = new Date(isoStr);
            if (isNaN(d.getTime())) return "";
            return d.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" });
        } catch (e) {
            return "";
        }
    }

    function getCheckinDbPath() {
        return isSandbox ? `checkin_sandbox/${CFG.day}` : `checkin/${CFG.day}`;
    }

    function getDayGuests() {
        if (CFG.onlyCivil) {
            return rawGuests.filter(g => (g.invitaCivil || "").toString().toUpperCase() === "SI");
        }
        return rawGuests.slice();
    }

    function parseTableSortKey(tableStr) {
        const raw = (tableStr || "").toString().trim();
        if (!raw) return { group: 2, num: Infinity, text: "" };
        const numMatch = raw.match(/\d+/);
        if (numMatch) {
            return { group: 1, num: parseInt(numMatch[0], 10), text: normalizeText(raw) };
        }
        // Mesas con nombre puro (ej. "Novios", "VIP") van primero alfabéticamente
        return { group: 0, num: 0, text: normalizeText(raw) };
    }

    function compareTables(a, b) {
        const ka = parseTableSortKey(a.mesas && a.mesas[0]);
        const kb = parseTableSortKey(b.mesas && b.mesas[0]);
        if (ka.group !== kb.group) return ka.group - kb.group;
        if (ka.num !== kb.num) return ka.num - kb.num;
        if (ka.text !== kb.text) return ka.text.localeCompare(kb.text);
        return normalizeText(a.nombreInvitacion).localeCompare(normalizeText(b.nombreInvitacion));
    }

    function partyHasUnconfirmed(party) {
        return party.members.some(m => getMemberRsvpStatus(m) !== "SI");
    }

    function groupByParty(guests) {
        const map = new Map();
        guests.forEach(g => {
            const pid = (g.partyId || g.guestId || "sin_party").toString().trim();
            if (!map.has(pid)) {
                map.set(pid, {
                    partyId: pid,
                    nombreInvitacion: g.nombreInvitacion || pid,
                    members: [],
                    mesas: []
                });
            }
            const p = map.get(pid);
            p.members.push(g);
            if (g.mesa && !p.mesas.includes(g.mesa)) {
                p.mesas.push(g.mesa);
            }
        });
        const list = Array.from(map.values());
        list.forEach(p => {
            p.mesas.sort((x, y) => {
                const kx = parseTableSortKey(x);
                const ky = parseTableSortKey(y);
                if (kx.group !== ky.group) return kx.group - ky.group;
                if (kx.num !== ky.num) return kx.num - ky.num;
                return kx.text.localeCompare(ky.text);
            });
        });
        if (CFG.showTables) {
            list.sort(compareTables);
        } else {
            list.sort((a, b) => normalizeText(a.nombreInvitacion).localeCompare(normalizeText(b.nombreInvitacion)));
        }
        return list;
    }

    function getPartyTablesLabel(party) {
        if (!party || !party.mesas || party.mesas.length === 0) return "Sin asignar";
        return party.mesas.join(", ");
    }

    function getPartyArrivalCounts(party) {
        let arrived = 0;
        party.members.forEach(m => {
            if (checkins[m.guestId] && checkins[m.guestId].checkedIn) arrived++;
        });
        return { arrived, total: party.members.length };
    }

    function getMemberRsvpStatus(member) {
        const raw = CFG.day === "viernes" ? (member.estadoCivil || "") : (member.estadoSabado || "");
        const upper = raw.toString().trim().toUpperCase();
        if (upper === "SI" || upper.includes(": SI")) return "SI";
        if (upper === "NO" || upper.includes(": NO")) return "NO";
        return "PENDIENTE";
    }

    // ---------------- AUTH ----------------
    function initLoginUI() {
        const buttons = document.querySelectorAll("#stationGrid .station-btn");
        buttons.forEach(btn => {
            btn.classList.toggle("active", btn.dataset.station === station);
            btn.addEventListener("click", () => {
                station = btn.dataset.station;
                buttons.forEach(b => b.classList.toggle("active", b === btn));
            });
        });

        el("loginBtn").addEventListener("click", handleLogin);
        el("pinInput").addEventListener("keydown", e => {
            if (e.key === "Enter") handleLogin();
        });
    }

    function handleLogin() {
        const pin = (el("pinInput").value || "").trim().toLowerCase();
        const err = el("loginError");
        if (pin !== HOSTESS_PIN) {
            err.textContent = "PIN incorrecto. Verifica e intenta de nuevo.";
            err.classList.remove("hidden");
            return;
        }
        err.classList.add("hidden");
        sessionStorage.setItem(LS_AUTH, "true");
        sessionStorage.setItem(LS_PIN, pin);
        sessionStorage.setItem(LS_STATION, station);
        enterApp();
    }

    function enterApp() {
        el("loginScreen").classList.add("hidden");
        el("appShell").classList.remove("hidden");
        el("stationLabel").textContent = station;

        loadCachedRoster();
        attachFirebaseListeners();
        updateSandboxUI();
        renderAll();

        // Actualización silenciosa en segundo plano desde la Trix
        syncFromTrix(true);
    }

    // ---------------- DATA & SYNC ----------------
    function loadCachedRoster() {
        try {
            const raw = localStorage.getItem(LS_ROSTER);
            if (!raw) return;
            const parsed = JSON.parse(raw);
            if (parsed && Array.isArray(parsed.guests)) {
                rawGuests = parsed.guests;
                lastSyncAt = parsed.generatedAt || null;
                updateLastSyncLabel();
            }
        } catch (e) {}
    }

    function saveCachedRoster(guests, generatedAt) {
        try {
            localStorage.setItem(LS_ROSTER, JSON.stringify({
                guests,
                generatedAt
            }));
        } catch (e) {}
    }

    function updateLastSyncLabel() {
        const lbl = el("lastSyncLabel");
        if (!lbl) return;
        lbl.textContent = lastSyncAt ? `Trix ${formatShortTime(lastSyncAt)}` : "Sin sincronizar";
    }

    function attachFirebaseListeners() {
        // Estado de conexión
        db.ref(".info/connected").on("value", snap => {
            const isOnline = snap.val() === true;
            const dot = el("connDot");
            const txt = el("connText");
            dot.classList.toggle("online", isOnline);
            dot.classList.toggle("offline", !isOnline);
            txt.textContent = isOnline ? "En línea" : "Sin señal (modo local)";
        });

        // Caché compartido de roster (sirve de respaldo si Apps Script tarda)
        db.ref("checkin_roster/latest").on("value", snap => {
            const val = snap.val();
            if (!val || !Array.isArray(val.guests) || val.guests.length === 0) return;
            if (!lastSyncAt || (val.generatedAt && val.generatedAt > lastSyncAt) || rawGuests.length === 0) {
                rawGuests = val.guests;
                lastSyncAt = val.generatedAt || lastSyncAt;
                saveCachedRoster(rawGuests, lastSyncAt);
                updateLastSyncLabel();
                renderAll();
            }
        });

        subscribeToCheckins();
    }

    function subscribeToCheckins() {
        if (checkinRef) {
            checkinRef.off();
        }
        checkinRef = db.ref(getCheckinDbPath());
        checkinRef.on("value", snap => {
            setPermissionWarning(false);
            checkins = snap.val() || {};
            renderAll();
            if (selectedPartyId && !el("partyModal").classList.contains("hidden")) {
                renderPartyModal(selectedPartyId);
            }
        }, err => {
            console.warn("Firebase checkin listener error:", err);
            if (isPermissionError(err)) {
                setPermissionWarning(true);
            } else {
                showToast("⚠️ Error de lectura en Firebase");
            }
        });
    }

    async function syncFromTrix(silent) {
        const btn = el("syncTrixBtn");
        const key = sessionStorage.getItem(LS_PIN) || HOSTESS_PIN;
        if (!silent && btn) {
            btn.disabled = true;
            btn.textContent = "⏳...";
        }

        try {
            const url = `${APPS_SCRIPT_URL}?action=hostessList&key=${encodeURIComponent(key)}&t=${Date.now()}`;
            const res = await fetch(url);
            const data = await res.json();

            if (data.status === "success" && Array.isArray(data.guests)) {
                rawGuests = data.guests;
                lastSyncAt = data.generatedAt || new Date().toISOString();
                saveCachedRoster(rawGuests, lastSyncAt);
                updateLastSyncLabel();
                renderAll();

                // Guardar espejo compartido en Firebase para las demás tablets
                db.ref("checkin_roster/latest").set({
                    version: data.version || "v3.0",
                    generatedAt: lastSyncAt,
                    totalGuests: data.guests.length,
                    guests: data.guests
                }).catch(() => {});

                if (!silent) {
                    showToast(`✓ Trix sincronizada (${rawGuests.length} invitados)`);
                }
            } else if (!silent) {
                if (data.status === "unauthorized") {
                    showToast("⚠️ PIN rechazado por Apps Script");
                } else {
                    showToast("⚠️ Publica Apps Script v3.0 para sincronizar");
                }
            }
        } catch (err) {
            if (!silent) {
                showToast("⚠️ Sin conexión con Trix (usando copia local)");
            }
        } finally {
            if (!silent && btn) {
                btn.disabled = false;
                btn.textContent = "🔄 Trix";
            }
        }
    }

    function updateSandboxUI() {
        const toggle = el("sandboxToggleBtn");
        const banner = el("sandboxBanner");
        toggle.classList.toggle("sandbox-on", isSandbox);
        toggle.textContent = isSandbox ? "🧪 En Pruebas" : "🧪 Pruebas";
        banner.classList.toggle("hidden", !isSandbox);
    }

    function toggleSandbox() {
        isSandbox = !isSandbox;
        sessionStorage.setItem(LS_SANDBOX, isSandbox ? "true" : "false");
        updateSandboxUI();
        subscribeToCheckins();
        showToast(isSandbox ? "🧪 Modo pruebas activado" : "🟢 Volviste al modo real");
    }

    function clearSandbox() {
        if (!isSandbox) return;
        if (!confirm("¿Borrar todos los registros de PRUEBA de este día? (El evento real NO se toca)")) return;
        db.ref(getCheckinDbPath()).remove()
            .then(() => showToast("🗑️ Pruebas limpiadas"))
            .catch(() => showToast("⚠️ No se pudo limpiar pruebas"));
    }

    // ---------------- RENDER: CHECK-IN (CLEAN, GUEST-SAFE) ----------------
    function renderAll() {
        if (currentTab === "checkin") {
            renderPartyList();
        } else {
            renderStatusTab();
        }
    }

    function matchesSearch(party, rawQuery) {
        const q = normalizeText(rawQuery);
        if (!q) return true;
        const tokens = q.split(/\s+/).filter(Boolean);
        const mesaText = CFG.showTables ? party.mesas.map(m => `mesa ${m} ${m}`).join(" ") : "";
        const haystack = normalizeText(
            `${party.nombreInvitacion} ${party.partyId} ${mesaText} ${party.members.map(m => m.nombre).join(" ")}`
        );
        return tokens.every(tok => haystack.includes(tok));
    }

    function renderPartyList() {
        const listEl = el("partyList");
        const q = (el("searchInput").value || "").trim();
        el("searchClearBtn").classList.toggle("hidden", q.length === 0);

        const dayGuests = getDayGuests();
        if (dayGuests.length === 0) {
            listEl.innerHTML = `<div class="empty-state">Aún no hay lista cargada.<br>Toca <strong>🔄 Trix</strong> arriba para sincronizar los invitados.</div>`;
            return;
        }

        const parties = groupByParty(dayGuests).filter(p => {
            if (!matchesSearch(p, q)) return false;
            const { arrived, total } = getPartyArrivalCounts(p);
            if (currentFilter === "pending") return arrived < total;
            if (currentFilter === "arrived") return arrived > 0;
            return true;
        });

        if (parties.length === 0) {
            listEl.innerHTML = `<div class="empty-state">No encontramos coincidencias${q ? ` para "${escapeHtml(q)}"` : ""}.</div>`;
            return;
        }

        listEl.innerHTML = parties.map(p => {
            const { arrived, total } = getPartyArrivalCounts(p);
            const isComplete = total > 0 && arrived === total;
            const isPartial = arrived > 0 && arrived < total;
            const badgeClass = isComplete ? "done" : (isPartial ? "partial" : "");
            const badgeText = isComplete ? `✓ ${arrived}/${total}` : `${arrived}/${total}`;
            const namesLine = p.members.map(m => m.nombre).join(" · ");
            let mesaHtml = "";
            if (CFG.showTables) {
                if (p.mesas.length > 0) {
                    mesaHtml = `<span class="mesa-mini">Mesa ${escapeHtml(getPartyTablesLabel(p))}</span>`;
                } else if (partyHasUnconfirmed(p)) {
                    mesaHtml = `<span class="mesa-mini warn">Por asignar</span>`;
                } else {
                    mesaHtml = `<span class="mesa-mini">Mesa s/a</span>`;
                }
            }

            return `
                <div class="party-card ${isComplete ? "complete" : ""}" data-party-id="${escapeHtml(p.partyId)}" role="button" tabindex="0">
                    <div style="min-width: 0;">
                        <div class="party-card-title">${escapeHtml(p.nombreInvitacion)}</div>
                        <p class="party-card-members">${escapeHtml(namesLine)}</p>
                    </div>
                    <div class="party-card-right">
                        ${mesaHtml}
                        <span class="arrival-badge ${badgeClass}">${escapeHtml(badgeText)}</span>
                    </div>
                </div>
            `;
        }).join("");

        listEl.querySelectorAll(".party-card").forEach(card => {
            card.addEventListener("click", () => openPartyModal(card.dataset.partyId));
            card.addEventListener("keydown", e => {
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    openPartyModal(card.dataset.partyId);
                }
            });
        });
    }

    // ---------------- PARTY MODAL (CLEAN, NO PRE-SELECTION) ----------------
    function openPartyModal(partyId) {
        selectedPartyId = partyId;
        showModalPrivateInfo = false;
        renderPartyModal(partyId);
        el("partyModal").classList.remove("hidden");
    }

    function closePartyModal() {
        selectedPartyId = null;
        showModalPrivateInfo = false;
        el("partyModal").classList.add("hidden");
    }

    function renderPartyModal(partyId) {
        const dayGuests = getDayGuests();
        const party = groupByParty(dayGuests).find(p => p.partyId.toLowerCase() === partyId.toLowerCase());
        const container = el("partyModalContent");

        if (!party) {
            container.innerHTML = `
                <div class="modal-header">
                    <h2 class="modal-party-name">No encontrado</h2>
                    <button type="button" class="modal-close" id="modalCloseBtn">&times;</button>
                </div>
                <p style="color: var(--text-muted); margin: 0;">Esta invitación no aparece en la lista de <strong>${escapeHtml(CFG.label)}</strong>.</p>
                <div class="modal-footer-row">
                    <button type="button" class="btn-done-modal" id="modalDoneBtn">Cerrar</button>
                </div>
            `;
            el("modalCloseBtn").addEventListener("click", closePartyModal);
            el("modalDoneBtn").addEventListener("click", closePartyModal);
            return;
        }

        const { arrived, total } = getPartyArrivalCounts(party);
        const remainingCount = total - arrived;
        const needsTableReview = CFG.showTables && party.mesas.length === 0 && partyHasUnconfirmed(party);

        const mesaHeroHtml = CFG.showTables
            ? (needsTableReview
                ? `
                    <div class="mesa-hero warn">
                        <div class="mesa-hero-label">Mesa asignada</div>
                        <div class="mesa-hero-value">Por asignar</div>
                        <div class="mesa-hero-note">💬 Confirmar lugar con coordinación</div>
                    </div>
                `
                : `
                    <div class="mesa-hero">
                        <div class="mesa-hero-label">Mesa asignada</div>
                        <div class="mesa-hero-value">${escapeHtml(getPartyTablesLabel(party))}</div>
                    </div>
                `)
            : "";

        let privateInfoHtml = "";
        if (showModalPrivateInfo) {
            const statusRows = party.members.map(m => {
                const st = getMemberRsvpStatus(m);
                const label = st === "SI" ? "Confirmó" : (st === "NO" ? "Declinó" : "Pendiente");
                const cls = st === "SI" ? "tag-arrived" : (st === "NO" ? "tag-declined" : "tag-pending");
                return `<div class="modal-private-row"><span>${escapeHtml(m.nombre)}</span><span class="note-tag ${cls}" style="margin:0;">${label}</span></div>`;
            }).join("");
            const allergies = party.members.filter(m => m.alergias && m.alergias.trim()).map(m => `${escapeHtml(m.nombre)}: ${escapeHtml(m.alergias)}`);
            const celebrations = Array.from(new Set(party.members.map(m => (m.celebracion || "").trim()).filter(Boolean)));
            const extraNotes = [];
            if (allergies.length) extraNotes.push(`<div style="margin-top:6px;"><span class="note-tag tag-allergy">🍽️ ${allergies.join(" · ")}</span></div>`);
            if (celebrations.length) extraNotes.push(`<div style="margin-top:4px;"><span class="note-tag tag-celebration">🎉 ${escapeHtml(celebrations.join(" · "))}</span></div>`);
            privateInfoHtml = `
                <div class="modal-private-info">
                    <div class="modal-private-title">Detalle interno (solo hostess)</div>
                    ${statusRows}
                    ${extraNotes.join("")}
                </div>
            `;
        }

        const membersHtml = party.members.map(m => {
            const rec = checkins[m.guestId];
            const isChecked = Boolean(rec && rec.checkedIn);
            const metaText = isChecked
                ? `Llegó ${formatShortTime(rec.checkedInAt)}${rec.station ? ` · ${rec.station}` : ""}`
                : "";
            return `
                <button type="button" class="member-btn ${isChecked ? "checked" : ""}" data-guest-id="${escapeHtml(m.guestId)}" data-guest-name="${escapeHtml(m.nombre)}" data-party-id="${escapeHtml(party.partyId)}">
                    <div>
                        <div>${escapeHtml(m.nombre)}</div>
                        ${metaText ? `<div class="member-meta">${escapeHtml(metaText)}</div>` : ""}
                    </div>
                    <span class="check-circle" aria-hidden="true">${isChecked ? "✓" : ""}</span>
                </button>
            `;
        }).join("");

        const markAllBtnHtml = (party.members.length >= 2 && remainingCount >= 2)
            ? `<button type="button" class="btn-mark-all" id="modalMarkAllBtn">Marcar todos (${remainingCount})</button>`
            : "";

        container.innerHTML = `
            <div class="modal-header">
                <div>
                    <h2 class="modal-party-name">${escapeHtml(party.nombreInvitacion)}</h2>
                    <div style="font-size: 0.78rem; color: var(--text-muted); margin-top: 3px;">${arrived} de ${total} presentes</div>
                </div>
                <div class="modal-header-actions">
                    <button type="button" class="modal-icon-btn ${showModalPrivateInfo ? "active" : ""}" id="modalInfoBtn" aria-label="Ver detalle interno" title="Ver estatus y notas">i</button>
                    <button type="button" class="modal-close" id="modalCloseBtn" aria-label="Cerrar">&times;</button>
                </div>
            </div>
            ${privateInfoHtml}
            ${mesaHeroHtml}
            <p class="member-instruction">Toca cada persona que acaba de llegar:</p>
            <div class="member-checkin-list">${membersHtml}</div>
            <div class="modal-footer-row">
                ${markAllBtnHtml}
                <button type="button" class="btn-done-modal" id="modalDoneBtn">Listo</button>
            </div>
        `;

        el("modalCloseBtn").addEventListener("click", closePartyModal);
        el("modalDoneBtn").addEventListener("click", closePartyModal);
        el("modalInfoBtn").addEventListener("click", () => {
            showModalPrivateInfo = !showModalPrivateInfo;
            renderPartyModal(party.partyId);
        });

        container.querySelectorAll(".member-btn").forEach(btn => {
            btn.addEventListener("click", () => {
                toggleGuestCheckin(btn.dataset.guestId, btn.dataset.guestName, btn.dataset.partyId);
            });
        });

        const markAllBtn = el("modalMarkAllBtn");
        if (markAllBtn) {
            markAllBtn.addEventListener("click", () => markAllInParty(party));
        }
    }

    function toggleGuestCheckin(guestId, guestName, partyId) {
        const prev = checkins[guestId] ? { ...checkins[guestId] } : null;
        const willCheckIn = !(prev && prev.checkedIn);
        const path = `${getCheckinDbPath()}/${guestId}`;
        const now = new Date().toISOString();

        if (willCheckIn) {
            const payload = {
                checkedIn: true,
                checkedInAt: now,
                station: station,
                partyId: partyId,
                guestName: guestName
            };
            checkins[guestId] = payload;
            showToast(`✓ ${guestName}`);
            db.ref(path).set(payload)
                .then(() => setPermissionWarning(false))
                .catch(err => {
                    if (isPermissionError(err)) {
                        if (prev) checkins[guestId] = prev;
                        else delete checkins[guestId];
                        setPermissionWarning(true);
                        showToast("🔒 Falta habilitar permisos de /checkin en Firebase");
                        if (selectedPartyId === partyId && !el("partyModal").classList.contains("hidden")) {
                            renderPartyModal(partyId);
                        }
                        renderPartyList();
                    } else {
                        showToast("⚠️ Sin conexión; se reintentará al volver la señal");
                    }
                });
        } else {
            delete checkins[guestId];
            showToast(`↩️ ${guestName} desmarcado`);
            db.ref(path).remove()
                .then(() => setPermissionWarning(false))
                .catch(err => {
                    if (isPermissionError(err)) {
                        if (prev) checkins[guestId] = prev;
                        setPermissionWarning(true);
                        showToast("🔒 Falta habilitar permisos de /checkin en Firebase");
                        if (selectedPartyId === partyId && !el("partyModal").classList.contains("hidden")) {
                            renderPartyModal(partyId);
                        }
                        renderPartyList();
                    } else {
                        showToast("⚠️ Sin conexión; se reintentará al volver la señal");
                    }
                });
        }
        renderPartyModal(partyId);
        renderPartyList();
    }

    function markAllInParty(party) {
        const now = new Date().toISOString();
        const updates = {};
        const prevMap = {};
        let count = 0;
        party.members.forEach(m => {
            if (!(checkins[m.guestId] && checkins[m.guestId].checkedIn)) {
                prevMap[m.guestId] = checkins[m.guestId] ? { ...checkins[m.guestId] } : null;
                const payload = {
                    checkedIn: true,
                    checkedInAt: now,
                    station: station,
                    partyId: party.partyId,
                    guestName: m.nombre
                };
                checkins[m.guestId] = payload;
                updates[m.guestId] = payload;
                count++;
            }
        });
        if (count > 0) {
            showToast(`✓ ${count} registrados`);
            renderPartyModal(party.partyId);
            renderPartyList();
            db.ref(getCheckinDbPath()).update(updates)
                .then(() => setPermissionWarning(false))
                .catch(err => {
                    if (isPermissionError(err)) {
                        Object.keys(prevMap).forEach(gid => {
                            if (prevMap[gid]) checkins[gid] = prevMap[gid];
                            else delete checkins[gid];
                        });
                        setPermissionWarning(true);
                        showToast("🔒 Falta habilitar permisos de /checkin en Firebase");
                        if (selectedPartyId === party.partyId && !el("partyModal").classList.contains("hidden")) {
                            renderPartyModal(party.partyId);
                        }
                        renderPartyList();
                    } else {
                        showToast("⚠️ Sin conexión; se reintentará al volver la señal");
                    }
                });
        }
    }

    // ---------------- QR SCANNER ----------------
    function parseQrPayload(rawText) {
        const txt = (rawText || "").toString().trim();
        if (!txt) return "";
        try {
            if (txt.startsWith("http://") || txt.startsWith("https://")) {
                const u = new URL(txt);
                const p = u.searchParams.get("p") || u.searchParams.get("id") || u.searchParams.get("invitado");
                if (p) return p.trim();
            }
        } catch (e) {}
        return txt;
    }

    function findPartyIdFromScan(code) {
        const norm = code.trim().toLowerCase();
        const dayGuests = getDayGuests();

        const byParty = dayGuests.find(g => (g.partyId || "").toLowerCase() === norm);
        if (byParty) return byParty.partyId;

        const byGuestId = dayGuests.find(g => {
            const gid = (g.guestId || "").toLowerCase();
            const raw = (g.rawArcadeId || "").toLowerCase();
            return gid === norm || raw === norm || (`gid_${raw}` === norm);
        });
        if (byGuestId) return byGuestId.partyId;

        // Verificar si existe en el otro día para dar mensaje claro
        const existsOtherDay = rawGuests.find(g => (g.partyId || "").toLowerCase() === norm);
        if (existsOtherDay && CFG.onlyCivil) {
            return { wrongDay: true, name: existsOtherDay.nombreInvitacion };
        }
        return null;
    }

    function openQrModal() {
        el("qrModal").classList.remove("hidden");
        el("qrStatusText").textContent = "Iniciando cámara...";
        isQrOpen = true;

        if (typeof Html5Qrcode === "undefined") {
            el("qrStatusText").textContent = "No se pudo cargar el escáner QR. Usa el buscador por nombre.";
            return;
        }

        qrScanner = new Html5Qrcode("qrReader");
        qrScanner.start(
            { facingMode: "environment" },
            { fps: 10, qrbox: { width: 240, height: 240 } },
            (decodedText) => {
                const parsed = parseQrPayload(decodedText);
                const match = findPartyIdFromScan(parsed);
                closeQrModal();

                if (match && typeof match === "object" && match.wrongDay) {
                    showToast(`⚠️ ${match.name} no está en la lista del viernes`);
                    return;
                }
                if (match) {
                    openPartyModal(match);
                } else {
                    showToast(`⚠️ No se encontró la clave "${parsed}"`);
                }
            },
            () => {}
        ).then(() => {
            if (isQrOpen) el("qrStatusText").textContent = "Apunta la cámara al código QR del invitado.";
        }).catch(() => {
            el("qrStatusText").textContent = "No pudimos acceder a la cámara. Verifica permisos o usa el buscador.";
        });
    }

    function closeQrModal() {
        isQrOpen = false;
        el("qrModal").classList.add("hidden");
        if (qrScanner) {
            const scannerRef = qrScanner;
            qrScanner = null;
            scannerRef.stop().then(() => scannerRef.clear()).catch(() => {});
        }
    }

    // ---------------- STATUS & NOTES TAB (SEPARATE FROM GUEST-FACING VIEW) ----------------
    function renderStatusTab() {
        const container = el("statusContent");
        const dayGuests = getDayGuests();

        const total = dayGuests.length;
        const confirmed = dayGuests.filter(g => getMemberRsvpStatus(g) === "SI").length;
        const declined = dayGuests.filter(g => getMemberRsvpStatus(g) === "NO").length;
        const pendingRsvp = dayGuests.filter(g => getMemberRsvpStatus(g) === "PENDIENTE").length;
        const arrivedTotal = dayGuests.filter(g => checkins[g.guestId] && checkins[g.guestId].checkedIn).length;
        const pct = confirmed > 0 ? Math.min(100, Math.round((arrivedTotal / confirmed) * 100)) : 0;

        const alertsList = dayGuests.filter(g => {
            const st = getMemberRsvpStatus(g);
            return st === "NO" || st === "PENDIENTE";
        });
        const notesList = dayGuests.filter(g => (g.alergias && g.alergias.trim()) || (g.celebracion && g.celebracion.trim()));

        const tablesTabHtml = CFG.showTables
            ? `<button type="button" class="filter-pill ${statusSubTab === "tables" ? "active" : ""}" data-subtab="tables">🪑 Por Mesas</button>`
            : "";

        let bodyHtml = "";
        if (statusSubTab === "alerts") {
            if (alertsList.length === 0) {
                bodyHtml = `<div class="empty-state">No hay invitados pendientes ni declinados en esta lista.</div>`;
            } else {
                bodyHtml = alertsList.map(g => {
                    const st = getMemberRsvpStatus(g);
                    const arrived = Boolean(checkins[g.guestId] && checkins[g.guestId].checkedIn);
                    const tag = st === "NO"
                        ? `<span class="note-tag tag-declined">Declinó en RSVP</span>`
                        : `<span class="note-tag tag-pending">Confirmación pendiente</span>`;
                    const arrivedTag = arrived ? `<span class="note-tag tag-arrived">✓ Ya llegó</span>` : "";
                    const mesaInfo = (CFG.showTables && g.mesa) ? ` · Mesa ${escapeHtml(g.mesa)}` : "";
                    return `
                        <div class="note-card">
                            <div style="font-weight: 700; color: var(--theme-primary);">${escapeHtml(g.nombre)}</div>
                            <div style="font-size: 0.8rem; color: var(--text-muted); margin: 2px 0 6px;">${escapeHtml(g.nombreInvitacion)}${mesaInfo}</div>
                            <div>${tag}${arrivedTag}</div>
                        </div>
                    `;
                }).join("");
            }
        } else if (statusSubTab === "notes") {
            if (notesList.length === 0) {
                bodyHtml = `<div class="empty-state">No hay alergias ni celebraciones especiales registradas.</div>`;
            } else {
                bodyHtml = notesList.map(g => {
                    const mesaInfo = (CFG.showTables && g.mesa) ? ` · Mesa ${escapeHtml(g.mesa)}` : "";
                    const algTag = g.alergias ? `<div style="margin-top:4px;"><span class="note-tag tag-allergy">🍽️ ${escapeHtml(g.alergias)}</span></div>` : "";
                    const celTag = g.celebracion ? `<div style="margin-top:4px;"><span class="note-tag tag-celebration">🎉 ${escapeHtml(g.celebracion)}</span></div>` : "";
                    return `
                        <div class="note-card">
                            <div style="font-weight: 700; color: var(--theme-primary);">${escapeHtml(g.nombre)}</div>
                            <div style="font-size: 0.8rem; color: var(--text-muted);">${escapeHtml(g.nombreInvitacion)}${mesaInfo}</div>
                            ${algTag}${celTag}
                        </div>
                    `;
                }).join("");
            }
        } else if (statusSubTab === "tables" && CFG.showTables) {
            const tableMap = new Map();
            dayGuests.forEach(g => {
                const key = g.mesa ? g.mesa.toString().trim() : "Sin asignar";
                if (!tableMap.has(key)) tableMap.set(key, []);
                tableMap.get(key).push(g);
            });
            const tableKeys = Array.from(tableMap.keys()).sort((a, b) => {
                if (a === "Sin asignar") return 1;
                if (b === "Sin asignar") return -1;
                const na = parseFloat(a), nb = parseFloat(b);
                if (!isNaN(na) && !isNaN(nb)) return na - nb;
                return a.localeCompare(b);
            });
            bodyHtml = tableKeys.map(tKey => {
                const members = tableMap.get(tKey);
                const arrived = members.filter(m => checkins[m.guestId] && checkins[m.guestId].checkedIn).length;
                const rows = members.map(m => {
                    const ok = Boolean(checkins[m.guestId] && checkins[m.guestId].checkedIn);
                    return `<div style="display:flex;justify-content:space-between;padding:4px 0;font-size:0.86rem;border-bottom:1px solid #f1f2ef;">
                        <span>${escapeHtml(m.nombre)}</span>
                        <span style="font-weight:700;color:${ok ? "var(--success)" : "var(--text-muted)"};">${ok ? "✓ Llegó" : "Pend."}</span>
                    </div>`;
                }).join("");
                return `
                    <div class="note-card">
                        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                            <strong style="color:var(--theme-primary);font-size:1rem;">${tKey === "Sin asignar" ? "Sin mesa asignada" : `Mesa ${escapeHtml(tKey)}`}</strong>
                            <span class="arrival-badge ${arrived === members.length ? "done" : (arrived > 0 ? "partial" : "")}">${arrived}/${members.length}</span>
                        </div>
                        ${rows}
                    </div>
                `;
            }).join("");
        }

        container.innerHTML = `
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-label">Llegaron</div>
                    <div class="stat-value" style="color: var(--success);">${arrivedTotal}</div>
                    <div class="stat-sub">${pct}% de confirmados</div>
                </div>
                <div class="stat-card">
                    <div class="stat-label">Confirmados</div>
                    <div class="stat-value">${confirmed}</div>
                    <div class="stat-sub">de ${total} en lista</div>
                </div>
                <div class="stat-card">
                    <div class="stat-label">Pendientes RSVP</div>
                    <div class="stat-value" style="color: var(--warn);">${pendingRsvp}</div>
                    <div class="stat-sub">sin respuesta</div>
                </div>
                <div class="stat-card">
                    <div class="stat-label">Declinados</div>
                    <div class="stat-value" style="color: var(--danger);">${declined}</div>
                    <div class="stat-sub">no asisten</div>
                </div>
            </div>

            <div class="progress-bar-wrap" aria-label="Progreso de llegadas">
                <div class="progress-bar-fill" style="width: ${pct}%;"></div>
            </div>

            <div class="subtab-row">
                <div class="subtabs">
                    <button type="button" class="filter-pill ${statusSubTab === "alerts" ? "active" : ""}" data-subtab="alerts">⚠️ Pendientes / Declinados (${alertsList.length})</button>
                    <button type="button" class="filter-pill ${statusSubTab === "notes" ? "active" : ""}" data-subtab="notes">🍽️ Alergias y Celebraciones (${notesList.length})</button>
                    ${tablesTabHtml}
                </div>
                <button type="button" class="export-btn" id="exportCsvBtn">📥 Exportar CSV</button>
            </div>

            ${bodyHtml}
        `;

        container.querySelectorAll("[data-subtab]").forEach(btn => {
            btn.addEventListener("click", () => {
                statusSubTab = btn.dataset.subtab;
                renderStatusTab();
            });
        });

        const exportBtn = el("exportCsvBtn");
        if (exportBtn) exportBtn.addEventListener("click", exportCsv);
    }

    function exportCsv() {
        const dayGuests = getDayGuests();
        const header = [
            "GuestID",
            "ID_Party",
            "Nombre_Invitacion",
            "Nombre",
            ...(CFG.showTables ? ["Mesa"] : []),
            "Estatus_RSVP",
            "Llego",
            "Hora_Llegada",
            "Estacion",
            "Alergias",
            "Celebracion"
        ];
        const csvEsc = (v) => `"${(v === undefined || v === null ? "" : String(v)).replace(/"/g, '""')}"`;
        const rows = [header.map(csvEsc).join(",")];

        dayGuests.forEach(g => {
            const rec = checkins[g.guestId];
            const arrived = Boolean(rec && rec.checkedIn);
            rows.push([
                g.guestId,
                g.partyId,
                g.nombreInvitacion,
                g.nombre,
                ...(CFG.showTables ? [g.mesa || ""] : []),
                getMemberRsvpStatus(g),
                arrived ? "SI" : "NO",
                arrived ? (rec.checkedInAt || "") : "",
                arrived ? (rec.station || "") : "",
                g.alergias || "",
                g.celebracion || ""
            ].map(csvEsc).join(","));
        });

        const blob = new Blob(["\uFEFF" + rows.join("\n")], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `checkin-${CFG.day}-${isSandbox ? "pruebas-" : ""}${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        showToast("📥 CSV descargado");
    }

    // ---------------- EVENTS ----------------
    function initAppEvents() {
        el("syncTrixBtn").addEventListener("click", () => syncFromTrix(false));
        el("sandboxToggleBtn").addEventListener("click", toggleSandbox);
        el("clearSandboxBtn").addEventListener("click", clearSandbox);
        el("logoutBtn").addEventListener("click", () => {
            sessionStorage.removeItem(LS_AUTH);
            sessionStorage.removeItem(LS_PIN);
            location.reload();
        });

        document.querySelectorAll(".nav-tab").forEach(tab => {
            tab.addEventListener("click", () => {
                currentTab = tab.dataset.tab;
                document.querySelectorAll(".nav-tab").forEach(t => t.classList.toggle("active", t === tab));
                el("tabCheckin").classList.toggle("hidden", currentTab !== "checkin");
                el("tabStatus").classList.toggle("hidden", currentTab !== "status");
                renderAll();
            });
        });

        el("searchInput").addEventListener("input", renderPartyList);
        el("searchClearBtn").addEventListener("click", () => {
            el("searchInput").value = "";
            el("searchInput").focus();
            renderPartyList();
        });

        document.querySelectorAll("#tabCheckin .filter-pill").forEach(pill => {
            pill.addEventListener("click", () => {
                currentFilter = pill.dataset.filter;
                document.querySelectorAll("#tabCheckin .filter-pill").forEach(p => p.classList.toggle("active", p === pill));
                renderPartyList();
            });
        });

        el("openQrBtn").addEventListener("click", openQrModal);
        el("closeQrBtn").addEventListener("click", closeQrModal);
        el("qrModal").addEventListener("click", e => {
            if (e.target === el("qrModal")) closeQrModal();
        });
        el("partyModal").addEventListener("click", e => {
            if (e.target === el("partyModal")) closePartyModal();
        });

        document.addEventListener("keydown", e => {
            if (e.key === "Escape") {
                if (!el("qrModal").classList.contains("hidden")) closeQrModal();
                else if (!el("partyModal").classList.contains("hidden")) closePartyModal();
            }
        });
    }

    document.addEventListener("DOMContentLoaded", () => {
        initLoginUI();
        initAppEvents();
        if (sessionStorage.getItem(LS_AUTH) === "true") {
            enterApp();
        }
    });
})();
