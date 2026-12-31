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

const METAS = {
    chico: 350,
    chica: 150,
    maddie: 700,
    puebla: 700
};

// CATÁLOGO OFICIAL CALIBRADO DE LA TIENDA (23 VARIANTES = 288 ARTÍCULOS TOTALES)
// Valor Total Tienda: 596,800 ChiCoins (282 disponibles invitados = 573,600 ChiCoins)
// Piso automático de bienvenida: 1,000 🪙 -> max(Arcade + Actividades, 1,000) - Canjes
// Tope de seguridad: máx. 3 premios por invitado (1 pieza por producto/grupo)
// - Nivel 1 (Exclusivo: 2,600 - 5,200 🪙): Sudaderas (30), Playeras (40), Gorras (28) -> 98 uds / 380,800 🪙 (92 inv / 357,600 🪙)
// - Nivel 2 (Premium:   1,400 - 1,600 🪙): Cosmetiquera Negra, Taza Chicoffee, Barber Neceser, Chalina, Set de Vino -> 60 uds / 90,500 🪙
// - Nivel 3 (Intermedio:1,100 - 1,200 🪙): Juego Flop, Bolsa de Yute, Vaso Cervecero, Cosmetiquera Blanca -> 45 uds / 51,500 🪙
// - Nivel 4 (Entrada:     800 - 1,000 🪙): Tote Bag (1,000), Porta Vasos / Opener / Libreta / Snap / Auch (800) -> 85 uds / 74,000 🪙
const SHOP_IMG_VERSION = "25.0";
const WELCOME_FLOOR_COINS = 1000;
const MAX_REDEMPTIONS_PER_GUEST = 3;
const DEFAULT_INVENTORY = {
    item_01_sudadera_m: {
        id: "item_01_sudadera_m",
        group: "sudadera",
        emoji: "🧥",
        image: "ImagenesWeb/Optimizadas/tienda/sudadera.png",
        tier: 1,
        name: "Sudadera Bordada (Talla M)",
        cost: 5200,
        stock: 10,
        initialStock: 10,
        order: 1
    },
    item_02_sudadera_l: {
        id: "item_02_sudadera_l",
        group: "sudadera",
        emoji: "🧥",
        image: "ImagenesWeb/Optimizadas/tienda/sudadera.png",
        tier: 1,
        name: "Sudadera Bordada (Talla L)",
        cost: 5200,
        stock: 10,
        initialStock: 10,
        order: 2
    },
    item_03_sudadera_xl: {
        id: "item_03_sudadera_xl",
        group: "sudadera",
        emoji: "🧥",
        image: "ImagenesWeb/Optimizadas/tienda/sudadera.png",
        tier: 1,
        name: "Sudadera Bordada (Talla XL)",
        cost: 5200,
        stock: 10,
        initialStock: 10,
        order: 3
    },
    item_04_playera_s: {
        id: "item_04_playera_s",
        group: "playera",
        emoji: "👕",
        image: "ImagenesWeb/Optimizadas/tienda/playera.png",
        tier: 1,
        name: "Playera Bordada (Talla S)",
        cost: 3800,
        stock: 10,
        initialStock: 10,
        order: 4
    },
    item_05_playera_m: {
        id: "item_05_playera_m",
        group: "playera",
        emoji: "👕",
        image: "ImagenesWeb/Optimizadas/tienda/playera.png",
        tier: 1,
        name: "Playera Bordada (Talla M)",
        cost: 3800,
        stock: 10,
        initialStock: 10,
        order: 5
    },
    item_06_playera_l: {
        id: "item_06_playera_l",
        group: "playera",
        emoji: "👕",
        image: "ImagenesWeb/Optimizadas/tienda/playera.png",
        tier: 1,
        name: "Playera Bordada (Talla L)",
        cost: 3800,
        stock: 10,
        initialStock: 10,
        order: 6
    },
    item_07_playera_xl: {
        id: "item_07_playera_xl",
        group: "playera",
        emoji: "👕",
        image: "ImagenesWeb/Optimizadas/tienda/playera.png",
        tier: 1,
        name: "Playera Bordada (Talla XL)",
        cost: 3800,
        stock: 10,
        initialStock: 10,
        order: 7
    },
    item_08_gorra: {
        id: "item_08_gorra",
        group: "gorra",
        emoji: "🧢",
        image: "ImagenesWeb/Optimizadas/tienda/gorra.png",
        tier: 1,
        name: "Gorra Bordada (Unitalla)",
        cost: 2600,
        stock: 28,
        initialStock: 28,
        order: 8
    },
    item_09_cosmetiquera_negra: {
        id: "item_09_cosmetiquera_negra",
        group: "cosmetiquera_negra",
        emoji: "🖤",
        image: "ImagenesWeb/Optimizadas/tienda/cosmetiquera_negra.png",
        tier: 2,
        name: "Cosmetiquera Grande Negra",
        cost: 1600,
        stock: 10,
        initialStock: 10,
        order: 9
    },
    item_10_taza_negro_matte: {
        id: "item_10_taza_negro_matte",
        group: "taza_negro_matte",
        emoji: "☕",
        image: "ImagenesWeb/Optimizadas/tienda/taza_matte.png",
        tier: 2,
        name: "Taza Negro Matte (Chicoffee)",
        cost: 1600,
        stock: 15,
        initialStock: 15,
        order: 10
    },
    item_11_barber_neceser: {
        id: "item_11_barber_neceser",
        group: "barber_neceser",
        emoji: "💈",
        image: "ImagenesWeb/Optimizadas/tienda/barber_neceser.png",
        tier: 2,
        name: "Barber Neceser",
        cost: 1500,
        stock: 15,
        initialStock: 15,
        order: 11
    },
    item_12_chalina: {
        id: "item_12_chalina",
        group: "chalina",
        emoji: "🧣",
        image: "",
        tier: 2,
        name: "Chalina",
        cost: 1400,
        stock: 10,
        initialStock: 10,
        order: 12
    },
    item_13_set_vino: {
        id: "item_13_set_vino",
        group: "set_vino",
        emoji: "🍷",
        image: "ImagenesWeb/Optimizadas/tienda/set_vino.png",
        tier: 2,
        name: "Set de Vino Caja de Madera",
        cost: 1400,
        stock: 10,
        initialStock: 10,
        order: 13
    },
    item_14_juego_flop: {
        id: "item_14_juego_flop",
        group: "juego_flop",
        emoji: "🃏",
        image: "ImagenesWeb/Optimizadas/tienda/juego_flop.png",
        tier: 3,
        name: "Juego Flop (Chicos Game Club)",
        cost: 1200,
        stock: 10,
        initialStock: 10,
        order: 14
    },
    item_15_bolsa_yute: {
        id: "item_15_bolsa_yute",
        group: "bolsa_yute",
        emoji: "👜",
        image: "ImagenesWeb/Optimizadas/tienda/bolsa_yute.png",
        tier: 3,
        name: "Bolsa de Yute Mayan",
        cost: 1200,
        stock: 10,
        initialStock: 10,
        order: 15
    },
    item_16_vaso_cervecero: {
        id: "item_16_vaso_cervecero",
        group: "vaso_cervecero",
        emoji: "🍺",
        image: "ImagenesWeb/Optimizadas/tienda/vaso_cervecero.png",
        tier: 3,
        name: "Vaso Cervecero (Social Club)",
        cost: 1100,
        stock: 15,
        initialStock: 15,
        order: 16
    },
    item_17_cosmetiquera_blanca: {
        id: "item_17_cosmetiquera_blanca",
        group: "cosmetiquera_blanca",
        emoji: "🤍",
        image: "ImagenesWeb/Optimizadas/tienda/cosmetiquera_blanca.png",
        tier: 3,
        name: "Cosmetiquera Chica Blanca",
        cost: 1100,
        stock: 10,
        initialStock: 10,
        order: 17
    },
    item_18_tote_bag: {
        id: "item_18_tote_bag",
        group: "tote_bag",
        emoji: "🛍️",
        image: "ImagenesWeb/Optimizadas/tienda/tote_bag.png",
        tier: 4,
        name: "Tote Bag (Chicos Club)",
        cost: 1000,
        stock: 30,
        initialStock: 30,
        order: 18
    },
    item_19_porta_vasos: {
        id: "item_19_porta_vasos",
        group: "porta_vasos",
        emoji: "🥃",
        image: "ImagenesWeb/Optimizadas/tienda/porta_vasos.png",
        tier: 4,
        name: "Porta Vasos Porso",
        cost: 800,
        stock: 10,
        initialStock: 10,
        order: 19
    },
    item_20_destapador_opener: {
        id: "item_20_destapador_opener",
        group: "destapador_opener",
        emoji: "🍺",
        image: "ImagenesWeb/Optimizadas/tienda/destapador_opener.png",
        tier: 4,
        name: "Destapador Opener (Metálico)",
        cost: 800,
        stock: 15,
        initialStock: 15,
        order: 20
    },
    item_21_libreta_lamba: {
        id: "item_21_libreta_lamba",
        group: "libreta_lamba",
        emoji: "📓",
        image: "ImagenesWeb/Optimizadas/tienda/libreta_lamba.png",
        tier: 4,
        name: "Libreta Lamba (Maddie)",
        cost: 800,
        stock: 10,
        initialStock: 10,
        order: 21
    },
    item_22_destapador_snap: {
        id: "item_22_destapador_snap",
        group: "destapador_snap",
        emoji: "🍾",
        image: "ImagenesWeb/Optimizadas/tienda/destapador_snap.png",
        tier: 4,
        name: "Destapador Snap (Madera)",
        cost: 800,
        stock: 10,
        initialStock: 10,
        order: 22
    },
    item_23_auch: {
        id: "item_23_auch",
        group: "auch",
        emoji: "🩹",
        image: "ImagenesWeb/Optimizadas/tienda/auch.png",
        tier: 4,
        name: "Auch (Recovery Club)",
        cost: 800,
        stock: 10,
        initialStock: 10,
        order: 23
    }
};

// CONFIGURACIÓN DE PREMIOS DEL RANKING (Corte Sábado 13 Feb 2027 12:00 PM CDMX — comunicado como 11:59 AM)
const RANKING_CUTOFF_ISO = "2027-02-13T12:00:00-06:00";
const RANKING_CUTOFF_TS = Date.parse(RANKING_CUTOFF_ISO);
const EXCLUDED_AWARD_GIDS = new Set(["GID_001", "GID_002"]);
const GLOBAL_AWARD_BONUSES = { 1: 5000, 2: 4000, 3: 3000, 4: 2500, 5: 2000 };
const GAME_AWARD_BONUSES = { 1: 1000, 2: 700, 3: 500 };
const AWARD_LOG_KEY = "award_ranking_2027";
const AWARDS_LOCK_KEY = "__awards_lock__";

function getDefaultInventoryStats() {
    const list = Object.values(DEFAULT_INVENTORY);
    let totalUnits = 0;
    let totalValue = 0;
    list.forEach(it => {
        totalUnits += (parseInt(it.initialStock) || 0);
        totalValue += (parseInt(it.initialStock) || 0) * (parseInt(it.cost) || 0);
    });
    return { totalUnits, totalVariants: list.length, totalValue };
}

function inferItemTier(item) {
    if (item && Number(item.tier) >= 1 && Number(item.tier) <= 4) return Number(item.tier);
    const c = parseInt(item?.cost) || 0;
    if (c >= 2500) return 1;
    if (c >= 1400) return 2;
    if (c >= 1100) return 3;
    return 4;
}

function renderItemThumbHtml(item, sizeClass = "w-11 h-11") {
    const fallbackEmoji = item?.emoji || "🎁";
    const imgPath = item?.image ? `${item.image}?v=${SHOP_IMG_VERSION}` : "";
    if (!imgPath) {
        return `<div class="${sizeClass} rounded-xl bg-[#f5f2ea] border border-[#52582f]/10 flex items-center justify-center text-xl shrink-0">${fallbackEmoji}</div>`;
    }
    return `
        <div class="${sizeClass} rounded-xl bg-[#f5f2ea] border border-[#52582f]/10 p-1 flex items-center justify-center shrink-0 overflow-hidden">
            <img src="${imgPath}" alt="${String(item.name || '').replace(/"/g, '&quot;')}" loading="lazy" class="w-full h-full object-contain drop-shadow-[0_1px_2px_rgba(0,0,0,0.12)]" onerror="this.style.display='none'; if(this.nextElementSibling) this.nextElementSibling.classList.remove('hidden');">
            <span class="hidden text-lg leading-none">${fallbackEmoji}</span>
        </div>
    `;
}

let allPlayers = {};
let allInventory = JSON.parse(JSON.stringify(DEFAULT_INVENTORY));
let selectedPlayerKey = null;
let activeTierFilter = 0;
let awardsLockState = null;
let isDistributingAwards = false;
let isRedeeming = false;
let isSandboxMode = sessionStorage.getItem("bodachicos_admin_sandbox") === "true";
let currentInventoryRef = null;
let currentPlayersRef = null;
let hasAttemptedInventoryInit = false;
let lastPlayersSerialized = "";

const LS_SANDBOX_PLAYERS = "bodachicos_sandbox_players_v1";
const LS_SANDBOX_INVENTORY = "bodachicos_sandbox_inventory_v4";
const LS_PROD_INVENTORY_CACHE = "bodachicos_prod_inventory_v4";
const LS_SANDBOX_AWARDS_LOCK = "bodachicos_sandbox_awards_lock_v1";

// LISTA OFICIAL DE INVITADOS (TRIX) PARA ACTIVAR SIN DUPLICADOS NI STAND_*
const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwzF6-fMJJeXgOj3djFSm_vo1ZEteYRIj0PFXXhq_4q7eLcoCVmuTNRcKto2GSR-G8XSQ/exec";
const TRIX_ROSTER_KEY = "trapiche";
const LS_TRIX_ROSTER = "bodachicos_admin_trix_roster_v1";
let trixRoster = [];
let isTrixRosterLoading = false;
let trixRosterLoaded = false;

function escapeHtml(str) {
    return (str === undefined || str === null ? "" : String(str))
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function getNormalizedGuestKey(rawId) {
    const clean = String(rawId || "").trim();
    if (!clean) return "";
    if (clean.toUpperCase().startsWith("GID_")) return "GID_" + clean.slice(4);
    return "GID_" + clean;
}

function hasCustomGamerTag(p) {
    return Boolean(p && typeof p.gamerTag === "string" && p.gamerTag.trim().length > 0);
}

function getPlayerDisplayTag(p, fallbackKey) {
    if (hasCustomGamerTag(p)) return p.gamerTag.trim();
    if (p && p.realName && p.realName !== "Invitado No Registrado" && String(p.realName).trim()) {
        return String(p.realName).trim();
    }
    return String(fallbackKey || "");
}

function normalizeTrixRosterList(list) {
    if (!Array.isArray(list)) return [];
    const seen = new Set();
    const out = [];
    list.forEach(g => {
        if (!g || typeof g !== "object") return;
        const gid = getNormalizedGuestKey(g.guestId || g.rawArcadeId);
        const nombre = String(g.nombre || g.realName || "").trim();
        if (!gid || !nombre || seen.has(gid)) return;
        seen.add(gid);
        out.push({
            guestId: gid,
            partyId: String(g.partyId || "general").trim() || "general",
            nombre,
            nombreInvitacion: String(g.nombreInvitacion || "").trim(),
            estadoSabado: String(g.estadoSabado || "").trim().toUpperCase(),
            mesa: String(g.mesa || "").trim()
        });
    });
    return out;
}

function loadCachedTrixRoster() {
    try {
        const raw = localStorage.getItem(LS_TRIX_ROSTER);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.guests) && parsed.guests.length > 0) {
            trixRoster = normalizeTrixRosterList(parsed.guests);
            trixRosterLoaded = trixRoster.length > 0;
        }
    } catch (e) {}
}

function attachTrixRosterListener() {
    try {
        db.ref("checkin_roster/latest").on("value", snap => {
            const val = snap.val();
            if (!val || !Array.isArray(val.guests) || val.guests.length === 0) return;
            const normalized = normalizeTrixRosterList(val.guests);
            if (normalized.length > 0) {
                trixRoster = normalized;
                trixRosterLoaded = true;
                try {
                    localStorage.setItem(LS_TRIX_ROSTER, JSON.stringify({
                        guests: trixRoster,
                        generatedAt: val.generatedAt || new Date().toISOString()
                    }));
                } catch (e) {}
                renderTrixGuestSuggestions();
                renderPlayersTable();
            }
        }, () => {});
    } catch (e) {}
}

async function syncTrixRoster(silent) {
    if (isTrixRosterLoading) return;
    isTrixRosterLoading = true;
    const syncBtn = document.getElementById("syncTrixRosterBtn");
    if (syncBtn && !silent) {
        syncBtn.disabled = true;
        syncBtn.innerText = "⏳";
    }
    try {
        const url = `${APPS_SCRIPT_URL}?action=hostessList&key=${encodeURIComponent(TRIX_ROSTER_KEY)}&t=${Date.now()}`;
        const res = await fetch(url);
        const data = await res.json();
        if (data && data.status === "success" && Array.isArray(data.guests)) {
            const normalized = normalizeTrixRosterList(data.guests);
            if (normalized.length > 0) {
                trixRoster = normalized;
                trixRosterLoaded = true;
                const generatedAt = data.generatedAt || new Date().toISOString();
                try {
                    localStorage.setItem(LS_TRIX_ROSTER, JSON.stringify({
                        guests: trixRoster,
                        generatedAt
                    }));
                } catch (e) {}
                if (!isSandboxMode) {
                    db.ref("checkin_roster/latest").set({
                        version: data.version || "v3.0",
                        generatedAt,
                        totalGuests: data.guests.length,
                        guests: data.guests
                    }).catch(() => {});
                }
                renderTrixGuestSuggestions();
                renderPlayersTable();
            }
        }
    } catch (err) {
        console.warn("Aviso al sincronizar lista de la Trix:", err);
        if (!silent) {
            showStandAlert({
                title: "Lista en modo local",
                message: "No se pudo actualizar desde la Trix en este momento. Seguiremos usando la copia guardada.",
                icon: "⚠️",
                tone: "amber"
            });
        }
    } finally {
        isTrixRosterLoading = false;
        if (syncBtn) {
            syncBtn.disabled = false;
            syncBtn.innerText = "🔄";
        }
        renderTrixGuestSuggestions();
    }
}

function getItemProductGroup(itemOrRef) {
    if (!itemOrRef) return "";
    if (itemOrRef.productGroup && String(itemOrRef.productGroup).trim()) {
        return String(itemOrRef.productGroup).trim().toLowerCase();
    }
    if (itemOrRef.group && String(itemOrRef.group).trim()) {
        return String(itemOrRef.group).trim().toLowerCase();
    }
    const id = String(itemOrRef.itemId || itemOrRef.id || "").trim();
    if (id && allInventory && allInventory[id] && allInventory[id].group) {
        return String(allInventory[id].group).trim().toLowerCase();
    }
    if (id && DEFAULT_INVENTORY[id] && DEFAULT_INVENTORY[id].group) {
        return String(DEFAULT_INVENTORY[id].group).trim().toLowerCase();
    }
    const nm = normalizeSearchText(itemOrRef.itemName || itemOrRef.name || "");
    if (nm.includes("sudadera")) return "sudadera";
    if (nm.includes("playera")) return "playera";
    return id || nm;
}

function getPlayerRedeemedGroups(player) {
    const groups = new Set();
    if (!player || !player.redemptionLogs || typeof player.redemptionLogs !== "object") {
        return groups;
    }
    Object.values(player.redemptionLogs).forEach(entry => {
        if (!entry || typeof entry !== "object") return;
        if (entry.reverted || entry.type === "reversal" || (parseInt(entry.cost) || 0) <= 0) return;
        const g = getItemProductGroup(entry);
        if (g) groups.add(g);
    });
    return groups;
}

function cloneDeep(obj) {
    return JSON.parse(JSON.stringify(obj || {}));
}

function getLocalSandboxPlayers() {
    try {
        const raw = localStorage.getItem(LS_SANDBOX_PLAYERS);
        return raw ? JSON.parse(raw) : null;
    } catch (e) {
        return null;
    }
}

function saveLocalSandboxPlayers(map) {
    try {
        localStorage.setItem(LS_SANDBOX_PLAYERS, JSON.stringify(map || {}));
    } catch (e) {}
}

function getLocalInventoryCache(forSandbox) {
    try {
        const key = forSandbox ? LS_SANDBOX_INVENTORY : LS_PROD_INVENTORY_CACHE;
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : null;
    } catch (e) {
        return null;
    }
}

function saveLocalInventoryCache(forSandbox, invMap) {
    try {
        const key = forSandbox ? LS_SANDBOX_INVENTORY : LS_PROD_INVENTORY_CACHE;
        localStorage.setItem(key, JSON.stringify(invMap || DEFAULT_INVENTORY));
    } catch (e) {}
}

// Envuelve el inventario con propiedades válidas de jugador por si las reglas .validate de /players/$id las exigen
function wrapInventoryNodeForFirebase(invItems) {
    return {
        gamerTag: "__inventory__",
        guestId: "__inventory__",
        realName: "__system__",
        partyId: "system",
        scores: { chico: 0, chica: 0, maddie: 0, puebla: 0 },
        chiCoins: { chico: 0, chica: 0, maddie: 0, puebla: 0 },
        bonusCoins: 0,
        adminBonus: 0,
        totalChiCoins: 0,
        totalScore: 0,
        timePlayedSeconds: 0,
        lastUpdated: Date.now(),
        items: invItems
    };
}

function unwrapInventoryNode(rawVal) {
    if (!rawVal || typeof rawVal !== "object") return null;
    if (rawVal.items && typeof rawVal.items === "object") {
        return rawVal.items;
    }
    // Si tiene llaves directas item_*
    const hasDirectItems = Object.keys(rawVal).some(k => k.startsWith("item_"));
    if (hasDirectItems) {
        const extracted = {};
        Object.keys(rawVal).forEach(k => {
            if (k.startsWith("item_") && rawVal[k] && typeof rawVal[k] === "object") {
                extracted[k] = rawVal[k];
            }
        });
        return Object.keys(extracted).length > 0 ? extracted : null;
    }
    return null;
}

const OLD_METAS_V1 = { chico: 350, chica: 30, maddie: 25, puebla: 200 };

function calcCoinsWithTarget(scoreVal, target) {
    if (!scoreVal || scoreVal <= 0) return 0;
    if (scoreVal < target) {
        return Math.floor((scoreVal / target) * 1000);
    }
    const extraRatio = (scoreVal - target) / target;
    const extraCoins = Math.min(500, Math.floor(500 * (extraRatio / (extraRatio + (2 / 3)))));
    return 1000 + extraCoins;
}

function scalePueblaV1ToV2(oldPueblaScore) {
    const s = parseInt(oldPueblaScore) || 0;
    if (s <= 0) return 0;
    const targetCoins = calcCoinsWithTarget(s, OLD_METAS_V1.puebla);
    let scaled = Math.round(s * 3.5);
    while (calcCoinsWithTarget(scaled, METAS.puebla) < targetCoins) {
        scaled++;
    }
    while (calcCoinsWithTarget(scaled, METAS.puebla) > targetCoins && scaled > 0) {
        scaled--;
    }
    return scaled;
}

function normalizePlayerRecordScale(node) {
    if (!node || typeof node !== "object" || !node.scores || typeof node.scores !== "object") return node;
    const coins = node.chiCoins || {};
    let changed = false;

    const scaleMap = {
        chica: (val) => val * 5,
        maddie: (val) => val * 28,
        puebla: (val) => scalePueblaV1ToV2(val)
    };

    ["chica", "maddie", "puebla"].forEach(g => {
        const s = parseInt(node.scores[g]) || 0;
        if (s <= 0) return;
        const savedCoin = parseInt(coins[g]) || 0;
        if (savedCoin > 0) {
            const cV1 = calcCoinsWithTarget(s, OLD_METAS_V1[g]);
            const cV2 = calcCoinsWithTarget(s, METAS[g]);
            if (Math.abs(cV1 - savedCoin) < Math.abs(cV2 - savedCoin)) {
                node.scores[g] = scaleMap[g](s);
                changed = true;
            }
        } else if (g === "maddie" && s < 28) {
            node.scores[g] = scaleMap[g](s);
            changed = true;
        }
    });

    if (changed) {
        node.totalScore = (parseInt(node.scores.chico) || 0) +
            (parseInt(node.scores.chica) || 0) +
            (parseInt(node.scores.maddie) || 0) +
            (parseInt(node.scores.puebla) || 0);
    }
    return node;
}

function extractCleanPlayers(rawMap) {
    const clean = {};
    if (!rawMap || typeof rawMap !== "object") return clean;
    Object.keys(rawMap).forEach(k => {
        if (k.startsWith("__") || k.startsWith("item_")) return;
        const node = rawMap[k];
        if (!node || typeof node !== "object") return;
        if (node.gamerTag === "__inventory__" || node.realName === "__system__") return;
        if (node.gamerTag !== undefined || node.scores !== undefined || node.totalChiCoins !== undefined || node.realName !== undefined) {
            clean[k] = normalizePlayerRecordScale(node);
        }
    });
    return clean;
}

document.addEventListener("DOMContentLoaded", async () => {
    const authed = await checkAdminAuth();
    if (!authed) return;
    updateEnvironmentUI();

    const tableBody = document.getElementById("playersTableBody");
    if (tableBody) {
        tableBody.addEventListener("click", (e) => {
            const row = e.target.closest("tr[data-player-key]");
            if (row && row.dataset.playerKey) {
                selectPlayer(decodeURIComponent(row.dataset.playerKey));
            }
        });
    }

    // Sincronizar cambios entre pestañas cuando se usa el modo Sandbox en el mismo navegador
    window.addEventListener("storage", (e) => {
        if (!isSandboxMode) return;
        if (e.key === LS_SANDBOX_PLAYERS) {
            const localPlayers = getLocalSandboxPlayers();
            if (localPlayers) {
                allPlayers = extractCleanPlayers(localPlayers);
                renderPlayersTable();
                if (selectedPlayerKey && allPlayers[selectedPlayerKey]) {
                    selectPlayer(selectedPlayerKey, true);
                }
            }
        } else if (e.key === LS_SANDBOX_INVENTORY) {
            const localInv = getLocalInventoryCache(true);
            if (localInv) {
                allInventory = localInv;
                updateLiveInventoryBanner();
                renderRedeemableItems();
                renderInventoryManagerTable();
            }
        }
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            toggleStaffGuideModal(false);
        }
    });

    loadCachedTrixRoster();
    attachTrixRosterListener();
    syncTrixRoster(true);

    listenToInventory();
    listenToPlayers();
});

// ==========================================
// DIÁLOGO ELEGANTE UNIFICADO (REEMPLAZA alert / confirm / prompt)
// ==========================================
let standDialogActiveClose = null;

function toggleStandDialogPassword() {
    const inp = document.getElementById("standDialogInput");
    const btn = document.getElementById("standDialogTogglePwd");
    if (!inp) return;
    if (inp.type === "password") {
        inp.type = "text";
        if (btn) btn.innerText = "🙈";
    } else {
        inp.type = "password";
        if (btn) btn.innerText = "👁️";
    }
    if (typeof inp.focus === "function") inp.focus();
}
window.toggleStandDialogPassword = toggleStandDialogPassword;

function openStandDialog(opts) {
    const cfg = opts || {};
    const dialog = document.getElementById("standDialog");
    if (!dialog) {
        return Promise.resolve(cfg.mode === "prompt" ? null : (cfg.mode === "confirm" ? false : undefined));
    }

    // Si hubiera otro diálogo abierto, cerrarlo limpiamente antes
    if (standDialogActiveClose) {
        const prevClose = standDialogActiveClose;
        standDialogActiveClose = null;
        prevClose(cfg.mode === "prompt" ? null : false);
    }

    const iconWrap = document.getElementById("standDialogIconWrap");
    const iconEl = document.getElementById("standDialogIcon");
    const titleEl = document.getElementById("standDialogTitle");
    const detailEl = document.getElementById("standDialogDetail");
    const msgEl = document.getElementById("standDialogMessage");
    const inputWrap = document.getElementById("standDialogInputWrap");
    const inputEl = document.getElementById("standDialogInput");
    const togglePwdBtn = document.getElementById("standDialogTogglePwd");
    const errEl = document.getElementById("standDialogError");
    const cancelBtn = document.getElementById("standDialogCancelBtn");
    const confirmBtn = document.getElementById("standDialogConfirmBtn");

    const tone = cfg.tone || "olivo";
    const iconBgMap = {
        olivo: "w-10 h-10 rounded-2xl bg-[#52582f]/10 flex items-center justify-center text-xl shrink-0",
        success: "w-10 h-10 rounded-2xl bg-emerald-100 flex items-center justify-center text-xl shrink-0",
        amber: "w-10 h-10 rounded-2xl bg-amber-100 flex items-center justify-center text-xl shrink-0",
        danger: "w-10 h-10 rounded-2xl bg-rose-100 flex items-center justify-center text-xl shrink-0"
    };
    const confirmClassMap = {
        olivo: "bg-[#52582f] hover:bg-opacity-90 active:scale-[0.98] text-white font-bold px-4 py-2.5 rounded-xl text-xs transition shadow-sm cursor-pointer",
        success: "bg-[#52582f] hover:bg-opacity-90 active:scale-[0.98] text-white font-bold px-4 py-2.5 rounded-xl text-xs transition shadow-sm cursor-pointer",
        amber: "bg-[#52582f] hover:bg-opacity-90 active:scale-[0.98] text-white font-bold px-4 py-2.5 rounded-xl text-xs transition shadow-sm cursor-pointer",
        danger: "bg-rose-600 hover:bg-rose-700 active:scale-[0.98] text-white font-bold px-4 py-2.5 rounded-xl text-xs transition shadow-sm cursor-pointer"
    };

    if (iconWrap) iconWrap.className = iconBgMap[tone] || iconBgMap.olivo;
    if (iconEl) iconEl.innerText = cfg.icon || (tone === "danger" ? "⚠️" : (tone === "success" ? "✅" : "✨"));
    if (titleEl) titleEl.innerText = cfg.title || "Stand de los Chicos";

    if (detailEl) {
        if (cfg.detailHtml) {
            detailEl.innerHTML = cfg.detailHtml;
            detailEl.classList.remove("hidden");
        } else if (cfg.detail) {
            detailEl.innerText = cfg.detail;
            detailEl.classList.remove("hidden");
        } else {
            detailEl.innerHTML = "";
            detailEl.classList.add("hidden");
        }
    }

    if (msgEl) {
        msgEl.innerText = cfg.message || "";
        msgEl.classList.toggle("hidden", !cfg.message);
    }

    const isPrompt = cfg.mode === "prompt";
    const isAlert = cfg.mode === "alert";
    const cancelable = cfg.cancelable !== false;

    if (inputWrap && inputEl) {
        inputWrap.classList.toggle("hidden", !isPrompt);
        inputEl.value = isPrompt ? String(cfg.defaultValue || "") : "";
        inputEl.placeholder = cfg.placeholder || "";
        inputEl.type = cfg.isPassword ? "password" : "text";
        if (togglePwdBtn) {
            togglePwdBtn.classList.toggle("hidden", !cfg.isPassword);
            togglePwdBtn.innerText = "👁️";
        }
    }
    if (errEl) {
        errEl.innerText = "";
        errEl.classList.add("hidden");
    }

    if (cancelBtn) {
        cancelBtn.classList.toggle("hidden", isAlert || !cancelable);
        cancelBtn.innerText = cfg.cancelText || "Cancelar";
    }
    if (confirmBtn) {
        confirmBtn.className = confirmClassMap[tone] || confirmClassMap.olivo;
        confirmBtn.innerText = cfg.confirmText || (isAlert ? "Entendido" : "Aceptar");
    }

    return new Promise((resolve) => {
        let settled = false;
        const finish = (value) => {
            if (settled) return;
            settled = true;
            standDialogActiveClose = null;
            if (typeof dialog.close === "function" && dialog.open) {
                try { dialog.close(); } catch (e) {}
            }
            dialog.classList.add("hidden");
            dialog.classList.remove("fixed", "inset-0", "z-[100]", "flex", "items-center", "justify-center", "bg-black/50", "p-4");
            dialog.onclick = null;
            dialog.oncancel = null;
            if (cancelBtn) cancelBtn.onclick = null;
            if (confirmBtn) confirmBtn.onclick = null;
            if (inputEl) inputEl.onkeydown = null;
            resolve(value);
        };

        standDialogActiveClose = finish;

        if (cancelBtn) {
            cancelBtn.onclick = () => finish(isPrompt ? null : false);
        }
        if (confirmBtn) {
            confirmBtn.onclick = () => {
                if (isPrompt) {
                    const val = inputEl ? inputEl.value : "";
                    if (cfg.required && !String(val).trim()) {
                        if (errEl) {
                            errEl.innerText = "Por favor llena este campo para continuar.";
                            errEl.classList.remove("hidden");
                        }
                        if (inputEl && typeof inputEl.focus === "function") inputEl.focus();
                        return;
                    }
                    finish(val);
                } else {
                    finish(true);
                }
            };
        }
        if (inputEl) {
            inputEl.onkeydown = (e) => {
                if (e.key === "Enter") {
                    e.preventDefault();
                    if (confirmBtn && typeof confirmBtn.click === "function") confirmBtn.click();
                    else if (confirmBtn && typeof confirmBtn.onclick === "function") confirmBtn.onclick();
                } else if (e.key === "Escape" && cancelable) {
                    e.preventDefault();
                    finish(null);
                }
            };
        }
        dialog.oncancel = (e) => {
            if (e && typeof e.preventDefault === "function") e.preventDefault();
            if (cancelable || isAlert) {
                finish(isPrompt ? null : (isAlert ? undefined : false));
            }
        };
        dialog.onclick = (e) => {
            if (e.target === dialog && (cancelable || isAlert)) {
                finish(isPrompt ? null : (isAlert ? undefined : false));
            }
        };

        dialog.classList.remove("hidden");
        if (typeof dialog.showModal === "function") {
            try {
                if (!dialog.open) dialog.showModal();
            } catch (e) {
                dialog.classList.add("fixed", "inset-0", "z-[100]", "flex", "items-center", "justify-center", "bg-black/50", "p-4");
            }
        } else {
            dialog.classList.add("fixed", "inset-0", "z-[100]", "flex", "items-center", "justify-center", "bg-black/50", "p-4");
        }

        if (isPrompt && inputEl && typeof inputEl.focus === "function") {
            setTimeout(() => { try { inputEl.focus(); } catch (e) {} }, 40);
        } else if (confirmBtn && typeof confirmBtn.focus === "function") {
            setTimeout(() => { try { confirmBtn.focus(); } catch (e) {} }, 40);
        }
    });
}

function showStandAlert(optsOrMsg) {
    if (typeof optsOrMsg === "string") {
        const raw = optsOrMsg.trim();
        let icon = "ℹ️";
        let tone = "olivo";
        let title = "Aviso";
        if (raw.startsWith("✅")) { icon = "✅"; tone = "success"; title = "¡Listo!"; }
        else if (raw.startsWith("⚠️")) { icon = "⚠️"; tone = "amber"; title = "Atención"; }
        else if (raw.startsWith("❌") || raw.startsWith("🚨")) { icon = "⚠️"; tone = "danger"; title = "No se pudo completar"; }
        const cleaned = raw.replace(/^(✅|⚠️|❌|🚨|ℹ️)\s*/, "");
        return openStandDialog({ mode: "alert", title, message: cleaned, icon, tone, confirmText: "Entendido" });
    }
    return openStandDialog(Object.assign({ mode: "alert", confirmText: "Entendido" }, optsOrMsg || {}));
}

function showStandConfirm(opts) {
    return openStandDialog(Object.assign({ mode: "confirm", confirmText: "Aceptar", cancelText: "Cancelar" }, opts || {}));
}

function showStandPrompt(opts) {
    return openStandDialog(Object.assign({ mode: "prompt", confirmText: "Continuar", cancelText: "Cancelar" }, opts || {}));
}

const STAFF_PASSWORD = "souvenir";
const MASTER_ADMIN_PASSWORD = "Chicos0212";
let adminToolsUnlocked = false;

async function checkAdminAuth() {
    const appEl = document.getElementById("adminAppContainer");
    if (sessionStorage.getItem("bodachicos_admin_auth") === "true") {
        if (appEl) appEl.classList.remove("hidden");
        return true;
    }
    if (appEl) appEl.classList.add("hidden");
    const pass = await showStandPrompt({
        title: "Acceso al Stand",
        message: "Ingresa la contraseña del Stand para continuar.",
        placeholder: "Contraseña",
        isPassword: true,
        icon: "🔐",
        tone: "olivo",
        confirmText: "Entrar",
        cancelText: "Ir al Arcade"
    });
    if (pass && (pass.trim() === MASTER_ADMIN_PASSWORD || pass.trim().toLowerCase() === STAFF_PASSWORD)) {
        sessionStorage.setItem("bodachicos_admin_auth", "true");
        if (appEl) appEl.classList.remove("hidden");
        return true;
    }
    await showStandAlert({
        title: "Acceso denegado",
        message: pass === null ? "Regresando al Arcade..." : "La contraseña ingresada no es correcta.",
        icon: "🔒",
        tone: "danger",
        confirmText: "Entendido"
    });
    window.location.href = "juegos.html";
    return false;
}

async function requireMasterAdminPassword(actionLabel, forcePrompt = false) {
    if (!forcePrompt && adminToolsUnlocked) return true;
    const pass = await showStandPrompt({
        title: "Clave de Administrador",
        message: `Solo novios · ${actionLabel}`,
        placeholder: "Contraseña maestra",
        isPassword: true,
        icon: "🔒",
        tone: "amber",
        confirmText: "Autorizar",
        cancelText: "Cancelar"
    });
    if (pass === null) return false;
    if (pass.trim() === MASTER_ADMIN_PASSWORD) {
        return true;
    }
    await showStandAlert({
        title: "Sin autorización",
        message: "Contraseña de administrador incorrecta. La clave del staff no tiene permiso para esta acción.",
        icon: "🔒",
        tone: "danger"
    });
    return false;
}

function handleAdminToolsSummaryClick(event) {
    const details = document.getElementById("adminToolsDetails");
    if (!details) return true;
    if (!details.open) {
        if (event && typeof event.preventDefault === "function") event.preventDefault();
        (async () => {
            const ok = await requireMasterAdminPassword("abrir Herramientas de Administrador", true);
            if (ok) {
                adminToolsUnlocked = true;
                details.open = true;
            }
        })();
        return false;
    }
    // Al cerrar el panel, vuelve a bloquearse automáticamente
    adminToolsUnlocked = false;
    return true;
}
window.handleAdminToolsSummaryClick = handleAdminToolsSummaryClick;

function updateEnvironmentUI() {
    const banner = document.getElementById("sandboxActiveBanner");
    const btn = document.getElementById("envModeToggleBtn");
    const label = document.getElementById("envModeToggleLabel");
    const arcadeLink = document.getElementById("goToArcadeLink");

    if (isSandboxMode) {
        if (banner) banner.classList.remove("hidden");
        if (btn) {
            btn.className = "inline-flex items-center px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-purple-600 hover:bg-purple-500 text-white border border-purple-300 transition cursor-pointer shadow-xs";
        }
        if (label) {
            label.innerText = "🧪 Pruebas (Volver a Prod)";
        }
        if (arcadeLink) {
            arcadeLink.href = "juegos.html?sandbox=1";
            arcadeLink.innerText = "🎮 Arcade Sandbox";
        }
    } else {
        if (banner) banner.classList.add("hidden");
        if (btn) {
            btn.className = "inline-flex items-center px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-white/15 hover:bg-white/25 text-white border border-white/25 transition cursor-pointer";
        }
        if (label) {
            label.innerText = "🟢 Producción (Ir a Pruebas)";
        }
        if (arcadeLink) {
            arcadeLink.href = "juegos.html";
            arcadeLink.innerText = "🎮 Arcade";
        }
    }
}

async function toggleSandboxMode() {
    isSandboxMode = !isSandboxMode;
    sessionStorage.setItem("bodachicos_admin_sandbox", isSandboxMode ? "true" : "false");

    selectedPlayerKey = null;
    lastPlayersSerialized = "";
    const noSelEl = document.getElementById("noSelectionState");
    if (noSelEl) noSelEl.classList.remove("hidden");
    const selState = document.getElementById("selectionState");
    if (selState) {
        selState.classList.add("hidden");
        selState.classList.remove("flex");
    }

    updateEnvironmentUI();

    if (isSandboxMode) {
        const existingSandbox = getLocalSandboxPlayers();
        if (!existingSandbox || Object.keys(existingSandbox).length === 0) {
            await cloneProdToSandbox(false);
        }
    }

    listenToInventory();
    listenToPlayers();
}

async function cloneProdToSandbox(askConfirmation) {
    const defStats = getDefaultInventoryStats();
    if (askConfirmation) {
        const ok = await showStandConfirm({
            title: "Copiar datos a Pruebas",
            message: `Se copiarán los jugadores actuales de Producción y se restablecerán los ${defStats.totalUnits} artículos del inventario en tu copia de Pruebas.\n\nLos datos reales NO se tocarán.`,
            icon: "🧪",
            tone: "olivo",
            confirmText: "Sí, copiar",
            cancelText: "Cancelar"
        });
        if (!ok) return;
    }
    try {
        let prodPlayers = {};
        try {
            const prodPlayersSnap = await db.ref("players").once("value");
            prodPlayers = extractCleanPlayers(prodPlayersSnap.val() || {});
        } catch (e) {
            prodPlayers = cloneDeep(allPlayers);
        }

        const freshInv = cloneDeep(DEFAULT_INVENTORY);
        saveLocalSandboxPlayers(prodPlayers);
        saveLocalInventoryCache(true, freshInv);
        try { localStorage.removeItem(LS_SANDBOX_AWARDS_LOCK); } catch (e) {}

        if (isSandboxMode) {
            allPlayers = prodPlayers;
            allInventory = freshInv;
            awardsLockState = null;
            lastPlayersSerialized = "";
            updateLiveInventoryBanner();
            renderPlayersTable();
            renderRedeemableItems();
            renderInventoryManagerTable();
            renderAwardsPreview();
        }

        if (askConfirmation) {
            await showStandAlert({
                title: "Copia de Pruebas lista",
                message: `Listo con los jugadores actuales de Producción y los ${defStats.totalUnits} artículos.`,
                icon: "✅",
                tone: "success"
            });
        }
    } catch (err) {
        console.warn("Aviso en cloneProdToSandbox:", err);
    }
}

// ==========================================
// CÁLCULO DETERMINÍSTICO DE SALDOS Y LOGS
// ==========================================
function calculateGameChiCoins(gameKey, scoreVal) {
    const target = METAS[gameKey] || 100;
    if (!scoreVal || scoreVal <= 0) return 0;
    if (scoreVal < target) {
        return Math.floor((scoreVal / target) * 1000);
    }
    const extraRatio = (scoreVal - target) / target;
    const extraCoins = Math.min(500, Math.floor(500 * (extraRatio / (extraRatio + (2 / 3)))));
    return 1000 + extraCoins;
}

function computePlayerLedger(p) {
    if (!p) {
        return {
            gameCoins: { chico: 0, chica: 0, maddie: 0, puebla: 0 },
            hasAllMetasBonus: false,
            arcadeCoins: 0,
            activityLogsList: [],
            activityCoins: 0,
            hasPlayedPlinko: false,
            hasPlayedYahtzee: false,
            earnedCoins: 0,
            welcomeTopUp: WELCOME_FLOOR_COINS,
            grossCoins: WELCOME_FLOOR_COINS,
            redemptionLogsList: [],
            activeRedemptionsList: [],
            activeRedemptionsCount: 0,
            spentCoins: 0,
            netCoins: WELCOME_FLOOR_COINS
        };
    }

    const scores = p.scores || {};
    const gameCoins = {
        chico: calculateGameChiCoins("chico", scores.chico || 0),
        chica: calculateGameChiCoins("chica", scores.chica || 0),
        maddie: calculateGameChiCoins("maddie", scores.maddie || 0),
        puebla: calculateGameChiCoins("puebla", scores.puebla || 0)
    };

    const pueblaDist = parseFloat(p.maxDistPuebla || 0);
    const isPueblaPassed = Boolean(p.pueblaWon || (scores.puebla || 0) >= METAS.puebla || pueblaDist >= 120);
    const hasAllMetasBonus = Boolean(
        (scores.chico || 0) >= METAS.chico &&
        (scores.chica || 0) >= METAS.chica &&
        (scores.maddie || 0) >= METAS.maddie &&
        isPueblaPassed
    );

    const arcadeCoins = gameCoins.chico + gameCoins.chica + gameCoins.maddie + gameCoins.puebla + (hasAllMetasBonus ? 500 : 0);

    const activityLogsObj = p.activityLogs || {};
    const activityLogsList = Object.keys(activityLogsObj)
        .map(k => ({ ...activityLogsObj[k], key: k }))
        .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

    let activityCoins = Math.max(0, activityLogsList.reduce((acc, item) => acc + (parseInt(item.amount) || 0), 0));
    const hasPlayedPlinko = activityLogsList.some(item => item && item.type === "plinko" && !item.reverted);
    const hasPlayedYahtzee = activityLogsList.some(item => item && item.type === "yahtzee" && !item.reverted);

    const redemptionLogsObj = p.redemptionLogs || {};
    const redemptionLogsList = Object.keys(redemptionLogsObj)
        .map(k => ({ ...redemptionLogsObj[k], key: k }))
        .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

    const activeRedemptionsList = redemptionLogsList.filter(item => item && !item.reverted && item.type !== "reversal" && (parseInt(item.cost) || 0) > 0);
    const activeRedemptionsCount = activeRedemptionsList.length;
    let spentCoins = Math.max(0, redemptionLogsList.reduce((acc, item) => acc + (parseInt(item.cost) || 0), 0));

    // Fallback legado únicamente para perfiles antiguos que nunca tuvieron activityCoins/spentCoins estructurados
    if (activityLogsList.length === 0 && redemptionLogsList.length === 0 && p.activityCoins === undefined && p.spentCoins === undefined) {
        const legacyBonus = parseInt(p.adminBonus !== undefined ? p.adminBonus : (p.bonusCoins || 0)) || 0;
        if (legacyBonus > 0) {
            activityCoins = legacyBonus;
        } else if (legacyBonus < 0) {
            spentCoins = Math.abs(legacyBonus);
        }
    }

    // Piso automático de bienvenida (1,000 🪙): max(Arcade + Actividades, 1,000) - Canjes
    // Nunca suma doble ni permite explotar la cortesía si el invitado juega después.
    const earnedCoins = arcadeCoins + activityCoins;
    const welcomeTopUp = Math.max(0, WELCOME_FLOOR_COINS - earnedCoins);
    const grossCoins = Math.max(earnedCoins, WELCOME_FLOOR_COINS);
    const netCoins = Math.max(0, grossCoins - spentCoins);

    return {
        gameCoins,
        hasAllMetasBonus,
        arcadeCoins,
        activityLogsList,
        activityCoins,
        hasPlayedPlinko,
        hasPlayedYahtzee,
        earnedCoins,
        welcomeTopUp,
        grossCoins,
        redemptionLogsList,
        activeRedemptionsList,
        activeRedemptionsCount,
        spentCoins,
        netCoins
    };
}

function formatTimeShort(ts) {
    if (!ts) return "";
    try {
        const d = new Date(ts);
        return d.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" });
    } catch (e) {
        return "";
    }
}

// ==========================================
// GESTIÓN DE INVENTARIO EN TIEMPO REAL
// ==========================================
function normalizeSearchText(str) {
    return String(str || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
}

function refreshInventoryUI() {
    saveLocalInventoryCache(isSandboxMode, allInventory);
    updateLiveInventoryBanner();
    renderRedeemableItems();
    renderInventoryManagerTable();
}

function persistInventoryState() {
    refreshInventoryUI();

    if (!isSandboxMode) {
        db.ref("players/__inventory__").set(wrapInventoryNodeForFirebase(allInventory)).catch(() => {});
    }
}

function persistSingleInventoryItem(itemId) {
    refreshInventoryUI();

    if (!isSandboxMode) {
        const itemClone = allInventory[itemId] ? cloneDeep(allInventory[itemId]) : null;
        db.ref("players/__inventory__").transaction((serverNode) => {
            const currentItems = unwrapInventoryNode(serverNode) || cloneDeep(allInventory);
            if (itemClone) {
                currentItems[itemId] = itemClone;
            } else {
                delete currentItems[itemId];
            }
            return wrapInventoryNodeForFirebase(currentItems);
        }).catch(() => {});
    }
}

function listenToInventory() {
    if (currentInventoryRef) {
        currentInventoryRef.off("value");
        currentInventoryRef = null;
    }

    if (isSandboxMode) {
        const localInv = getLocalInventoryCache(true) || cloneDeep(DEFAULT_INVENTORY);
        allInventory = localInv;
        saveLocalInventoryCache(true, allInventory);
        updateLiveInventoryBanner();
        renderRedeemableItems();
        renderInventoryManagerTable();
        return;
    }

    // En Producción: cargar primero caché local o DEFAULT_INVENTORY inmediatamente sin bloquear UI
    const cachedProdInv = getLocalInventoryCache(false);
    allInventory = cachedProdInv || cloneDeep(DEFAULT_INVENTORY);
    updateLiveInventoryBanner();
    renderRedeemableItems();
    renderInventoryManagerTable();

    currentInventoryRef = db.ref("players/__inventory__");
    currentInventoryRef.on("value", (snapshot) => {
        const unwrapped = unwrapInventoryNode(snapshot.val());
        if (unwrapped && Object.keys(unwrapped).length > 0) {
            allInventory = unwrapped;
            saveLocalInventoryCache(false, allInventory);
            updateLiveInventoryBanner();
            renderRedeemableItems();
            renderInventoryManagerTable();
        } else if (!hasAttemptedInventoryInit) {
            hasAttemptedInventoryInit = true;
            db.ref("players/__inventory__").set(wrapInventoryNodeForFirebase(allInventory)).catch(() => {});
        }
    });
}

function getSortedInventoryList() {
    return Object.keys(allInventory)
        .map(k => ({ ...allInventory[k], id: k }))
        .sort((a, b) => (a.order || 999) - (b.order || 999));
}

function updateLiveInventoryBanner() {
    const items = getSortedInventoryList();
    let totalRemaining = 0;
    let totalInitial = 0;
    let totalValueRemaining = 0;
    let outOfStockCount = 0;

    items.forEach(item => {
        const s = Math.max(0, parseInt(item.stock) || 0);
        const init = Math.max(s, parseInt(item.initialStock) || s);
        const cost = Math.max(0, parseInt(item.cost) || 0);
        totalRemaining += s;
        totalInitial += init;
        totalValueRemaining += s * cost;
        if (s === 0) outOfStockCount++;
    });

    const remEl = document.getElementById("liveTotalItemsRemaining");
    const initEl = document.getElementById("liveTotalItemsInitial");
    const valEl = document.getElementById("liveTotalInventoryValue");
    const badgeEl = document.getElementById("lowStockAlertBadge");
    const countEl = document.getElementById("lowStockCount");

    if (remEl) remEl.innerText = totalRemaining.toLocaleString();
    if (initEl) initEl.innerText = `/ ${totalInitial.toLocaleString()} uds`;
    if (valEl) valEl.innerText = `${totalValueRemaining.toLocaleString()} 🪙`;

    if (badgeEl && countEl) {
        if (outOfStockCount > 0) {
            countEl.innerText = outOfStockCount;
            badgeEl.classList.remove("hidden");
        } else {
            badgeEl.classList.add("hidden");
        }
    }
}

function toggleNewItemForm(forceOpen) {
    const formContainer = document.getElementById("newItemFormContainer");
    const chevron = document.getElementById("newItemFormChevron");
    if (!formContainer) return;

    const shouldOpen = typeof forceOpen === "boolean" ? forceOpen : formContainer.classList.contains("hidden");
    if (shouldOpen) {
        formContainer.classList.remove("hidden");
        if (chevron) chevron.innerText = "▲ Ocultar";
    } else {
        formContainer.classList.add("hidden");
        if (chevron) chevron.innerText = "▼ Mostrar";
    }
}

function toggleInventoryModal() {
    const modal = document.getElementById("inventoryModal");
    if (!modal) return;
    if (modal.classList.contains("hidden")) {
        modal.classList.remove("hidden");
        modal.classList.add("flex");
        toggleNewItemForm(false);
        renderInventoryManagerTable();
    } else {
        modal.classList.add("hidden");
        modal.classList.remove("flex");
    }
}

function toggleStaffGuideModal(forceOpen) {
    const modal = document.getElementById("staffGuideModal");
    if (!modal) return;
    const shouldOpen = typeof forceOpen === "boolean" ? forceOpen : modal.classList.contains("hidden");
    if (shouldOpen) {
        modal.classList.remove("hidden");
        modal.classList.add("flex");
    } else {
        modal.classList.add("hidden");
        modal.classList.remove("flex");
    }
}
window.toggleStaffGuideModal = toggleStaffGuideModal;

function renderInventoryManagerTable() {
    const tbody = document.getElementById("inventoryManagerTableBody");
    if (!tbody) return;

    const items = getSortedInventoryList();
    if (items.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" class="py-6 text-center text-gray-400 italic">No hay artículos en el inventario.</td></tr>`;
        return;
    }

    let html = "";
    items.forEach(item => {
        const stock = Math.max(0, parseInt(item.stock) || 0);
        const init = Math.max(stock, parseInt(item.initialStock) || stock);
        const cost = parseInt(item.cost) || 0;
        const isOut = stock === 0;
        const isLow = stock > 0 && stock <= 3;

        let stockBadgeClass = "bg-[#52582f]/10 text-[#52582f]";
        if (isOut) stockBadgeClass = "bg-red-50 text-red-600";
        else if (isLow) stockBadgeClass = "bg-amber-50 text-amber-700";

        const { title: itemTitle, sizeBadge } = parseItemDisplayParts(item.name);
        html += `
            <tr class="hover:bg-gray-50 transition ${isOut ? 'opacity-50' : ''}">
                <td class="py-2 px-2">
                    <div class="flex items-center gap-2 min-w-0">
                        ${renderItemThumbHtml(item, "w-9 h-9")}
                        <div class="min-w-0">
                            <span class="font-bold text-gray-800 text-[11px] sm:text-xs leading-snug break-words block">${escapeHtml(itemTitle)}</span>
                            <div class="flex flex-wrap items-center gap-1 mt-0.5">
                                ${sizeBadge ? `<span class="inline-block bg-[#52582f]/12 text-[#3a401f] border border-[#52582f]/25 font-extrabold text-[9px] px-1.5 py-0.5 rounded-full whitespace-nowrap">${escapeHtml(sizeBadge)}</span>` : ""}
                                <span class="text-[9px] font-bold text-gray-400">N${inferItemTier(item)}</span>
                            </div>
                        </div>
                    </div>
                </td>
                <td class="py-2 px-1 text-center shrink-0">
                    <div class="inline-flex items-center bg-[#fcfaf7] border border-gray-200 rounded-lg px-1.5 py-0.5">
                        <input type="number" value="${cost}" onchange="updateInventoryItemCost('${item.id}', this.value)" class="w-14 sm:w-16 bg-transparent text-[#52582f] font-monogram font-bold text-center outline-none text-sm">
                    </div>
                </td>
                <td class="py-2 px-1 text-center shrink-0">
                    <span class="inline-block px-1.5 py-0.5 rounded-lg font-monogram font-bold text-xs ${stockBadgeClass}">
                        ${stock}/${init}
                    </span>
                </td>
                <td class="py-2 px-1.5 text-right shrink-0">
                    <div class="inline-flex items-center gap-1">
                        <button onclick="adjustInventoryItemStock('${item.id}', -1)" class="bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold w-6 h-6 rounded-lg text-[11px] transition" title="Restar 1">-</button>
                        <button onclick="adjustInventoryItemStock('${item.id}', 1)" class="bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold w-6 h-6 rounded-lg text-[11px] transition" title="Sumar 1">+</button>
                        <button onclick="deleteInventoryItem('${item.id}')" class="bg-red-50 hover:bg-red-100 text-red-600 font-bold w-6 h-6 rounded-lg text-[10px] transition" title="Eliminar">✕</button>
                    </div>
                </td>
            </tr>
        `;
    });

    tbody.innerHTML = html;
}

function updateInventoryItemCost(itemId, newCostVal) {
    if (!allInventory[itemId]) return;
    const cost = Math.max(0, parseInt(newCostVal) || 0);
    allInventory[itemId].cost = cost;
    persistSingleInventoryItem(itemId);
}

function adjustInventoryItemStock(itemId, delta) {
    const item = allInventory[itemId];
    if (!item) return;
    const currentStock = parseInt(item.stock) || 0;
    const newStock = Math.max(0, currentStock + delta);
    const currentInit = parseInt(item.initialStock) || currentStock;
    const newInit = Math.max(currentInit, newStock);
    item.stock = newStock;
    item.initialStock = newInit;
    refreshInventoryUI();

    if (!isSandboxMode) {
        const fallbackItem = cloneDeep(item);
        db.ref("players/__inventory__").transaction((serverNode) => {
            const currentItems = unwrapInventoryNode(serverNode) || cloneDeep(allInventory);
            const srvItem = currentItems[itemId] || fallbackItem;
            const srvStock = parseInt(srvItem.stock) || 0;
            const nextStock = Math.max(0, srvStock + delta);
            const srvInit = parseInt(srvItem.initialStock) || srvStock;
            srvItem.stock = nextStock;
            srvItem.initialStock = Math.max(srvInit, nextStock);
            currentItems[itemId] = srvItem;
            return wrapInventoryNodeForFirebase(currentItems);
        }).catch(() => {});
    }
}

async function createNewInventoryItem() {
    const emojiInput = document.getElementById("newItemEmoji");
    const nameInput = document.getElementById("newItemName");
    const costInput = document.getElementById("newItemCost");
    const stockInput = document.getElementById("newItemStock");

    const emoji = (emojiInput.value || "🎁").trim();
    const name = (nameInput.value || "").trim();
    const cost = parseInt(costInput.value);
    const stock = parseInt(stockInput.value);

    if (!name) {
        await showStandAlert({ title: "Falta el nombre", message: "Escribe el nombre del nuevo artículo.", icon: "✏️", tone: "amber" });
        return;
    }
    if (isNaN(cost) || cost <= 0) {
        await showStandAlert({ title: "Costo inválido", message: "Ingresa un costo en ChiCoins mayor a 0.", icon: "🪙", tone: "amber" });
        return;
    }
    if (isNaN(stock) || stock < 0) {
        await showStandAlert({ title: "Cantidad inválida", message: "Ingresa una cantidad de inventario válida (0 o más).", icon: "📦", tone: "amber" });
        return;
    }

    const newId = "item_custom_" + Date.now();
    const order = Object.keys(allInventory).length + 1;

    allInventory[newId] = {
        id: newId,
        emoji,
        name,
        cost,
        stock,
        initialStock: stock,
        order
    };

    emojiInput.value = "";
    nameInput.value = "";
    costInput.value = "";
    stockInput.value = "";
    toggleNewItemForm(false);
    persistSingleInventoryItem(newId);
}

async function deleteInventoryItem(itemId) {
    const item = allInventory[itemId];
    if (!item) return;
    const ok = await showStandConfirm({
        title: "Eliminar artículo",
        detail: `${item.emoji || "🎁"} ${item.name}`,
        message: "Se quitará del catálogo de inventario de la tienda.",
        icon: "🗑️",
        tone: "danger",
        confirmText: "Sí, eliminar",
        cancelText: "Cancelar"
    });
    if (ok) {
        delete allInventory[itemId];
        persistSingleInventoryItem(itemId);
    }
}

async function resetInventoryToDefault() {
    if (!(await requireMasterAdminPassword("Resetear Inventario", true))) return;
    const defStats = getDefaultInventoryStats();
    const envName = isSandboxMode ? "Pruebas (Sandbox)" : "Producción";
    const ok = await showStandConfirm({
        title: "Restaurar inventario",
        detail: `${envName} · ${defStats.totalUnits} uds (${defStats.totalValue.toLocaleString()} 🪙)`,
        message: `Se restaurarán las ${defStats.totalUnits} unidades originales de los ${defStats.totalVariants} artículos.`,
        icon: "🔄",
        tone: "amber",
        confirmText: "Sí, restaurar",
        cancelText: "Cancelar"
    });
    if (ok) {
        allInventory = cloneDeep(DEFAULT_INVENTORY);
        persistInventoryState();
        await showStandAlert({
            title: "Inventario restaurado",
            message: `Listo con las ${defStats.totalUnits} unidades originales.`,
            icon: "✅",
            tone: "success"
        });
    }
}

// ==========================================
// GESTIÓN DE JUGADORES EN TIEMPO REAL
// ==========================================
function listenToPlayers() {
    if (currentPlayersRef) {
        currentPlayersRef.off("value");
        currentPlayersRef = null;
    }

    if (isSandboxMode) {
        try {
            const rawLock = localStorage.getItem(LS_SANDBOX_AWARDS_LOCK);
            awardsLockState = rawLock ? JSON.parse(rawLock) : null;
        } catch (e) { awardsLockState = null; }
        const localPlayers = getLocalSandboxPlayers();
        if (localPlayers && Object.keys(localPlayers).length > 0) {
            allPlayers = extractCleanPlayers(localPlayers);
            renderPlayersTable();
            renderAwardsPreview();
            if (selectedPlayerKey && allPlayers[selectedPlayerKey]) {
                selectPlayer(selectedPlayerKey, true);
            }
            return;
        }
        // Si estaba vacío, clonar de Producción
        cloneProdToSandbox(false);
        return;
    }

    currentPlayersRef = db.ref("players");
    currentPlayersRef.on("value", (snapshot) => {
        const warnEl = document.getElementById("firebasePermissionWarning");
        if (warnEl) warnEl.classList.add("hidden");

        const rawVal = snapshot.val() || {};
        awardsLockState = rawVal[AWARDS_LOCK_KEY] && typeof rawVal[AWARDS_LOCK_KEY] === "object"
            ? rawVal[AWARDS_LOCK_KEY]
            : null;

        // Si existe __inventory__ en el snapshot de players, sincronizar también el inventario
        if (rawVal.__inventory__) {
            const unwrappedInv = unwrapInventoryNode(rawVal.__inventory__);
            if (unwrappedInv && Object.keys(unwrappedInv).length > 0) {
                allInventory = unwrappedInv;
                saveLocalInventoryCache(false, allInventory);
                updateLiveInventoryBanner();
                renderRedeemableItems();
                renderInventoryManagerTable();
            }
        }

        const cleaned = extractCleanPlayers(rawVal);
        const serialized = JSON.stringify(cleaned) + "|" + JSON.stringify(awardsLockState || {});

        // Evitar re-renderizados innecesarios que interrumpan los clics del usuario en la tabla
        if (serialized !== lastPlayersSerialized) {
            lastPlayersSerialized = serialized;
            allPlayers = cleaned;
            renderPlayersTable();
            renderAwardsPreview();
            if (selectedPlayerKey && allPlayers[selectedPlayerKey]) {
                selectPlayer(selectedPlayerKey, true);
            }
        }

        // Disparar acreditación automática idempotente si ya pasó el corte (13 Feb 2027 12:00 PM CDMX)
        if (!isSandboxMode && Date.now() >= RANKING_CUTOFF_TS && !(awardsLockState && awardsLockState.awarded)) {
            checkAndAutoDistributeRankingAwards(rawVal);
        }
    }, (error) => {
        console.error("Error leyendo jugadores en Firebase:", error);
        if (error && String(error.code || error.message).includes("PERMISSION_DENIED")) {
            const warnEl = document.getElementById("firebasePermissionWarning");
            if (warnEl) warnEl.classList.remove("hidden");
        }
    });
}

function renderPlayersTable() {
    const tableBody = document.getElementById("playersTableBody");
    if (!tableBody) return;
    const countEl = document.getElementById("totalPlayersCount");
    const rawFilter = (document.getElementById("searchInput")?.value || "").trim();
    const filter = normalizeSearchText(rawFilter);

    const keys = Object.keys(allPlayers).sort((a, b) => {
        const netB = computePlayerLedger(allPlayers[b]).netCoins;
        const netA = computePlayerLedger(allPlayers[a]).netCoins;
        return netB - netA;
    });

    if (countEl) countEl.innerText = keys.length;

    if (keys.length === 0 && !filter) {
        tableBody.innerHTML = `<tr><td colspan="3" class="py-6 text-center text-gray-400 italic">Aún no hay invitados registrados.</td></tr>`;
        updateLiveActivityStats();
        return;
    }

    let html = "";
    keys.forEach((key) => {
        const p = allPlayers[key];
        if (!p) return;
        const hasTag = hasCustomGamerTag(p);
        const displayTag = getPlayerDisplayTag(p, key);
        const rName = p.realName && p.realName !== "Invitado No Registrado" ? String(p.realName) : "";
        const partyCode = p.partyId && p.partyId !== "general" ? String(p.partyId) : "";
        const guestKey = String(p.guestId || key);

        if (filter) {
            const matchesTag = normalizeSearchText(displayTag).includes(filter);
            const matchesName = rName && normalizeSearchText(rName).includes(filter);
            const matchesParty = partyCode && normalizeSearchText(partyCode).includes(filter);
            const matchesKey = normalizeSearchText(guestKey).includes(filter);
            if (!matchesTag && !matchesName && !matchesParty && !matchesKey) return;
        }

        const ledger = computePlayerLedger(p);
        const isSelected = key === selectedPlayerKey;
        const encodedKey = encodeURIComponent(key);

        const isGhost = !key.startsWith("GID_") && Object.keys(allPlayers).some(k => k.startsWith("GID_") && (
            (hasTag && allPlayers[k].gamerTag && allPlayers[k].gamerTag.trim().toLowerCase() === displayTag.toLowerCase()) ||
            (allPlayers[k].realName && rName && allPlayers[k].realName.trim().toLowerCase() === rName.trim().toLowerCase())
        ));

        const subLine = hasTag
            ? (rName ? escapeHtml(rName) : "")
            : (partyCode ? `Pase: ${escapeHtml(partyCode)}` : "");

        html += `
            <tr data-player-key="${encodedKey}" onclick="selectPlayer(decodeURIComponent('${encodedKey}'))" class="cursor-pointer hover:bg-[#fcfaf7] transition ${isSelected ? 'bg-[#52582f]/10' : ''} ${isGhost ? 'bg-red-50/50' : ''}">
                <td class="py-2 px-1.5 align-top">
                    <div class="font-bold text-gray-800 text-xs leading-snug break-words">${escapeHtml(displayTag)}</div>
                    <div class="mt-0.5 flex flex-wrap items-center gap-1">
                        ${!hasTag ? '<span class="text-[9px] bg-gray-100 text-gray-500 border border-gray-200 px-1.5 py-0.5 rounded font-semibold whitespace-nowrap">Sin GamerTag</span>' : ''}
                        ${isGhost ? '<span class="text-[9px] bg-red-100 text-red-700 px-1 py-0.5 rounded font-bold whitespace-nowrap">⚠️ Sin GID</span>' : ''}
                        ${subLine ? `<span class="text-[10px] text-gray-400 leading-tight break-words">${subLine}</span>` : ''}
                    </div>
                </td>
                <td class="py-2 px-1.5 text-right whitespace-nowrap align-middle">
                    <span class="font-monogram font-extrabold text-[#52582f] text-base">${ledger.netCoins.toLocaleString()} 🪙</span>
                </td>
                <td class="py-2 px-1.5 text-right whitespace-nowrap align-middle">
                    <button type="button" onclick="event.stopPropagation(); selectPlayer(decodeURIComponent('${encodedKey}'))" class="${isSelected ? 'bg-[#52582f] text-white' : 'bg-gray-100 hover:bg-[#52582f] hover:text-white text-gray-700'} font-bold px-2.5 py-1 rounded-lg text-[11px] transition">
                        ${isSelected ? '✓ Activo' : 'Elegir'}
                    </button>
                </td>
            </tr>
        `;
    });

    // Al buscar en el buscador principal, mostrar también coincidencias de la Trix aún sin activar
    if (filter && trixRoster.length > 0) {
        const trixMatches = findMatchingTrixGuests(rawFilter, false).slice(0, 10);
        trixMatches.forEach(g => {
            const encodedGid = encodeURIComponent(g.guestId);
            const metaParts = [];
            if (g.nombreInvitacion) metaParts.push(g.nombreInvitacion);
            if (g.partyId && g.partyId !== "general") metaParts.push(`Pase: ${g.partyId}`);
            html += `
                <tr onclick="activateTrixGuestInAdmin(decodeURIComponent('${encodedGid}'))" class="cursor-pointer bg-amber-50/40 hover:bg-amber-50 transition">
                    <td class="py-2 px-1.5 align-top">
                        <div class="font-bold text-gray-800 text-xs leading-snug break-words">${escapeHtml(g.nombre)}</div>
                        <div class="mt-0.5 flex flex-wrap items-center gap-1">
                            <span class="text-[9px] bg-gray-100 text-gray-500 border border-gray-200 px-1.5 py-0.5 rounded font-semibold whitespace-nowrap">Sin GamerTag</span>
                            <span class="text-[10px] text-amber-800/75 leading-tight break-words">Trix${metaParts.length ? " · " + escapeHtml(metaParts.join(" · ")) : ""}</span>
                        </div>
                    </td>
                    <td colspan="2" class="py-2 px-1.5 text-right whitespace-nowrap align-middle">
                        <button type="button" onclick="event.stopPropagation(); activateTrixGuestInAdmin(decodeURIComponent('${encodedGid}'))" class="bg-amber-200/80 hover:bg-[#52582f] hover:text-white text-amber-950 font-bold px-2.5 py-1 rounded-lg text-[11px] transition">
                            + Activar
                        </button>
                        <div class="font-monogram font-bold text-amber-700 text-xs mt-0.5">${WELCOME_FLOOR_COINS.toLocaleString()} 🪙</div>
                    </td>
                </tr>
            `;
        });
    }

    tableBody.innerHTML = html || `<tr><td colspan="3" class="py-6 text-center text-gray-400 italic">Sin resultados para '${escapeHtml(rawFilter)}'.</td></tr>`;
    updateClearSearchButton();
    updateLiveActivityStats();
}

function updateLiveActivityStats() {
    const plinkoEl = document.getElementById("livePlinkoPlayersCount");
    const yahtzeeEl = document.getElementById("liveYahtzeePlayersCount");
    const redemptionsEl = document.getElementById("liveActiveRedemptionsCount");
    if (!plinkoEl && !yahtzeeEl && !redemptionsEl) return;

    let plinkoCount = 0;
    let yahtzeeCount = 0;
    let redemptionsCount = 0;

    Object.keys(allPlayers || {}).forEach(key => {
        if (key.startsWith("__") || key.startsWith("item_")) return;
        const p = allPlayers[key];
        if (!p || typeof p !== "object") return;
        if (p.gamerTag === "__inventory__" || p.realName === "__system__") return;
        const ledger = computePlayerLedger(p);
        if (ledger.hasPlayedPlinko) plinkoCount++;
        if (ledger.hasPlayedYahtzee) yahtzeeCount++;
        redemptionsCount += ledger.activeRedemptionsCount || 0;
    });

    if (plinkoEl) plinkoEl.innerText = plinkoCount.toLocaleString();
    if (yahtzeeEl) yahtzeeEl.innerText = yahtzeeCount.toLocaleString();
    if (redemptionsEl) redemptionsEl.innerText = redemptionsCount.toLocaleString();
}
window.updateLiveActivityStats = updateLiveActivityStats;

function updateClearSearchButton() {
    const btn = document.getElementById("clearSearchBtn");
    if (!btn) return;
    const searchVal = (document.getElementById("searchInput")?.value || "").trim();
    const shouldShow = searchVal.length > 0 || Boolean(selectedPlayerKey);
    btn.classList.toggle("hidden", !shouldShow);
    btn.classList.toggle("flex", shouldShow);
}

function clearSearchAndSelection(scrollToSearch) {
    const searchEl = document.getElementById("searchInput");
    if (searchEl) searchEl.value = "";
    selectedPlayerKey = null;
    const noSelEl = document.getElementById("noSelectionState");
    if (noSelEl) noSelEl.classList.remove("hidden");
    const selState = document.getElementById("selectionState");
    if (selState) {
        selState.classList.add("hidden");
        selState.classList.remove("flex");
    }
    renderPlayersTable();
    updateClearSearchButton();
    if (searchEl) {
        if (scrollToSearch === true && typeof searchEl.scrollIntoView === "function") {
            searchEl.scrollIntoView({ behavior: "smooth", block: "center" });
        }
        searchEl.focus();
    }
}
window.clearSearchAndSelection = clearSearchAndSelection;

function filterPlayers() {
    renderPlayersTable();
    updateClearSearchButton();
}

function selectPlayer(key, skipTableReRender) {
    selectedPlayerKey = key;
    const p = allPlayers[key];
    if (!p) return;

    const noSelEl = document.getElementById("noSelectionState");
    if (noSelEl) noSelEl.classList.add("hidden");
    const selState = document.getElementById("selectionState");
    if (selState) {
        selState.classList.remove("hidden");
        selState.classList.add("flex");
    }

    const ledger = computePlayerLedger(p);

    const tagEl = document.getElementById("selectedTag");
    if (tagEl) tagEl.innerText = getPlayerDisplayTag(p, key);

    const noTagBadgeEl = document.getElementById("noGamerTagBadge");
    if (noTagBadgeEl) noTagBadgeEl.classList.toggle("hidden", hasCustomGamerTag(p));

    const deactivateBtnEl = document.getElementById("deactivateStandGuestBtn");
    if (deactivateBtnEl) deactivateBtnEl.classList.toggle("hidden", !canSafelyDeactivateStandGuest(p));

    const rName = p.realName && p.realName !== "Invitado No Registrado"
        ? `${p.realName} • Pase: ${p.partyId || 'general'}`
        : `Pase: ${p.partyId || 'general'}`;
    const realNameEl = document.getElementById("selectedRealName");
    if (realNameEl) realNameEl.innerText = rName;

    const coinsEl = document.getElementById("selectedCoins");
    if (coinsEl) coinsEl.innerText = ledger.netCoins.toLocaleString() + " 🪙";

    const floorBadgeEl = document.getElementById("welcomeFloorBadge");
    if (floorBadgeEl) {
        if (ledger.welcomeTopUp > 0) {
            floorBadgeEl.innerText = `🎁 Piso mín. 1,000 (+${ledger.welcomeTopUp.toLocaleString()})`;
            floorBadgeEl.classList.remove("hidden");
        } else {
            floorBadgeEl.classList.add("hidden");
        }
    }

    const sumArcEl = document.getElementById("summaryArcadeCoins");
    if (sumArcEl) sumArcEl.innerText = "+" + ledger.arcadeCoins.toLocaleString();
    const sumActEl = document.getElementById("summaryActivityCoins");
    if (sumActEl) sumActEl.innerText = "+" + ledger.activityCoins.toLocaleString();
    const sumSpentEl = document.getElementById("summarySpentCoins");
    if (sumSpentEl) sumSpentEl.innerText = "-" + ledger.spentCoins.toLocaleString();
    const sumNetEl = document.getElementById("summaryNetCoins");
    if (sumNetEl) sumNetEl.innerText = ledger.netCoins.toLocaleString() + " 🪙";

    const redeemLimitEl = document.getElementById("redeemLimitBadge");
    if (redeemLimitEl) {
        const redeemedCount = ledger.activeRedemptionsCount;
        redeemLimitEl.innerText = `${redeemedCount}/${MAX_REDEMPTIONS_PER_GUEST} premios`;
        if (redeemedCount >= MAX_REDEMPTIONS_PER_GUEST) {
            redeemLimitEl.className = "text-[9px] font-bold bg-amber-100 text-amber-900 border border-amber-300/70 px-2 py-0.5 rounded-full whitespace-nowrap";
        } else {
            redeemLimitEl.className = "text-[9px] font-bold bg-[#52582f]/10 text-olivo-base px-2 py-0.5 rounded-full whitespace-nowrap";
        }
    }

    const tabCanjeBadge = document.getElementById("tabCanjeBadge");
    if (tabCanjeBadge) {
        tabCanjeBadge.innerText = `${ledger.activeRedemptionsCount}/${MAX_REDEMPTIONS_PER_GUEST}`;
    }
    const tabHistBadge = document.getElementById("tabHistorialBadge");
    if (tabHistBadge) {
        const histCount = ledger.activityLogsList.length + ledger.redemptionLogsList.length;
        tabHistBadge.innerText = String(histCount);
        tabHistBadge.classList.toggle("hidden", histCount === 0);
    }

    setActivePlayerTab(activePlayerTab);
    updateActivityLimitUI(ledger);
    renderRedeemableItems();
    renderPlayerAuditLogs(p, ledger);
    updateClearSearchButton();
    if (!skipTableReRender) {
        renderPlayersTable();
        if (window.innerWidth < 1024) {
            const panel = document.getElementById("actionPanel");
            if (panel) panel.scrollIntoView({ behavior: "smooth", block: "start" });
        }
    }
}

function updateActivityLimitUI(ledger) {
    const plinkoDone = Boolean(ledger && ledger.hasPlayedPlinko);
    const yahtzeeDone = Boolean(ledger && ledger.hasPlayedYahtzee);

    const pBadge = document.getElementById("plinkoDoneBadge");
    const yBadge = document.getElementById("yahtzeeDoneBadge");
    if (pBadge) pBadge.classList.toggle("hidden", !plinkoDone);
    if (yBadge) yBadge.classList.toggle("hidden", !yahtzeeDone);

    document.querySelectorAll('[data-activity-btn="plinko"]').forEach(btn => {
        btn.disabled = plinkoDone;
        if (plinkoDone) {
            btn.className = "group bg-emerald-50/70 text-emerald-700/70 border border-emerald-200/80 font-bold py-2 px-1 rounded-xl text-[11px] opacity-75 cursor-not-allowed text-center leading-tight";
        } else {
            btn.className = "group bg-white hover:bg-[#52582f] hover:text-white active:scale-95 text-gray-800 border border-gray-200 font-bold py-2 px-1 rounded-xl text-[11px] transition shadow-2xs text-center leading-tight";
        }
    });

    document.querySelectorAll('[data-activity-btn="yahtzee"]').forEach(btn => {
        btn.disabled = yahtzeeDone;
        if (yahtzeeDone) {
            btn.className = "group bg-emerald-50/70 text-emerald-700/70 border border-emerald-200/80 font-bold py-2 px-1 rounded-xl text-[11px] opacity-75 cursor-not-allowed text-center leading-tight";
        } else {
            btn.className = "group bg-white hover:bg-[#52582f] hover:text-white active:scale-95 text-gray-800 border border-gray-200 font-bold py-2 px-1 rounded-xl text-[11px] transition shadow-2xs text-center leading-tight";
        }
    });
}

function toggleNewPlayerForm(forceOpen) {
    const form = document.getElementById("newPlayerFormContainer");
    const input = document.getElementById("newPlayerNameInput");
    if (!form) return;
    const shouldOpen = typeof forceOpen === "boolean" ? forceOpen : form.classList.contains("hidden");
    form.classList.toggle("hidden", !shouldOpen);
    if (shouldOpen) {
        if (!trixRosterLoaded && !isTrixRosterLoading) {
            syncTrixRoster(true);
        }
        renderTrixGuestSuggestions();
        if (input) setTimeout(() => input.focus(), 50);
    }
}

function findMatchingTrixGuests(rawQuery, includeRegistered = true) {
    const normQ = normalizeSearchText(rawQuery || "");
    const tokens = normQ ? normQ.split(/\s+/).filter(Boolean) : [];
    const results = [];

    trixRoster.forEach(g => {
        const isRegistered = Boolean(allPlayers && allPlayers[g.guestId]);
        if (!includeRegistered && isRegistered) return;
        if (tokens.length > 0) {
            const haystack = normalizeSearchText(`${g.nombre} ${g.nombreInvitacion} ${g.partyId} ${g.guestId}`);
            if (!tokens.every(tok => haystack.includes(tok))) return;
        }
        results.push({ ...g, isRegistered });
    });

    results.sort((a, b) => {
        if (a.isRegistered !== b.isRegistered) return a.isRegistered ? 1 : -1;
        const aSi = a.estadoSabado === "SI" ? 0 : 1;
        const bSi = b.estadoSabado === "SI" ? 0 : 1;
        if (aSi !== bSi) return aSi - bSi;
        return normalizeSearchText(a.nombre).localeCompare(normalizeSearchText(b.nombre));
    });

    return results;
}

function renderTrixGuestSuggestions() {
    const listEl = document.getElementById("trixGuestSuggestions");
    if (!listEl) return;
    const rawQuery = (document.getElementById("newPlayerNameInput")?.value || "").trim();

    if (trixRoster.length === 0) {
        listEl.innerHTML = `<div class="px-3 py-3 text-[11px] text-gray-500 text-center italic">${isTrixRosterLoading ? "Cargando lista oficial de la Trix..." : "Aún no se carga la lista de la Trix. Toca 🔄 para sincronizar."}</div>`;
        return;
    }

    const matches = findMatchingTrixGuests(rawQuery, true);
    if (matches.length === 0) {
        listEl.innerHTML = `<div class="px-3 py-3 text-[11px] text-gray-500 text-center italic">Sin coincidencias en la Trix · Usa 🔄 si recién lo agregaron.</div>`;
        return;
    }

    const shown = matches.slice(0, 30);
    let html = shown.map(g => {
        const encodedGid = encodeURIComponent(g.guestId);
        const subParts = [];
        if (g.nombreInvitacion) subParts.push(g.nombreInvitacion);
        if (g.partyId && g.partyId !== "general") subParts.push(`Pase: ${g.partyId}`);
        if (g.estadoSabado === "NO") subParts.push("Declinó");

        if (g.isRegistered) {
            const existing = allPlayers[g.guestId];
            const exLabel = hasCustomGamerTag(existing) ? existing.gamerTag : "Sin GamerTag";
            return `
                <button type="button" onclick="toggleNewPlayerForm(false); selectPlayer(decodeURIComponent('${encodedGid}'), false)" class="w-full px-2.5 py-2 text-left hover:bg-[#52582f]/5 transition flex items-center justify-between gap-2 bg-gray-50/60 cursor-pointer">
                    <div class="min-w-0 flex-1">
                        <div class="font-bold text-xs text-gray-700 leading-snug break-words">${escapeHtml(g.nombre)}</div>
                        <div class="text-[10px] text-gray-400 leading-tight break-words mt-0.5">${escapeHtml(exLabel)}${subParts.length ? " · " + escapeHtml(subParts.join(" · ")) : ""}</div>
                    </div>
                    <span class="text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-lg shrink-0 whitespace-nowrap">✓ Ya está → Ir</span>
                </button>
            `;
        }

        return `
            <button type="button" onclick="activateTrixGuestInAdmin(decodeURIComponent('${encodedGid}'))" class="w-full px-2.5 py-2 text-left hover:bg-[#52582f]/10 active:bg-[#52582f]/15 transition flex items-center justify-between gap-2 cursor-pointer">
                <div class="min-w-0 flex-1">
                    <div class="font-bold text-xs text-gray-800 leading-snug break-words">${escapeHtml(g.nombre)}</div>
                    <div class="mt-0.5 flex flex-wrap items-center gap-1">
                        <span class="text-[9px] bg-gray-100 text-gray-500 border border-gray-200 px-1.5 py-0.5 rounded font-semibold whitespace-nowrap">Sin GamerTag</span>
                        ${subParts.length ? `<span class="text-[10px] text-gray-400 leading-tight break-words">${escapeHtml(subParts.join(" · "))}</span>` : ""}
                    </div>
                </div>
                <span class="text-[10px] font-bold bg-[#52582f] text-white px-2 py-1 rounded-lg shrink-0 whitespace-nowrap">+ Activar</span>
            </button>
        `;
    }).join("");

    if (matches.length > shown.length) {
        html += `<div class="px-3 py-1.5 text-[10px] text-gray-400 text-center bg-[#fcfaf7]">Mostrando ${shown.length} de ${matches.length} invitados · escribe más para filtrar</div>`;
    }
    listEl.innerHTML = html;
}

async function activateTrixGuestInAdmin(guestId) {
    const key = getNormalizedGuestKey(guestId);
    if (!key) return;

    const input = document.getElementById("newPlayerNameInput");
    const searchEl = document.getElementById("searchInput");

    // Si ya existe en /players/GID_xxx (ej. ya jugó en el Arcade), solo seleccionarlo sin sobrescribir nada
    if (allPlayers[key]) {
        if (input) input.value = "";
        toggleNewPlayerForm(false);
        if (searchEl) searchEl.value = "";
        selectPlayer(key, false);
        return;
    }

    const guest = trixRoster.find(g => g.guestId === key);
    if (!guest) {
        await showStandAlert({
            title: "Invitado no encontrado",
            message: "No aparece en la lista guardada de la Trix. Toca 🔄 para actualizarla.",
            icon: "⚠️",
            tone: "amber"
        });
        return;
    }

    const partyTxt = guest.partyId || "general";
    const invHtml = guest.nombreInvitacion
        ? `<div class="text-[11px] text-gray-500">Invitación: <span class="font-semibold text-gray-700">${escapeHtml(guest.nombreInvitacion)}</span> · Pase: ${escapeHtml(partyTxt)}</div>`
        : `<div class="text-[11px] text-gray-500">Pase: ${escapeHtml(partyTxt)}</div>`;
    const ok = await showStandConfirm({
        title: "¿Activar invitado en el Stand?",
        detailHtml: `<div class="font-extrabold text-sm text-gray-900 leading-snug">${escapeHtml(guest.nombre)}</div>${invHtml}`,
        message: `• Inicia con ${WELCOME_FLOOR_COINS.toLocaleString()} 🪙 (Sin GamerTag).\n• Aún podrá crear su apodo en el Arcade si quiere.`,
        icon: "👤",
        tone: "olivo",
        confirmText: "Sí, activar",
        cancelText: "Cancelar"
    });
    if (!ok) return;

    const newPlayer = {
        gamerTag: "",
        guestId: key,
        realName: guest.nombre,
        partyId: guest.partyId || "general",
        createdFrom: "admin_stand",
        scores: { chico: 0, chica: 0, maddie: 0, puebla: 0 },
        chiCoins: { chico: 0, chica: 0, maddie: 0, puebla: 0 },
        arcadeCoins: 0,
        activityCoins: 0,
        spentCoins: 0,
        adminBonus: 0,
        bonusCoins: 0,
        totalChiCoins: WELCOME_FLOOR_COINS,
        totalScore: 0,
        timePlayedSeconds: 0,
        lastUpdated: Date.now()
    };

    allPlayers[key] = newPlayer;
    if (input) input.value = "";
    toggleNewPlayerForm(false);
    if (searchEl) searchEl.value = "";

    if (isSandboxMode) {
        saveLocalSandboxPlayers(allPlayers);
        selectPlayer(key, false);
        return;
    }

    selectPlayer(key, false);
    // Transacción segura: si el invitado acaba de entrar al Arcade 1 segundo antes, conserva su registro intacto
    db.ref(`players/${key}`).transaction((current) => {
        if (current && typeof current === "object") return;
        return {
            ...newPlayer,
            lastUpdated: firebase.database.ServerValue.TIMESTAMP
        };
    }).catch(err => {
        showStandAlert({
            title: "No se pudo activar",
            message: "Error de conexión con Firebase: " + err.message,
            icon: "⚠️",
            tone: "danger"
        });
    });
}
window.selectPlayer = selectPlayer;
window.toggleNewItemForm = toggleNewItemForm;
window.toggleNewPlayerForm = toggleNewPlayerForm;
window.renderTrixGuestSuggestions = renderTrixGuestSuggestions;
window.activateTrixGuestInAdmin = activateTrixGuestInAdmin;
window.syncTrixRoster = syncTrixRoster;

// ==========================================
// PESTAÑAS DEL INVITADO Y FORMATO DE PRODUCTOS
// ==========================================
let activePlayerTab = "puntos";

function setActivePlayerTab(tabKey) {
    const valid = tabKey === "canje" || tabKey === "historial" ? tabKey : "puntos";
    activePlayerTab = valid;

    const tabs = [
        { key: "puntos", btn: "tabBtnPuntos", panel: "tabPanelPuntos" },
        { key: "canje", btn: "tabBtnCanje", panel: "tabPanelCanje" },
        { key: "historial", btn: "tabBtnHistorial", panel: "tabPanelHistorial" }
    ];

    tabs.forEach(t => {
        const isActive = t.key === valid;
        const btnEl = document.getElementById(t.btn);
        const panelEl = document.getElementById(t.panel);
        if (panelEl) panelEl.classList.toggle("hidden", !isActive);
        if (btnEl) {
            btnEl.setAttribute("aria-selected", isActive ? "true" : "false");
            btnEl.className = isActive
                ? "relative flex items-center justify-center gap-1.5 px-2 py-2.5 text-xs font-extrabold transition cursor-pointer bg-[#fcfaf7] text-olivo-base border-b-[3px] border-[#52582f] -mb-px"
                : "relative flex items-center justify-center gap-1.5 px-2 py-2.5 text-xs font-semibold transition cursor-pointer bg-transparent text-gray-500 border-b-[3px] border-transparent hover:text-olivo-base hover:bg-white/50";
        }
    });

    const canjeBadge = document.getElementById("tabCanjeBadge");
    if (canjeBadge) {
        canjeBadge.className = valid === "canje"
            ? "text-[9px] font-extrabold px-1.5 py-0.5 rounded-full bg-[#52582f] text-white leading-none"
            : "text-[9px] font-extrabold px-1.5 py-0.5 rounded-full bg-black/10 text-gray-600 leading-none";
    }
    const histBadge = document.getElementById("tabHistorialBadge");
    if (histBadge) {
        const isHidden = histBadge.classList.contains("hidden");
        histBadge.className = (isHidden ? "hidden " : "") + (valid === "historial"
            ? "text-[9px] font-extrabold px-1.5 py-0.5 rounded-full bg-[#52582f] text-white leading-none"
            : "text-[9px] font-extrabold px-1.5 py-0.5 rounded-full bg-black/10 text-gray-600 leading-none");
    }
}
window.setActivePlayerTab = setActivePlayerTab;

function parseItemDisplayParts(rawName) {
    const clean = String(rawName || "").trim();
    const match = clean.match(/^(.*?)\s*\((Talla\s+[A-Za-z0-9]+|Unitalla)\)\s*$/i);
    if (match && match[1]) {
        return { title: match[1].trim(), sizeBadge: match[2].trim() };
    }
    return { title: clean, sizeBadge: "" };
}

// ==========================================
// RENDERIZADO DE OPCIONES DE CANJE EN VIVO
// ==========================================
function setRedeemTierFilter(tier) {
    activeTierFilter = parseInt(tier) || 0;
    document.querySelectorAll(".tier-pill").forEach(btn => {
        const btnTier = parseInt(btn.dataset.tierBtn || "0");
        if (btnTier === activeTierFilter) {
            btn.className = "tier-pill px-2.5 py-1 rounded-full text-[10px] font-bold transition bg-[#52582f] text-white shadow-2xs cursor-pointer";
        } else {
            btn.className = "tier-pill px-2.5 py-1 rounded-full text-[10px] font-bold transition bg-white border border-gray-200 text-gray-600 hover:border-[#52582f]/40 cursor-pointer";
        }
    });
    renderRedeemableItems();
}
window.setRedeemTierFilter = setRedeemTierFilter;

function renderRedeemableItems() {
    const container = document.getElementById("redeemableItemsContainer");
    if (!container) return;

    const p = selectedPlayerKey ? allPlayers[selectedPlayerKey] : null;
    const playerLedger = p ? computePlayerLedger(p) : null;
    const playerNetCoins = playerLedger ? playerLedger.netCoins : 0;
    const redeemedGroups = p ? getPlayerRedeemedGroups(p) : new Set();
    const redeemedCount = playerLedger ? playerLedger.activeRedemptionsCount : 0;
    const reachedMaxLimit = Boolean(p && redeemedCount >= MAX_REDEMPTIONS_PER_GUEST);
    const searchVal = normalizeSearchText(document.getElementById("redeemSearchInput")?.value || "");

    const availableItems = getSortedInventoryList().filter(item => {
        const stock = parseInt(item.stock) || 0;
        if (stock <= 0) return false;
        if (activeTierFilter > 0 && inferItemTier(item) !== activeTierFilter) return false;
        if (searchVal && !normalizeSearchText(item.name).includes(searchVal)) return false;
        return true;
    });

    if (availableItems.length === 0) {
        container.innerHTML = `
            <div class="col-span-2 py-4 text-center text-gray-400 italic text-xs">
                No hay artículos disponibles con ese filtro.
            </div>
        `;
        return;
    }

    let html = "";
    availableItems.forEach(item => {
        const cost = parseInt(item.cost) || 0;
        const stock = parseInt(item.stock) || 0;
        const alreadyRedeemed = Boolean(p && redeemedGroups.has(getItemProductGroup(item)));
        const blockedByMax = Boolean(reachedMaxLimit && !alreadyRedeemed);
        const canAfford = playerNetCoins >= cost;
        const isDisabled = alreadyRedeemed || blockedByMax || !canAfford;
        const missing = cost - playerNetCoins;

        let btnClass = "bg-white hover:bg-[#52582f]/5 hover:border-[#52582f]/35 active:scale-[0.99] border-gray-200 text-gray-800 cursor-pointer shadow-2xs";
        if (alreadyRedeemed) {
            btnClass = "bg-emerald-50/70 border-emerald-200/80 text-gray-500 opacity-85 cursor-not-allowed";
        } else if (blockedByMax) {
            btnClass = "bg-amber-50/70 border-amber-200/80 text-gray-500 opacity-80 cursor-not-allowed";
        } else if (!canAfford) {
            btnClass = "bg-gray-50/70 border-gray-200/60 text-gray-400 opacity-65 cursor-not-allowed";
        }

        let actionHtml = `<span class="bg-[#52582f] text-white font-bold px-2.5 py-1.5 rounded-xl text-[11px] shadow-2xs">Canjear</span>`;
        if (alreadyRedeemed) {
            actionHtml = `<span class="bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold px-2 py-1 rounded-xl text-[10px] inline-block">✓ Ya canjeó</span>`;
        } else if (blockedByMax) {
            actionHtml = `<span class="bg-amber-100 text-amber-900 border border-amber-200 font-bold px-2 py-1 rounded-xl text-[10px] inline-block">Límite ${MAX_REDEMPTIONS_PER_GUEST}/${MAX_REDEMPTIONS_PER_GUEST}</span>`;
        } else if (!canAfford) {
            actionHtml = `<span class="text-[10px] font-semibold text-gray-400 block">Faltan<br>${missing.toLocaleString()}</span>`;
        }

        const { title: itemTitle, sizeBadge } = parseItemDisplayParts(item.name);
        html += `
            <button type="button" ${!isDisabled ? `onclick="redeemInventoryItem('${item.id}')"` : "disabled"} class="w-full p-2.5 rounded-2xl border text-left transition flex justify-between items-center gap-2 ${btnClass}">
                <div class="flex items-center gap-2.5 min-w-0 flex-1">
                    ${renderItemThumbHtml(item, "w-12 h-12")}
                    <div class="min-w-0 flex-1">
                        <div class="font-bold text-xs leading-snug break-words text-gray-900">${escapeHtml(itemTitle)}</div>
                        ${sizeBadge ? `<div class="mt-0.5"><span class="inline-block bg-[#52582f]/12 text-[#3a401f] border border-[#52582f]/25 font-extrabold text-[10px] px-2 py-0.5 rounded-full whitespace-nowrap">${escapeHtml(sizeBadge)}</span></div>` : ""}
                        <div class="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1">
                            <span class="text-[10px] text-gray-400 font-semibold whitespace-nowrap">Disp: ${stock}</span>
                            <span class="font-monogram text-sm font-extrabold whitespace-nowrap ${alreadyRedeemed ? 'text-emerald-700/75' : (blockedByMax ? 'text-amber-700/75' : (canAfford ? 'text-[#52582f]' : 'text-gray-400'))}">-${cost.toLocaleString()} 🪙</span>
                        </div>
                    </div>
                </div>
                <div class="shrink-0 text-right">
                    ${actionHtml}
                </div>
            </button>
        `;
    });

    container.innerHTML = html;
}

// ==========================================
// RENDERIZADO DE LA BITÁCORA / LOG DEL JUGADOR
// ==========================================
function renderPlayerAuditLogs(p, ledger) {
    const arcadeListEl = document.getElementById("logArcadeList");
    const activitiesListEl = document.getElementById("logActivitiesList");
    const redemptionsListEl = document.getElementById("logRedemptionsList");

    const scores = p.scores || {};

    // 1. LOG DE ARCADE
    const arcadeGames = [
        { key: "chico", icon: "🦖", label: "Chicosaurio", score: scores.chico || 0, unit: "pts", coins: ledger.gameCoins.chico },
        { key: "chica", icon: "👰🏻‍♀️", label: "Atrapa el Amor", score: scores.chica || 0, unit: "pts", coins: ledger.gameCoins.chica },
        { key: "maddie", icon: "🐶", label: "Atrapa a Maddie", score: scores.maddie || 0, unit: "pts", coins: ledger.gameCoins.maddie },
        { key: "puebla", icon: "🚗", label: "Camino a Puebla", score: scores.puebla || 0, unit: "pts", coins: ledger.gameCoins.puebla }
    ];

    let arcadeHtml = "";
    arcadeGames.forEach(g => {
        arcadeHtml += `
            <div class="flex justify-between items-center py-1">
                <span class="truncate pr-2">${g.icon} <span class="font-semibold">${g.label}</span> <span class="text-gray-400 text-[11px]">(${g.score} ${g.unit})</span></span>
                <span class="font-monogram font-bold text-sm shrink-0 ${g.coins > 0 ? 'text-[#52582f]' : 'text-gray-400'}">+${g.coins.toLocaleString()}</span>
            </div>
        `;
    });

    arcadeHtml += `
        <div class="flex justify-between items-center py-1 ${ledger.hasAllMetasBonus ? 'text-[#52582f]' : 'text-gray-400'}">
            <span class="font-bold">🏆 Bono 4 Metas</span>
            <span class="font-monogram font-bold text-sm shrink-0">${ledger.hasAllMetasBonus ? '+500' : '+0'}</span>
        </div>
    `;
    if (arcadeListEl) arcadeListEl.innerHTML = arcadeHtml;

    // 2. LOG DE ACTIVIDADES FÍSICAS (CON TRAZABILIDAD DE REVERSIONES +X / -X)
    if (activitiesListEl) {
        if (ledger.activityLogsList.length === 0) {
            activitiesListEl.innerHTML = `<p class="text-gray-400 italic py-1 text-[11px]">Sin registros en actividades.</p>`;
        } else {
            activitiesListEl.innerHTML = ledger.activityLogsList.map(entry => {
                const amt = parseInt(entry.amount) || 0;
                const isReversal = entry.type === "reversal" || amt < 0;
                const isReverted = Boolean(entry.reverted);
                const timeStr = formatTimeShort(entry.timestamp);
                if (isReversal) {
                    return `
                        <div class="flex justify-between items-center py-1.5 gap-2">
                            <div class="min-w-0 flex-1 break-words">
                                <span class="font-semibold text-rose-700/90">↩️ ${escapeHtml(entry.label || 'Reversión')}</span>
                                ${timeStr ? `<span class="text-[10px] text-gray-400 ml-1">${timeStr}</span>` : ''}
                            </div>
                            <span class="font-monogram font-bold text-sm text-rose-700 shrink-0">-${Math.abs(amt).toLocaleString()}</span>
                        </div>
                    `;
                }
                const icon = entry.type === "award" ? "🏆" : (entry.type === "plinko" ? "🎯" : (entry.type === "yahtzee" ? "🎲" : "✨"));
                return `
                    <div class="flex justify-between items-center py-1.5 gap-2 ${isReverted ? 'opacity-65' : ''}">
                        <div class="min-w-0 flex-1 break-words">
                            <span class="font-semibold ${isReverted ? 'line-through text-gray-400' : 'text-gray-800'}">${icon} ${escapeHtml(entry.label || 'Actividad')}</span>
                            ${timeStr ? `<span class="text-[10px] text-gray-400 ml-1">${timeStr}</span>` : ''}
                        </div>
                        <div class="flex items-center gap-1.5 shrink-0">
                            <span class="font-monogram font-bold text-sm ${isReverted ? 'text-gray-400 line-through' : 'text-[#52582f]'}">+${amt.toLocaleString()}</span>
                            ${isReverted
                                ? `<span class="text-[9px] font-bold bg-gray-100 text-gray-500 border border-gray-200 px-2 py-0.5 rounded-lg whitespace-nowrap">Revertido</span>`
                                : `<button onclick="revertActivityLog('${entry.key}')" class="text-[10px] bg-gray-100 hover:bg-red-50 text-gray-600 hover:text-red-600 border border-gray-200 px-2 py-0.5 rounded-lg transition font-semibold cursor-pointer whitespace-nowrap">↩️ Revertir</button>`
                            }
                        </div>
                    </div>
                `;
            }).join("");
        }
    }

    // 3. LOG DE CANJES EN TIENDA (CON TRAZABILIDAD DE DEVOLUCIONES -X / +X)
    if (redemptionsListEl) {
        if (ledger.redemptionLogsList.length === 0) {
            redemptionsListEl.innerHTML = `<p class="text-gray-400 italic py-1 text-[11px]">Sin artículos canjeados aún.</p>`;
        } else {
            redemptionsListEl.innerHTML = ledger.redemptionLogsList.map(entry => {
                const cost = parseInt(entry.cost) || 0;
                const isReversal = entry.type === "reversal" || cost < 0;
                const isReverted = Boolean(entry.reverted);
                const timeStr = formatTimeShort(entry.timestamp);
                if (isReversal) {
                    return `
                        <div class="flex justify-between items-center py-1.5 gap-2">
                            <div class="min-w-0 flex-1 break-words">
                                <span class="font-semibold text-emerald-700">↩️ ${escapeHtml(entry.itemName || 'Devolución')}</span>
                                ${timeStr ? `<span class="text-[10px] text-gray-400 ml-1">${timeStr}</span>` : ''}
                            </div>
                            <span class="font-monogram font-bold text-sm text-emerald-700 shrink-0">+${Math.abs(cost).toLocaleString()}</span>
                        </div>
                    `;
                }
                return `
                    <div class="flex justify-between items-center py-1.5 gap-2 ${isReverted ? 'opacity-65' : ''}">
                        <div class="min-w-0 flex-1 break-words">
                            <span class="font-semibold ${isReverted ? 'line-through text-gray-400' : 'text-gray-800'}">${entry.emoji || '🛍️'} ${escapeHtml(entry.itemName || 'Artículo')}</span>
                            ${timeStr ? `<span class="text-[10px] text-gray-400 ml-1">${timeStr}</span>` : ''}
                        </div>
                        <div class="flex items-center gap-1.5 shrink-0">
                            <span class="font-monogram font-bold text-sm ${isReverted ? 'text-gray-400 line-through' : 'text-rose-700'}">-${cost.toLocaleString()}</span>
                            ${isReverted
                                ? `<span class="text-[9px] font-bold bg-gray-100 text-gray-500 border border-gray-200 px-2 py-0.5 rounded-lg whitespace-nowrap">Devuelto</span>`
                                : `<button onclick="revertRedemptionLog('${entry.key}')" class="text-[10px] bg-gray-100 hover:bg-amber-50 text-gray-600 hover:text-amber-800 border border-gray-200 px-2 py-0.5 rounded-lg transition font-semibold cursor-pointer whitespace-nowrap">↩️ Devolver</button>`
                            }
                        </div>
                    </div>
                `;
            }).join("");
        }
    }
}

// ==========================================
// OPERACIONES TRANSACCIONALES (ACTIVIDADES Y CANJES)
// ==========================================
function commitPlayerUpdate(playerKey, mutatorFn) {
    const p = allPlayers[playerKey];
    if (!p) return Promise.resolve();

    mutatorFn(p);
    // Limpiar contadores legados antes de recalcular desde los logs para evitar que resuciten al revertir
    p.activityCoins = 0;
    p.spentCoins = 0;
    p.adminBonus = 0;
    p.bonusCoins = 0;
    const ledger = computePlayerLedger(p);
    p.arcadeCoins = ledger.arcadeCoins;
    p.activityCoins = ledger.activityCoins;
    p.spentCoins = ledger.spentCoins;
    p.adminBonus = ledger.activityCoins - ledger.spentCoins;
    p.bonusCoins = ledger.activityCoins - ledger.spentCoins;
    p.totalChiCoins = ledger.netCoins;
    p.lastUpdated = Date.now();

    if (isSandboxMode) {
        saveLocalSandboxPlayers(allPlayers);
        selectPlayer(playerKey, false);
        return Promise.resolve();
    }

    selectPlayer(playerKey, false);
    return db.ref(`players/${playerKey}`).update({
        activityLogs: p.activityLogs || null,
        redemptionLogs: p.redemptionLogs || null,
        arcadeCoins: p.arcadeCoins,
        activityCoins: p.activityCoins,
        spentCoins: p.spentCoins,
        adminBonus: p.adminBonus,
        bonusCoins: p.bonusCoins,
        totalChiCoins: p.totalChiCoins,
        lastUpdated: firebase.database.ServerValue.TIMESTAMP
    }).catch(err => {
        showStandAlert({
            title: "Error al sincronizar",
            message: "No se pudo guardar en Firebase: " + err.message,
            icon: "⚠️",
            tone: "danger"
        });
    });
}

async function addActivityPoints(type, defaultLabel, amount) {
    if (!selectedPlayerKey) return;
    const p = allPlayers[selectedPlayerKey];
    if (!p) return;
    const cleanAmount = parseInt(amount);
    if (isNaN(cleanAmount) || cleanAmount <= 0) return;

    const ledger = computePlayerLedger(p);
    if (type === "plinko" && ledger.hasPlayedPlinko) {
        await showStandAlert({
            title: "Turno de Plinko ya usado",
            message: `${getPlayerDisplayTag(p, selectedPlayerKey)} ya jugó Plinko.\n\nSi fue un error, primero presiona "↩️ Revertir" en su historial.`,
            icon: "🎯",
            tone: "amber"
        });
        return;
    }
    if (type === "yahtzee" && ledger.hasPlayedYahtzee) {
        await showStandAlert({
            title: "Turno de Yahtzee ya usado",
            message: `${getPlayerDisplayTag(p, selectedPlayerKey)} ya jugó Yahtzee.\n\nSi fue un error, primero presiona "↩️ Revertir" en su historial.`,
            icon: "🎲",
            tone: "amber"
        });
        return;
    }

    const logId = "act_" + Date.now() + "_" + Math.random().toString(36).substring(2, 6);
    const entry = {
        id: logId,
        type: type || "bonus",
        label: defaultLabel || "Actividad",
        amount: cleanAmount,
        timestamp: Date.now()
    };

    commitPlayerUpdate(selectedPlayerKey, (playerObj) => {
        if (!playerObj.activityLogs || typeof playerObj.activityLogs !== "object") playerObj.activityLogs = {};
        playerObj.activityLogs[logId] = entry;
    });
}

async function applyCustomActivity() {
    if (!selectedPlayerKey) return;
    const typeSelect = document.getElementById("customActivityType");
    const noteInput = document.getElementById("customActivityNote");
    const amountInput = document.getElementById("customAmountInput");

    const type = typeSelect.value;
    const customNote = (noteInput.value || "").trim();
    const amount = parseInt(amountInput.value);

    if (isNaN(amount) || amount <= 0) {
        await showStandAlert({
            title: "Falta la cantidad",
            message: "Ingresa una cantidad positiva de ChiCoins.",
            icon: "🪙",
            tone: "amber"
        });
        return;
    }

    let baseLabel = "Cortesía / Extra";
    if (type === "plinko") baseLabel = "Plinko";
    else if (type === "yahtzee") baseLabel = "Yahtzee";

    const finalLabel = customNote ? `${baseLabel}: ${customNote}` : baseLabel;

    await addActivityPoints(type, finalLabel, amount);
    noteInput.value = "";
    amountInput.value = "";
}

async function redeemInventoryItem(itemId) {
    if (!selectedPlayerKey || isRedeeming) return;
    const targetPlayerKey = selectedPlayerKey;
    const p = allPlayers[targetPlayerKey];
    const item = allInventory[itemId];
    if (!p || !item) return;

    const cost = parseInt(item.cost) || 0;
    const currentStock = parseInt(item.stock) || 0;
    const ledger = computePlayerLedger(p);
    const itemGroup = getItemProductGroup(item);
    const redeemedGroups = getPlayerRedeemedGroups(p);

    if (redeemedGroups.has(itemGroup)) {
        await showStandAlert({
            title: "Ya canjeó este producto",
            detail: `${item.emoji || "🎁"} ${item.name}`,
            message: `${getPlayerDisplayTag(p, targetPlayerKey)} ya tiene una pieza de este producto (incluyendo cualquier otra talla o color).\n\nSi desea cambiarla, primero presiona "↩️ Devolver" en su historial.`,
            icon: "🔒",
            tone: "amber"
        });
        return;
    }
    if (ledger.activeRedemptionsCount >= MAX_REDEMPTIONS_PER_GUEST) {
        await showStandAlert({
            title: `Límite de ${MAX_REDEMPTIONS_PER_GUEST} premios alcanzado`,
            message: `${getPlayerDisplayTag(p, targetPlayerKey)} ya canjeó ${ledger.activeRedemptionsCount} artículos.\n\nSi desea cambiar alguno, primero presiona "↩️ Devolver" en su historial.`,
            icon: "🔒",
            tone: "amber"
        });
        return;
    }
    if (currentStock <= 0) {
        await showStandAlert({
            title: "Artículo agotado",
            detail: `${item.emoji || "🎁"} ${item.name}`,
            message: "Ya no quedan unidades disponibles.",
            icon: "📦",
            tone: "amber"
        });
        return;
    }
    if (ledger.netCoins < cost) {
        await showStandAlert({
            title: "Saldo insuficiente",
            detail: `${item.emoji || "🎁"} ${item.name} · ${cost.toLocaleString()} 🪙`,
            message: `${getPlayerDisplayTag(p, targetPlayerKey)} tiene ${ledger.netCoins.toLocaleString()} 🪙 disponibles.`,
            icon: "🪙",
            tone: "amber"
        });
        return;
    }

    isRedeeming = true;

    const finalizePlayerRedemption = () => {
        const logId = "red_" + Date.now() + "_" + Math.random().toString(36).substring(2, 6);
        const redemptionEntry = {
            id: logId,
            itemId: itemId,
            productGroup: itemGroup,
            itemName: item.name,
            emoji: item.emoji || "🛍️",
            cost: cost,
            timestamp: Date.now()
        };

        return commitPlayerUpdate(targetPlayerKey, (playerObj) => {
            if (!playerObj.redemptionLogs || typeof playerObj.redemptionLogs !== "object") playerObj.redemptionLogs = {};
            playerObj.redemptionLogs[logId] = redemptionEntry;
        });
    };

    if (isSandboxMode) {
        item.stock = Math.max(0, currentStock - 1);
        refreshInventoryUI();
        finalizePlayerRedemption().finally(() => {
            isRedeeming = false;
        });
        return;
    }

    // En Producción: descontar 1 unidad de forma atómica usando el nodo envuelto válido para reglas de Firebase
    const fallbackInventory = cloneDeep(allInventory);
    item.stock = Math.max(0, currentStock - 1);
    refreshInventoryUI();

    db.ref("players/__inventory__").transaction((serverNode) => {
        const currentItems = unwrapInventoryNode(serverNode) || cloneDeep(fallbackInventory);
        const srvItem = currentItems[itemId] || cloneDeep(fallbackInventory[itemId]);
        if (!srvItem) return;
        const srvStock = parseInt(srvItem.stock) || 0;
        if (srvStock <= 0) {
            return; // Aborta la transacción si otro celular del staff agotó la última unidad
        }
        srvItem.stock = srvStock - 1;
        currentItems[itemId] = srvItem;
        return wrapInventoryNodeForFirebase(currentItems);
    }, (error, committed, snapshot) => {
        if (error || !committed) {
            const unwrapped = snapshot ? unwrapInventoryNode(snapshot.val()) : null;
            if (unwrapped && unwrapped[itemId]) {
                allInventory = unwrapped;
            } else {
                item.stock = 0;
            }
            refreshInventoryUI();
            isRedeeming = false;
            showStandAlert({
                title: "Se acaba de agotar",
                detail: `${item.emoji || "🎁"} ${item.name}`,
                message: "Otro celular del staff entregó la última unidad.",
                icon: "📦",
                tone: "amber"
            });
            return;
        }

        const unwrapped = snapshot ? unwrapInventoryNode(snapshot.val()) : null;
        if (unwrapped && Object.keys(unwrapped).length > 0) {
            allInventory = unwrapped;
            refreshInventoryUI();
        }

        finalizePlayerRedemption().finally(() => {
            isRedeeming = false;
        });
    });
}

async function revertActivityLog(logKey) {
    if (!selectedPlayerKey) return;
    const p = allPlayers[selectedPlayerKey];
    const entry = p?.activityLogs?.[logKey];
    if (!entry || entry.reverted || entry.type === "reversal" || (parseInt(entry.amount) || 0) <= 0) return;

    const amt = parseInt(entry.amount) || 0;
    const ok = await showStandConfirm({
        title: "¿Revertir esta actividad?",
        detail: `${entry.label} · +${amt.toLocaleString()} 🪙`,
        message: "Se registrará un movimiento de reversión (-" + amt.toLocaleString() + " 🪙) en el historial y se descontará del saldo.",
        icon: "↩️",
        tone: "amber",
        confirmText: "Sí, revertir",
        cancelText: "Cancelar"
    });
    if (ok) {
        const now = Date.now();
        const revKey = `rev_${logKey}`;
        commitPlayerUpdate(selectedPlayerKey, (playerObj) => {
            if (!playerObj.activityLogs || !playerObj.activityLogs[logKey]) return;
            playerObj.activityLogs[logKey] = Object.assign({}, playerObj.activityLogs[logKey], {
                reverted: true,
                revertedAt: now
            });
            playerObj.activityLogs[revKey] = {
                id: revKey,
                type: "reversal",
                reversesKey: logKey,
                reversesType: entry.type || "bonus",
                label: `Reversión: ${entry.label || "Actividad"}`,
                labelEn: `Reversal: ${entry.labelEn || entry.label || "Activity"}`,
                amount: -amt,
                timestamp: now
            };
        });
    }
}

async function revertRedemptionLog(logKey) {
    if (!selectedPlayerKey) return;
    const p = allPlayers[selectedPlayerKey];
    const entry = p?.redemptionLogs?.[logKey];
    if (!entry || entry.reverted || entry.type === "reversal" || (parseInt(entry.cost) || 0) <= 0) return;

    const cost = parseInt(entry.cost) || 0;
    const ok = await showStandConfirm({
        title: "¿Devolver este artículo?",
        detail: `${entry.emoji || "🛍️"} ${entry.itemName} · +${cost.toLocaleString()} 🪙`,
        message: `Regresa +1 unidad al inventario, se registra la devolución (+${cost.toLocaleString()} 🪙) en el historial y se reembolsa a ${getPlayerDisplayTag(p, selectedPlayerKey)}.`,
        icon: "↩️",
        tone: "amber",
        confirmText: "Sí, devolver",
        cancelText: "Cancelar"
    });
    if (ok) {
        if (entry.itemId && allInventory[entry.itemId]) {
            adjustInventoryItemStock(entry.itemId, 1);
        }
        const now = Date.now();
        const revKey = `rev_${logKey}`;
        commitPlayerUpdate(selectedPlayerKey, (playerObj) => {
            if (!playerObj.redemptionLogs || !playerObj.redemptionLogs[logKey]) return;
            playerObj.redemptionLogs[logKey] = Object.assign({}, playerObj.redemptionLogs[logKey], {
                reverted: true,
                revertedAt: now
            });
            playerObj.redemptionLogs[revKey] = {
                id: revKey,
                type: "reversal",
                reversesKey: logKey,
                itemId: entry.itemId || "",
                productGroup: entry.productGroup || "",
                itemName: `Devolución: ${entry.itemName || "Artículo"}`,
                emoji: "↩️",
                cost: -cost,
                timestamp: now
            };
        });
    }
}

// ==========================================
// ZONA DE PELIGRO, LIMPIEZA SEGURA & BACKUPS
// ==========================================
async function cleanOnlyActivitiesAndRedemptions() {
    if (!(await requireMasterAdminPassword("Limpiar Canjes y Actividades", true))) return;
    const defStats = getDefaultInventoryStats();
    const envName = isSandboxMode ? "Pruebas (Sandbox)" : "Producción";
    const ok = await showStandConfirm({
        title: "Limpiar canjes y actividades",
        detail: `${envName} · Inventario a ${defStats.totalUnits} uds`,
        message: "Se borrarán únicamente los canjes y actividades del stand (Plinko / Yahtzee / Extras).\n\nTodos los récords del Arcade y los bonos del Ranking (y su candado) se mantienen intactos.",
        icon: "🧼",
        tone: "amber",
        confirmText: "Sí, limpiar",
        cancelText: "Cancelar"
    });
    if (!ok) return;

    try {
        allInventory = cloneDeep(DEFAULT_INVENTORY);
        persistInventoryState();
        // IMPORTANTE: NO se toca awardsLockState ni players/__awards_lock__ para proteger el corte del ranking

        const keys = Object.keys(allPlayers || {});
        for (const key of keys) {
            if (key.startsWith("__")) continue;
            const p = allPlayers[key];
            if (!p) continue;
            // Conservar intacto el bono oficial del ranking (award_ranking_2027) si ya fue acreditado
            const keptAward = (p.activityLogs && p.activityLogs[AWARD_LOG_KEY])
                ? cloneDeep(p.activityLogs[AWARD_LOG_KEY])
                : null;
            p.activityLogs = keptAward ? { [AWARD_LOG_KEY]: keptAward } : null;
            p.redemptionLogs = null;
            p.activityCoins = 0;
            p.spentCoins = 0;
            p.adminBonus = 0;
            p.bonusCoins = 0;
            const ledger = computePlayerLedger(p);
            p.arcadeCoins = ledger.arcadeCoins;
            p.activityCoins = ledger.activityCoins;
            p.spentCoins = 0;
            p.adminBonus = ledger.activityCoins;
            p.bonusCoins = ledger.activityCoins;
            p.totalChiCoins = ledger.netCoins;

            if (!isSandboxMode) {
                await db.ref(`players/${key}`).update({
                    activityLogs: p.activityLogs,
                    redemptionLogs: null,
                    activityCoins: p.activityCoins,
                    spentCoins: 0,
                    adminBonus: p.adminBonus,
                    bonusCoins: p.bonusCoins,
                    arcadeCoins: p.arcadeCoins,
                    totalChiCoins: p.totalChiCoins
                });
            }
        }

        if (isSandboxMode) {
            saveLocalSandboxPlayers(allPlayers);
        }

        renderPlayersTable();
        renderAwardsPreview();
        if (selectedPlayerKey && allPlayers[selectedPlayerKey]) {
            selectPlayer(selectedPlayerKey, true);
        }

        await showStandAlert({
            title: "Limpieza completada",
            detail: envName,
            message: `Inventario restaurado a ${defStats.totalUnits} unidades y canjes/actividades del stand limpiados. Todos los récords del Arcade y los bonos del Ranking siguen intactos.`,
            icon: "✅",
            tone: "success"
        });
    } catch (err) {
        await showStandAlert({ title: "Error al limpiar", message: err.message, icon: "⚠️", tone: "danger" });
    }
}

async function resetPlayerStats() {
    if (!selectedPlayerKey) return;
    const p = allPlayers[selectedPlayerKey];
    const tag = getPlayerDisplayTag(p, selectedPlayerKey);

    if (!(await requireMasterAdminPassword(`Reiniciar a Ceros a ${tag}`, true))) return;

    const ok = await showStandConfirm({
        title: "¿Reiniciar invitado a ceros?",
        detail: tag,
        message: "Se borrarán todos sus puntos del Arcade, actividades y canjes. Esta acción no se puede deshacer.",
        icon: "⚠️",
        tone: "danger",
        confirmText: "Sí, reiniciar",
        cancelText: "Cancelar"
    });
    if (ok) {
        p.scores = { chico: 0, chica: 0, maddie: 0, puebla: 0 };
        p.chiCoins = { chico: 0, chica: 0, maddie: 0, puebla: 0 };
        p.arcadeCoins = 0;
        p.activityCoins = 0;
        p.spentCoins = 0;
        p.activityLogs = null;
        p.redemptionLogs = null;
        p.bonusCoins = 0;
        p.adminBonus = 0;
        p.totalChiCoins = 0;
        p.totalScore = 0;
        p.timePlayedSeconds = 0;

        if (isSandboxMode) {
            saveLocalSandboxPlayers(allPlayers);
            selectPlayer(selectedPlayerKey, false);
            return;
        }

        db.ref(`players/${selectedPlayerKey}`).update({
            scores: { chico: 0, chica: 0, maddie: 0, puebla: 0 },
            chiCoins: { chico: 0, chica: 0, maddie: 0, puebla: 0 },
            arcadeCoins: 0,
            activityCoins: 0,
            spentCoins: 0,
            activityLogs: null,
            redemptionLogs: null,
            bonusCoins: 0,
            adminBonus: 0,
            totalChiCoins: 0,
            totalScore: 0,
            timePlayedSeconds: 0,
            lastUpdated: firebase.database.ServerValue.TIMESTAMP
        }).then(() => {
            selectPlayer(selectedPlayerKey, false);
        }).catch(err => showStandAlert({ title: "Error al reiniciar", message: err.message, icon: "⚠️", tone: "danger" }));
    }
}

function canSafelyDeactivateStandGuest(p) {
    if (!p || p.createdFrom !== "admin_stand" || hasCustomGamerTag(p)) return false;
    if ((parseInt(p.totalScore) || 0) !== 0) return false;
    const ledger = computePlayerLedger(p);
    return (
        ledger.arcadeCoins === 0 &&
        ledger.activityLogsList.length === 0 &&
        ledger.redemptionLogsList.length === 0
    );
}

async function deactivateUnusedStandGuest() {
    if (!selectedPlayerKey) return;
    const keyToDelete = selectedPlayerKey;
    const p = allPlayers[keyToDelete];
    if (!p) return;

    if (!canSafelyDeactivateStandGuest(p)) {
        await showStandAlert({
            title: "No se puede desactivar",
            message: "Este invitado ya tiene GamerTag, récords de Arcade, actividades o canjes.\n\nSi fue un error, primero revierte sus movimientos (o pide a los novios usar 🔒 Borrar Invitado).",
            icon: "🔒",
            tone: "amber"
        });
        return;
    }

    const name = getPlayerDisplayTag(p, keyToDelete);
    const ok = await showStandConfirm({
        title: "¿Desactivar invitado?",
        detail: name,
        message: "Como no tiene puntos de Arcade, actividades ni canjes, volverá a la lista de la Trix sin activar.",
        icon: "↩️",
        tone: "amber",
        confirmText: "Sí, desactivar",
        cancelText: "Cancelar"
    });
    if (!ok) return;

    delete allPlayers[keyToDelete];
    selectedPlayerKey = null;

    document.getElementById("noSelectionState").classList.remove("hidden");
    document.getElementById("selectionState").classList.add("hidden");
    document.getElementById("selectionState").classList.remove("flex");
    renderPlayersTable();

    if (isSandboxMode) {
        saveLocalSandboxPlayers(allPlayers);
        return;
    }

    db.ref(`players/${keyToDelete}`).remove().catch(err => showStandAlert({ title: "Error al desactivar", message: err.message, icon: "⚠️", tone: "danger" }));
}
window.deactivateUnusedStandGuest = deactivateUnusedStandGuest;

async function deletePlayerRecord() {
    if (!selectedPlayerKey) return;
    const p = allPlayers[selectedPlayerKey];
    const tag = getPlayerDisplayTag(p, selectedPlayerKey);

    if (!(await requireMasterAdminPassword(`Borrar Invitado (${tag})`, true))) return;

    const ok = await showStandConfirm({
        title: "¿Borrar este invitado?",
        detail: tag,
        message: "Se eliminará por completo su registro en la base de datos. Esta acción no se puede deshacer.",
        icon: "🗑️",
        tone: "danger",
        confirmText: "Sí, borrar",
        cancelText: "Cancelar"
    });
    if (ok) {
        const keyToDelete = selectedPlayerKey;
        delete allPlayers[keyToDelete];
        selectedPlayerKey = null;

        document.getElementById("noSelectionState").classList.remove("hidden");
        document.getElementById("selectionState").classList.add("hidden");
        document.getElementById("selectionState").classList.remove("flex");
        renderPlayersTable();

        if (isSandboxMode) {
            saveLocalSandboxPlayers(allPlayers);
            return;
        }

        db.ref(`players/${keyToDelete}`).remove().catch(err => showStandAlert({ title: "Error al borrar", message: err.message, icon: "⚠️", tone: "danger" }));
    }
}

async function purgeGhostDuplicatePlayers() {
    if (!(await requireMasterAdminPassword("Purgar Duplicados sin GID", true))) return;
    const ghostKeys = [];
    const gidPlayers = [];
    
    Object.entries(allPlayers).forEach(([k, p]) => {
        if (!p || typeof p !== "object" || k.startsWith("__")) return;
        if (k.startsWith("GID_") || (p.guestId && String(p.guestId).startsWith("GID_"))) {
            gidPlayers.push({
                key: k,
                tag: (p.gamerTag || "").trim().toLowerCase(),
                realName: (p.realName || "").trim().toLowerCase()
            });
        }
    });

    Object.entries(allPlayers).forEach(([k, p]) => {
        if (!p || typeof p !== "object" || k.startsWith("__")) return;
        if (k.startsWith("GID_")) return;
        const pTag = (p.gamerTag || "").trim().toLowerCase();
        const pName = (p.realName || "").trim().toLowerCase();
        
        // Buscar si ya tiene una versión legítima con GID_
        const matchingGid = gidPlayers.find(g => (pTag && g.tag === pTag) || (pName && g.realName && g.realName === pName));
        if (matchingGid) {
            ghostKeys.push({ ghostKey: k, tag: p.gamerTag || k, legitimateKey: matchingGid.key });
        }
    });

    if (ghostKeys.length === 0) {
        await showStandAlert({
            title: "Base de datos limpia",
            message: "No se encontraron nodos duplicados sin GID.",
            icon: "✅",
            tone: "success"
        });
        return;
    }

    const listStr = ghostKeys.map(g => `• '${g.ghostKey}' (duplicado de '${g.legitimateKey}')`).join("\n");
    const ok = await showStandConfirm({
        title: `Purgar ${ghostKeys.length} duplicado(s)`,
        detail: listStr,
        message: "Se eliminarán los nodos fantasma sin GID para conservar únicamente los registros oficiales.",
        icon: "👻",
        tone: "danger",
        confirmText: "Sí, purgar",
        cancelText: "Cancelar"
    });
    if (ok) {
        for (const g of ghostKeys) {
            delete allPlayers[g.ghostKey];
            if (selectedPlayerKey === g.ghostKey) {
                selectedPlayerKey = null;
                document.getElementById("noSelectionState").classList.remove("hidden");
                document.getElementById("selectionState").classList.add("hidden");
                document.getElementById("selectionState").classList.remove("flex");
            }
            if (!isSandboxMode) {
                await db.ref(`players/${g.ghostKey}`).remove().catch(err => console.error("Error al purgar:", err));
            }
        }
        if (isSandboxMode) {
            saveLocalSandboxPlayers(allPlayers);
        }
        renderPlayersTable();
        await showStandAlert({
            title: "Duplicados eliminados",
            message: `Se purgaron con éxito ${ghostKeys.length} nodo(s) duplicado(s).`,
            icon: "✅",
            tone: "success"
        });
    }
}

async function wipeEntireDatabase() {
    const envName = isSandboxMode ? "Pruebas (Sandbox)" : "Producción";
    if (!(await requireMasterAdminPassword(`BORRAR TODOS LOS JUGADORES (${envName})`, true))) return;
    const ok = await showStandConfirm({
        title: "¿Borrar TODOS los jugadores?",
        detail: envName,
        message: "Esta acción eliminará todos los registros de jugadores. Asegúrate de tener un backup antes de continuar.",
        icon: "🚨",
        tone: "danger",
        confirmText: "Sí, borrar todo",
        cancelText: "Cancelar"
    });
    if (ok) {
        if (isSandboxMode) {
            allPlayers = {};
            saveLocalSandboxPlayers({});
            selectedPlayerKey = null;
            document.getElementById("noSelectionState").classList.remove("hidden");
            document.getElementById("selectionState").classList.add("hidden");
            document.getElementById("selectionState").classList.remove("flex");
            renderPlayersTable();
            await showStandAlert({ title: "Pruebas limpiadas", message: "Jugadores de Pruebas (Sandbox) eliminados.", icon: "✅", tone: "success" });
            return;
        }

        try {
            const keys = Object.keys(allPlayers || {});
            for (const k of keys) {
                if (!k.startsWith("__")) {
                    await db.ref(`players/${k}`).remove();
                }
            }
            await showStandAlert({ title: "Base limpiada", message: `Todos los jugadores de ${envName} fueron eliminados.`, icon: "✅", tone: "success" });
            document.getElementById("noSelectionState").classList.remove("hidden");
            document.getElementById("selectionState").classList.add("hidden");
            document.getElementById("selectionState").classList.remove("flex");
            selectedPlayerKey = null;
        } catch (err) {
            await showStandAlert({ title: "Error al borrar", message: err.message, icon: "⚠️", tone: "danger" });
        }
    }
}

async function downloadBackupJSON() {
    if (!(await requireMasterAdminPassword("Descargar Backup", false))) return;
    const envTag = isSandboxMode ? "sandbox" : "produccion";
    const backupPayload = {
        environment: envTag,
        timestamp: new Date().toISOString(),
        players: allPlayers || {},
        inventory: allInventory || {}
    };
    const dateStr = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backupPayload, null, 2));
    const dlAnchor = document.createElement("a");
    dlAnchor.setAttribute("href", dataStr);
    dlAnchor.setAttribute("download", `backup-boda-${envTag}-${dateStr}.json`);
    document.body.appendChild(dlAnchor);
    dlAnchor.click();
    dlAnchor.remove();
}

async function restoreBackupJSON(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    if (!(await requireMasterAdminPassword("Restaurar Backup", true))) {
        event.target.value = "";
        return;
    }

    const reader = new FileReader();
    reader.onload = async function(e) {
        try {
            const parsed = JSON.parse(e.target.result);
            if (!parsed || typeof parsed !== "object") {
                await showStandAlert({ title: "Archivo inválido", message: "Selecciona un respaldo JSON válido.", icon: "⚠️", tone: "danger" });
                return;
            }
            const hasStructuredBackup = parsed.players || parsed.inventory;
            const rawPlayersToRestore = hasStructuredBackup ? (parsed.players || {}) : parsed;
            const playersToRestore = extractCleanPlayers(rawPlayersToRestore);
            const inventoryToRestore = hasStructuredBackup ? (parsed.inventory || null) : unwrapInventoryNode(rawPlayersToRestore.__inventory__);

            const count = Object.keys(playersToRestore).length;
            const envName = isSandboxMode ? "Pruebas (Sandbox)" : "Producción";
            const ok = await showStandConfirm({
                title: "¿Restaurar respaldo?",
                detail: `${envName} · ${count} jugadores${inventoryToRestore ? " + inventario" : ""}`,
                message: "Se reemplazarán los datos con el contenido de este archivo.",
                icon: "📤",
                tone: "amber",
                confirmText: "Sí, restaurar",
                cancelText: "Cancelar"
            });
            if (!ok) {
                event.target.value = "";
                return;
            }

            if (inventoryToRestore) {
                allInventory = inventoryToRestore;
                persistInventoryState();
            }

            if (isSandboxMode) {
                allPlayers = playersToRestore;
                saveLocalSandboxPlayers(allPlayers);
                renderPlayersTable();
                await showStandAlert({ title: "Respaldo restaurado", message: `Listo en ${envName}.`, icon: "✅", tone: "success" });
                return;
            }

            for (const k of Object.keys(playersToRestore)) {
                await db.ref(`players/${k}`).set(playersToRestore[k]);
            }
            await showStandAlert({ title: "Respaldo restaurado", message: `Listo en ${envName}.`, icon: "✅", tone: "success" });
        } catch (err) {
            await showStandAlert({ title: "Error al restaurar", message: err.message, icon: "⚠️", tone: "danger" });
        } finally {
            event.target.value = "";
        }
    };
    reader.readAsText(file);
}

// ==========================================
// PREMIOS AUTOMÁTICOS DEL RANKING (REGLA 1-2-2-4)
// ==========================================
function assignCompetitionRanks(list, scoreFn, maxRank) {
    const valid = list
        .filter(item => scoreFn(item) > 0)
        .sort((a, b) => scoreFn(b) - scoreFn(a));
    const result = [];
    let prevScore = null;
    let currentRank = 0;
    for (let i = 0; i < valid.length; i++) {
        const s = scoreFn(valid[i]);
        if (prevScore === null || s !== prevScore) {
            currentRank = i + 1;
            prevScore = s;
        }
        if (currentRank > maxRank) break;
        result.push({ rank: currentRank, score: s, item: valid[i] });
    }
    return result;
}

function computeRankingAwards(playersMap) {
    const cleanMap = extractCleanPlayers(playersMap || {});
    const eligible = [];
    Object.keys(cleanMap).forEach(key => {
        const p = cleanMap[key];
        if (!p) return;
        const gid = String(p.guestId || key).trim();
        if (EXCLUDED_AWARD_GIDS.has(key) || EXCLUDED_AWARD_GIDS.has(gid)) return;
        const scores = p.scores || {};
        const sChico = parseInt(scores.chico) || 0;
        const sChica = parseInt(scores.chica) || 0;
        const sMaddie = parseInt(scores.maddie) || 0;
        const sPuebla = parseInt(scores.puebla) || 0;
        const totalScore = sChico + sChica + sMaddie + sPuebla;
        eligible.push({
            playerKey: key,
            gid,
            gamerTag: String(p.gamerTag || key),
            realName: String(p.realName || ""),
            scores: { chico: sChico, chica: sChica, maddie: sMaddie, puebla: sPuebla },
            totalScore
        });
    });

    const winnersByKey = {};
    const globalRanked = assignCompetitionRanks(eligible, p => p.totalScore, 5);
    const globalKeys = new Set();
    const listOrdered = [];

    globalRanked.forEach(({ rank, score, item }) => {
        const amount = GLOBAL_AWARD_BONUSES[rank] || 0;
        if (amount <= 0) return;
        globalKeys.add(item.playerKey);
        const entry = {
            playerKey: item.playerKey,
            gid: item.gid,
            gamerTag: item.gamerTag,
            realName: item.realName,
            category: "global",
            categoryLabel: "Ranking Global",
            rank,
            score,
            amount,
            label: `🏆 ${rank}° Lugar Ranking Global`,
            labelEn: `🏆 #${rank} Overall Leaderboard`
        };
        winnersByKey[item.playerKey] = entry;
        listOrdered.push(entry);
    });

    const nonGlobal = eligible.filter(p => !globalKeys.has(p.playerKey));
    const gameMeta = [
        { key: "chico", es: "Chicosaurio", en: "Chicosaurus", icon: "🦖" },
        { key: "chica", es: "Atrapa el Amor", en: "Love in the Air", icon: "👰🏻‍♀️" },
        { key: "maddie", es: "Atrapa a Maddie", en: "Whack-a-Maddie!", icon: "🐶" },
        { key: "puebla", es: "Camino a Puebla", en: "Road to Puebla", icon: "🚗" }
    ];

    gameMeta.forEach(gm => {
        const ranked = assignCompetitionRanks(nonGlobal, p => p.scores[gm.key], 3);
        ranked.forEach(({ rank, score, item }) => {
            const amount = GAME_AWARD_BONUSES[rank] || 0;
            if (amount <= 0) return;
            const prev = winnersByKey[item.playerKey];
            // Máximo 1 premio especial por persona (se conserva el más alto)
            if (prev && prev.amount >= amount) return;
            const entry = {
                playerKey: item.playerKey,
                gid: item.gid,
                gamerTag: item.gamerTag,
                realName: item.realName,
                category: gm.key,
                categoryLabel: `${gm.icon} ${gm.es}`,
                rank,
                score,
                amount,
                label: `🏆 ${rank}° Lugar ${gm.es}`,
                labelEn: `🏆 #${rank} ${gm.en}`
            };
            winnersByKey[item.playerKey] = entry;
        });
    });

    const finalList = Object.values(winnersByKey);
    const catOrder = { global: 0, chico: 1, chica: 2, maddie: 3, puebla: 4 };
    finalList.sort((a, b) => {
        const cA = catOrder[a.category] ?? 99;
        const cB = catOrder[b.category] ?? 99;
        if (cA !== cB) return cA - cB;
        if (a.rank !== b.rank) return a.rank - b.rank;
        return a.gamerTag.localeCompare(b.gamerTag);
    });

    const totalBonus = finalList.reduce((acc, w) => acc + (parseInt(w.amount) || 0), 0);
    return { winnersByKey, list: finalList, totalBonus };
}

function renderAwardsPreview() {
    const tbody = document.getElementById("awardsPreviewTableBody");
    const badge = document.getElementById("awardsStatusBadge");
    const totalEl = document.getElementById("awardsTotalPreview");
    const countEl = document.getElementById("awardsWinnersCount");
    const lockInfo = document.getElementById("awardsLockInfoText");
    const distBtn = document.getElementById("distributeAwardsBtn");
    const revBtn = document.getElementById("revertAwardsBtn");
    if (!tbody) return;

    const isAwarded = Boolean(awardsLockState && awardsLockState.awarded);
    let displayList = [];
    let totalBonus = 0;

    if (isAwarded && awardsLockState.winners && typeof awardsLockState.winners === "object") {
        displayList = Object.values(awardsLockState.winners);
        const catOrder = { global: 0, chico: 1, chica: 2, maddie: 3, puebla: 4 };
        displayList.sort((a, b) => {
            const cA = catOrder[a.category] ?? 99;
            const cB = catOrder[b.category] ?? 99;
            if (cA !== cB) return cA - cB;
            if ((a.rank || 0) !== (b.rank || 0)) return (a.rank || 0) - (b.rank || 0);
            return String(a.gamerTag || "").localeCompare(String(b.gamerTag || ""));
        });
        totalBonus = displayList.reduce((acc, w) => acc + (parseInt(w.amount) || 0), 0);
    } else {
        const computed = computeRankingAwards(allPlayers);
        displayList = computed.list;
        totalBonus = computed.totalBonus;
    }

    if (totalEl) totalEl.innerText = totalBonus.toLocaleString();
    if (countEl) countEl.innerText = displayList.length;

    if (badge) {
        if (isAwarded) {
            badge.className = "text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full";
            badge.innerText = "✅ Acreditados";
        } else {
            badge.className = "text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-0.5 rounded-full";
            badge.innerText = "⏳ Pendiente de corte";
        }
    }

    if (lockInfo) {
        if (isAwarded) {
            const dt = awardsLockState.awardedAt ? new Date(awardsLockState.awardedAt).toLocaleString("es-MX") : "—";
            lockInfo.innerText = `✅ Premios congelados y acreditados el ${dt}. Los invitados pueden seguir jugando para sumar ChiCoins normales.`;
        } else {
            lockInfo.innerText = "Se acredita automáticamente al abrir el Arcade o Admin después del sábado 13 de febrero a las 12:00 PM (CDMX).";
        }
    }

    if (distBtn) distBtn.classList.toggle("hidden", isAwarded);
    if (revBtn) revBtn.classList.toggle("hidden", !isAwarded);

    if (displayList.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="py-4 text-center text-gray-400 italic">Sin ganadores calculados aún.</td></tr>`;
        return;
    }

    tbody.innerHTML = displayList.map(w => {
        const medal = w.rank === 1 ? "🥇" : (w.rank === 2 ? "🥈" : (w.rank === 3 ? "🥉" : `#${w.rank}`));
        const catText = w.categoryLabel || (w.category === "global" ? "Ranking Global" : w.category);
        return `
            <tr class="hover:bg-white transition">
                <td class="py-1.5 px-2.5 font-semibold text-gray-700 whitespace-nowrap">${catText}</td>
                <td class="py-1.5 px-2 whitespace-nowrap font-bold">${medal}</td>
                <td class="py-1.5 px-2">
                    <span class="font-bold text-gray-800">${w.gamerTag || w.playerKey}</span>
                    ${w.realName ? `<span class="text-[10px] text-gray-400 ml-1">(${w.realName})</span>` : ""}
                </td>
                <td class="py-1.5 px-2 text-right font-monogram text-gray-600">${(parseInt(w.score) || 0).toLocaleString()}</td>
                <td class="py-1.5 px-2.5 text-right font-monogram font-extrabold text-[#52582f] text-sm">+${(parseInt(w.amount) || 0).toLocaleString()}</td>
            </tr>
        `;
    }).join("");
}

async function applyAwardsToPlayers(winnersByKey, awardedAtTs, forceSandbox) {
    const keys = Object.keys(winnersByKey || {});
    for (const key of keys) {
        const w = winnersByKey[key];
        const p = allPlayers[key];
        if (!w || !p) continue;
        if (!p.activityLogs || typeof p.activityLogs !== "object") p.activityLogs = {};
        if (p.activityLogs[AWARD_LOG_KEY]) continue; // Idempotente: jamás duplicar

        const logEntry = {
            id: AWARD_LOG_KEY,
            type: "award",
            category: w.category,
            rank: w.rank,
            label: w.label,
            labelEn: w.labelEn,
            amount: w.amount,
            timestamp: awardedAtTs
        };
        p.activityLogs[AWARD_LOG_KEY] = logEntry;
        p.activityCoins = 0;
        p.adminBonus = 0;
        p.bonusCoins = 0;
        const ledger = computePlayerLedger(p);
        p.arcadeCoins = ledger.arcadeCoins;
        p.activityCoins = ledger.activityCoins;
        p.spentCoins = ledger.spentCoins;
        p.adminBonus = ledger.activityCoins - ledger.spentCoins;
        p.bonusCoins = ledger.activityCoins - ledger.spentCoins;
        p.totalChiCoins = ledger.netCoins;
        p.lastUpdated = awardedAtTs;

        if (!forceSandbox) {
            await db.ref(`players/${key}`).update({
                [`activityLogs/${AWARD_LOG_KEY}`]: logEntry,
                arcadeCoins: p.arcadeCoins,
                activityCoins: p.activityCoins,
                spentCoins: p.spentCoins,
                adminBonus: p.adminBonus,
                bonusCoins: p.bonusCoins,
                totalChiCoins: p.totalChiCoins,
                lastUpdated: firebase.database.ServerValue.TIMESTAMP
            }).catch(err => console.warn("Error acreditando bono a", key, err));
        }
    }
    if (forceSandbox) {
        saveLocalSandboxPlayers(allPlayers);
    }
}

async function checkAndAutoDistributeRankingAwards(rawPlayersMap) {
    if (isSandboxMode || isDistributingAwards) return;
    isDistributingAwards = true;
    try {
        const computed = computeRankingAwards(rawPlayersMap || allPlayers);
        if (computed.list.length === 0) return;
        const awardedAtTs = Date.now();
        const lockPayload = {
            gamerTag: "__awards_lock__",
            guestId: "__awards_lock__",
            realName: "__system__",
            partyId: "system",
            awarded: true,
            awardedAt: awardedAtTs,
            cutoffIso: RANKING_CUTOFF_ISO,
            totalBonus: computed.totalBonus,
            winnersCount: computed.list.length,
            winners: computed.winnersByKey
        };
        const txRes = await db.ref(`players/${AWARDS_LOCK_KEY}`).transaction((current) => {
            if (current && current.awarded) return; // Otro cliente ya los acreditó
            return lockPayload;
        });
        if (txRes && txRes.committed) {
            awardsLockState = lockPayload;
            await applyAwardsToPlayers(computed.winnersByKey, awardedAtTs, false);
            renderPlayersTable();
            renderAwardsPreview();
            if (selectedPlayerKey && allPlayers[selectedPlayerKey]) selectPlayer(selectedPlayerKey, true);
        }
    } catch (e) {
        console.warn("Aviso en auto-acreditación de ranking:", e);
    } finally {
        isDistributingAwards = false;
    }
}

async function triggerManualRankingAwards() {
    if (!(await requireMasterAdminPassword("Acreditar Premios del Ranking", true))) return;
    const envName = isSandboxMode ? "Pruebas (Sandbox)" : "Producción";
    const computed = computeRankingAwards(allPlayers);
    if (computed.list.length === 0) {
        await showStandAlert({ title: "Sin ganadores elegibles", message: "No hay jugadores elegibles para premiar.", icon: "ℹ️", tone: "olivo" });
        return;
    }
    const ok = await showStandConfirm({
        title: "¿Acreditar bonos del Ranking?",
        detail: `${envName} · ${computed.list.length} ganadores · ${computed.totalBonus.toLocaleString()} 🪙`,
        message: "Esto congelará la premiación y sumará el bono como movimiento en cada perfil.",
        icon: "🏆",
        tone: "olivo",
        confirmText: "Sí, acreditar",
        cancelText: "Cancelar"
    });
    if (!ok) return;
    const awardedAtTs = Date.now();
    const lockPayload = {
        gamerTag: "__awards_lock__",
        guestId: "__awards_lock__",
        realName: "__system__",
        partyId: "system",
        awarded: true,
        awardedAt: awardedAtTs,
        cutoffIso: RANKING_CUTOFF_ISO,
        totalBonus: computed.totalBonus,
        winnersCount: computed.list.length,
        winners: computed.winnersByKey
    };

    if (isSandboxMode) {
        awardsLockState = lockPayload;
        try { localStorage.setItem(LS_SANDBOX_AWARDS_LOCK, JSON.stringify(lockPayload)); } catch (e) {}
        await applyAwardsToPlayers(computed.winnersByKey, awardedAtTs, true);
        renderPlayersTable();
        renderAwardsPreview();
        if (selectedPlayerKey && allPlayers[selectedPlayerKey]) selectPlayer(selectedPlayerKey, true);
        await showStandAlert({
            title: "Bonos acreditados",
            detail: `${envName} · ${computed.list.length} ganadores`,
            message: `Total repartido: ${computed.totalBonus.toLocaleString()} 🪙.`,
            icon: "✅",
            tone: "success"
        });
        return;
    }

    isDistributingAwards = true;
    try {
        const txRes = await db.ref(`players/${AWARDS_LOCK_KEY}`).transaction((current) => {
            if (current && current.awarded) return;
            return lockPayload;
        });
        if (!txRes || !txRes.committed) {
            await showStandAlert({ title: "Ya acreditados", message: "Los premios del ranking ya habían sido acreditados previamente.", icon: "ℹ️", tone: "olivo" });
            return;
        }
        awardsLockState = lockPayload;
        await applyAwardsToPlayers(computed.winnersByKey, awardedAtTs, false);
        renderPlayersTable();
        renderAwardsPreview();
        if (selectedPlayerKey && allPlayers[selectedPlayerKey]) selectPlayer(selectedPlayerKey, true);
        await showStandAlert({
            title: "Bonos acreditados",
            detail: `${envName} · ${computed.list.length} ganadores`,
            message: `Total repartido: ${computed.totalBonus.toLocaleString()} 🪙.`,
            icon: "✅",
            tone: "success"
        });
    } catch (err) {
        await showStandAlert({ title: "Error al acreditar", message: err.message, icon: "⚠️", tone: "danger" });
    } finally {
        isDistributingAwards = false;
    }
}
window.triggerManualRankingAwards = triggerManualRankingAwards;

async function revertRankingAwards() {
    if (!(await requireMasterAdminPassword("Borrar y Recalcular Premios del Ranking", true))) return;
    const envName = isSandboxMode ? "Pruebas (Sandbox)" : "Producción";
    const previewComputed = computeRankingAwards(allPlayers);
    const ok = await showStandConfirm({
        title: "¿Borrar y recalcular premios del Ranking?",
        detail: `${envName} · Ranking actual: ${previewComputed.list.length} ganadores · ${previewComputed.totalBonus.toLocaleString()} 🪙`,
        message: `Se borrarán los bonos del ranking acreditados anteriormente (${AWARD_LOG_KEY}) y al momento se recalcularán y acreditarán según las posiciones actuales del Arcade. No toca Plinko, Yahtzee ni canjes.`,
        icon: "🔄",
        tone: "danger",
        confirmText: "Sí, borrar y recalcular",
        cancelText: "Cancelar"
    });
    if (!ok) return;

    isDistributingAwards = true;
    try {
        const keys = Object.keys(allPlayers || {});
        for (const key of keys) {
            const p = allPlayers[key];
            if (!p || !p.activityLogs || !p.activityLogs[AWARD_LOG_KEY]) continue;
            delete p.activityLogs[AWARD_LOG_KEY];
            p.activityCoins = 0;
            p.adminBonus = 0;
            p.bonusCoins = 0;
            const ledger = computePlayerLedger(p);
            p.arcadeCoins = ledger.arcadeCoins;
            p.activityCoins = ledger.activityCoins;
            p.spentCoins = ledger.spentCoins;
            p.adminBonus = ledger.activityCoins - ledger.spentCoins;
            p.bonusCoins = ledger.activityCoins - ledger.spentCoins;
            p.totalChiCoins = ledger.netCoins;
            if (!isSandboxMode) {
                await db.ref(`players/${key}`).update({
                    [`activityLogs/${AWARD_LOG_KEY}`]: null,
                    arcadeCoins: p.arcadeCoins,
                    activityCoins: p.activityCoins,
                    spentCoins: p.spentCoins,
                    adminBonus: p.adminBonus,
                    bonusCoins: p.bonusCoins,
                    totalChiCoins: p.totalChiCoins
                }).catch(() => {});
            }
        }

        const computed = computeRankingAwards(allPlayers);
        if (computed.list.length === 0) {
            awardsLockState = null;
            if (isSandboxMode) {
                saveLocalSandboxPlayers(allPlayers);
                try { localStorage.removeItem(LS_SANDBOX_AWARDS_LOCK); } catch (e) {}
            } else {
                await db.ref(`players/${AWARDS_LOCK_KEY}`).remove().catch(() => {});
            }
            renderPlayersTable();
            renderAwardsPreview();
            if (selectedPlayerKey && allPlayers[selectedPlayerKey]) selectPlayer(selectedPlayerKey, true);
            await showStandAlert({
                title: "Bonos anteriores borrados",
                detail: envName,
                message: "Se borraron los bonos del ranking anteriores. No hubo ganadores elegibles para acreditar en el estatus actual.",
                icon: "ℹ️",
                tone: "olivo"
            });
            return;
        }

        const awardedAtTs = Date.now();
        const lockPayload = {
            gamerTag: "__awards_lock__",
            guestId: "__awards_lock__",
            realName: "__system__",
            partyId: "system",
            awarded: true,
            awardedAt: awardedAtTs,
            recalculatedAt: awardedAtTs,
            cutoffIso: RANKING_CUTOFF_ISO,
            totalBonus: computed.totalBonus,
            winnersCount: computed.list.length,
            winners: computed.winnersByKey
        };

        awardsLockState = lockPayload;
        if (isSandboxMode) {
            try { localStorage.setItem(LS_SANDBOX_AWARDS_LOCK, JSON.stringify(lockPayload)); } catch (e) {}
        } else {
            await db.ref(`players/${AWARDS_LOCK_KEY}`).set(lockPayload);
        }

        await applyAwardsToPlayers(computed.winnersByKey, awardedAtTs, isSandboxMode);
        renderPlayersTable();
        renderAwardsPreview();
        if (selectedPlayerKey && allPlayers[selectedPlayerKey]) selectPlayer(selectedPlayerKey, true);
        await showStandAlert({
            title: "Premios recalculados y acreditados",
            detail: `${envName} · ${computed.list.length} ganadores · ${computed.totalBonus.toLocaleString()} 🪙`,
            message: "Se borraron los bonos anteriores y se acreditaron de inmediato los nuevos premios según el ranking actual.",
            icon: "✅",
            tone: "success"
        });
    } catch (err) {
        await showStandAlert({ title: "Error al recalcular", message: err.message, icon: "⚠️", tone: "danger" });
    } finally {
        isDistributingAwards = false;
    }
}
window.revertRankingAwards = revertRankingAwards;
