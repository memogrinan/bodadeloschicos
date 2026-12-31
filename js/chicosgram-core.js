/* ==========================================================================
 * Chicosgram Core — Motor compartido (chicosgram.html, index.html, en/index.html)
 * --------------------------------------------------------------------------
 * - Mismo backend R2 (WORKER_URL /api/upload y /api/fotos)
 * - Detección real de soporte WebP en canvas (JPEG seguro en iOS Safari)
 * - Compresión secuencial con fallback sin Web Worker y canvas nativo
 * - Subida secuencial con timeout, reintentos y recuperación parcial
 * - Guardar / compartir vía Web Share API (Carrete iOS) con fallback download
 * - Likes opcionales en tiempo real vía Firebase RTDB (/chicosgram/likes)
 * - Opciones y gestos reutilizables para Fancybox v5 (anti-parpadeo iOS)
 * ========================================================================== */
(function (global) {
    "use strict";

    const WORKER_URL = "https://bodadeloschicos-fotos.memoge55.workers.dev";
    const MAX_BATCH = 10;
    const MAX_MY_UPLOADS = 300;
    const UPLOAD_MAX_ATTEMPTS = 3;
    const UPLOAD_TIMEOUT_MS = 45000;
    const UPLOAD_RETRY_DELAYS = [1500, 3000];

    const LS_KEYS = {
        paparazzi: "bodachicos_paparazzi_name",
        deviceId: "bodachicos_cg_uid",
        myUploads: "bodachicos_cg_my_uploads",
        lang: "bodachicos_lang"
    };

    const FIREBASE_CONFIG = {
        apiKey: "AIzaSyB66MnDDjpH7XILpVqfh2JLFz0nrPnTcSQ",
        authDomain: "boda-los-chicos.firebaseapp.com",
        databaseURL: "https://boda-los-chicos-default-rtdb.firebaseio.com",
        projectId: "boda-los-chicos",
        storageBucket: "boda-los-chicos.firebasestorage.app",
        messagingSenderId: "898026641890",
        appId: "1:898026641890:web:6467dc77ffeda37d5581bb",
        measurementId: "G-FB0N5FTMJZ"
    };

    let _cachedWebPSupport = null;
    let _memoryDeviceId = null;
    let _memoryMyUploads = [];
    let _memoryPaparazzi = "";
    let _mobileGesturesBound = false;

    // ----------------------------------------------------------------------
    // Helpers generales y almacenamiento seguro
    // ----------------------------------------------------------------------
    function safeGetLS(key) {
        try {
            return global.localStorage ? global.localStorage.getItem(key) : null;
        } catch (e) {
            return null;
        }
    }

    function safeSetLS(key, val) {
        try {
            if (global.localStorage) global.localStorage.setItem(key, val);
        } catch (e) {
            // Ignorar modo privado / cuota llena
        }
    }

    function getDeviceId() {
        const stored = safeGetLS(LS_KEYS.deviceId);
        if (stored && /^u_[a-z0-9_]+$/i.test(stored)) return stored;
        if (_memoryDeviceId) return _memoryDeviceId;
        const fresh = "u_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 10);
        _memoryDeviceId = fresh;
        safeSetLS(LS_KEYS.deviceId, fresh);
        return fresh;
    }

    function getSavedPaparazziName() {
        const stored = safeGetLS(LS_KEYS.paparazzi);
        return (stored !== null ? stored : _memoryPaparazzi).trim();
    }

    function setSavedPaparazziName(name) {
        const clean = (name || "").toString().trim().slice(0, 60);
        _memoryPaparazzi = clean;
        if (clean) safeSetLS(LS_KEYS.paparazzi, clean);
    }

    function getMyUploadIds() {
        const raw = safeGetLS(LS_KEYS.myUploads);
        if (raw) {
            try {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                    return parsed.filter(Boolean).map(String);
                }
            } catch (e) {
                // fallback a memoria
            }
        }
        return _memoryMyUploads.slice();
    }

    function addMyUploadId(id) {
        if (!id) return;
        const cleanId = String(id).trim();
        if (!cleanId) return;
        const current = getMyUploadIds();
        if (!current.includes(cleanId)) {
            current.unshift(cleanId);
            if (current.length > MAX_MY_UPLOADS) current.length = MAX_MY_UPLOADS;
            _memoryMyUploads = current;
            safeSetLS(LS_KEYS.myUploads, JSON.stringify(current));
        }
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
            .replace(/_/g, " ")
            .replace(/\s+/g, " ")
            .trim();
    }

    function sanitizeFirebaseKey(str) {
        return (str || "photo")
            .toString()
            .replace(/[.#$\[\]\/]/g, "_")
            .slice(0, 180);
    }

    function formatAuthorName(rawName) {
        const cleaned = (rawName || "")
            .toString()
            .replace(/[_-]+/g, " ")
            .replace(/\s+/g, " ")
            .trim();
        if (!cleaned) return "";
        return cleaned
            .split(" ")
            .map(w => w ? w.charAt(0).toUpperCase() + w.slice(1) : "")
            .join(" ");
    }

    function isIOS() {
        const ua = (navigator && navigator.userAgent) || "";
        const platform = (navigator && navigator.platform) || "";
        const maxTouch = (navigator && navigator.maxTouchPoints) || 0;
        return /iPad|iPhone|iPod/.test(ua) || (platform === "MacIntel" && maxTouch > 1);
    }

    function supportsCanvasWebP() {
        if (_cachedWebPSupport !== null) return _cachedWebPSupport;
        try {
            const canvas = document.createElement("canvas");
            canvas.width = 1;
            canvas.height = 1;
            if (!canvas.toDataURL) {
                _cachedWebPSupport = false;
                return false;
            }
            const dataUrl = canvas.toDataURL("image/webp");
            _cachedWebPSupport = typeof dataUrl === "string" && dataUrl.indexOf("data:image/webp") === 0;
        } catch (e) {
            _cachedWebPSupport = false;
        }
        return _cachedWebPSupport;
    }

    function wait(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    function stripExtension(name) {
        return (name || "foto").toString().replace(/\.[^/.]+$/, "") || "foto";
    }

    function mimeToExt(mime) {
        const m = (mime || "").toLowerCase();
        if (m.includes("webp")) return ".webp";
        if (m.includes("png")) return ".png";
        if (m.includes("heic")) return ".heic";
        if (m.includes("heif")) return ".heif";
        if (m.includes("gif")) return ".gif";
        return ".jpg";
    }

    // ----------------------------------------------------------------------
    // Compresión segura de miniaturas (iOS Safari / HEIC / 48 MP)
    // ----------------------------------------------------------------------
    function canvasToBlobPromise(canvas, mime, quality) {
        return new Promise((resolve, reject) => {
            try {
                canvas.toBlob(
                    blob => {
                        if (blob && blob.size > 0) resolve(blob);
                        else reject(new Error("canvas.toBlob returned empty blob"));
                    },
                    mime,
                    quality
                );
            } catch (err) {
                reject(err);
            }
        });
    }

    function loadImageFromFile(file) {
        return new Promise((resolve, reject) => {
            const objUrl = URL.createObjectURL(file);
            const img = new Image();
            img.onload = () => {
                resolve({ source: img, width: img.naturalWidth || img.width, height: img.naturalHeight || img.height, cleanup: () => URL.revokeObjectURL(objUrl) });
            };
            img.onerror = () => {
                URL.revokeObjectURL(objUrl);
                reject(new Error("Failed to decode image via HTMLImageElement"));
            };
            img.src = objUrl;
        });
    }

    async function compressWithCanvas(file, maxDim, quality, preferredMime) {
        let loaded = null;
        try {
            if (typeof global.createImageBitmap === "function") {
                try {
                    const bmp = await global.createImageBitmap(file, { imageOrientation: "from-image" });
                    loaded = {
                        source: bmp,
                        width: bmp.width,
                        height: bmp.height,
                        cleanup: () => { if (bmp && typeof bmp.close === "function") bmp.close(); }
                    };
                } catch (e) {
                    // Fallback a HTMLImageElement (ej. Safari antiguo / opciones no soportadas)
                }
            }
            if (!loaded) {
                loaded = await loadImageFromFile(file);
            }

            const origW = loaded.width;
            const origH = loaded.height;
            if (!origW || !origH) throw new Error("Invalid image dimensions");

            const scale = Math.min(1, maxDim / Math.max(origW, origH));
            const targetW = Math.max(1, Math.round(origW * scale));
            const targetH = Math.max(1, Math.round(origH * scale));

            const canvas = document.createElement("canvas");
            canvas.width = targetW;
            canvas.height = targetH;
            const ctx = canvas.getContext("2d");
            if (!ctx) throw new Error("2D canvas context unavailable");

            // Fondo blanco si se convierte a JPEG para evitar negro en transparencias
            if (preferredMime === "image/jpeg") {
                ctx.fillStyle = "#ffffff";
                ctx.fillRect(0, 0, targetW, targetH);
            }
            ctx.drawImage(loaded.source, 0, 0, targetW, targetH);

            let blob = await canvasToBlobPromise(canvas, preferredMime, quality);
            if (blob.type === "image/png" && blob.size > 450 * 1024 && preferredMime !== "image/jpeg") {
                blob = await canvasToBlobPromise(canvas, "image/jpeg", quality);
            }
            // Liberar buffer del canvas cuanto antes en iOS
            canvas.width = 0;
            canvas.height = 0;
            return blob;
        } finally {
            if (loaded && typeof loaded.cleanup === "function") loaded.cleanup();
        }
    }

    async function normalizeThumbBlob(blob, originalFile, preferredMime) {
        let finalBlob = blob;
        const reportedType = ((finalBlob && finalBlob.type) || "").toLowerCase();

        // Si el navegador hizo fallback silencioso a PNG muy pesado, re-codificamos a JPEG
        if (reportedType === "image/png" && finalBlob.size > 450 * 1024) {
            try {
                finalBlob = await compressWithCanvas(finalBlob, 1080, 0.82, "image/jpeg");
            } catch (e) {
                // Conservar blob si no se pudo re-codificar
            }
        }

        const actualType = ((finalBlob && finalBlob.type) || preferredMime || "image/jpeg").toLowerCase();
        const finalMime = actualType === "image/webp" ? "image/webp" : (actualType === "image/png" ? "image/png" : "image/jpeg");
        const finalExt = mimeToExt(finalMime);
        const safeBase = stripExtension(originalFile && originalFile.name);
        return new File([finalBlob], safeBase + finalExt, { type: finalMime });
    }

    async function compressThumbnail(file) {
        const useWebP = !isIOS() && supportsCanvasWebP();
        const targetMime = useWebP ? "image/webp" : "image/jpeg";
        const baseOptions = {
            maxSizeMB: 0.3,
            maxWidthOrHeight: 1080,
            initialQuality: 0.82,
            fileType: targetMime
        };

        let compressedBlob = null;

        if (typeof global.imageCompression === "function") {
            const tryWorkerFirst = !isIOS();
            if (tryWorkerFirst) {
                try {
                    compressedBlob = await global.imageCompression(file, Object.assign({}, baseOptions, { useWebWorker: true }));
                } catch (workerErr) {
                    console.warn("Chicosgram: compresión con Web Worker falló, reintentando en hilo principal.", workerErr);
                }
            }
            if (!compressedBlob) {
                try {
                    compressedBlob = await global.imageCompression(file, Object.assign({}, baseOptions, { useWebWorker: false }));
                } catch (mainErr) {
                    console.warn("Chicosgram: imageCompression falló, usando fallback canvas nativo.", mainErr);
                }
            }
        }

        if (!compressedBlob) {
            compressedBlob = await compressWithCanvas(file, 1080, 0.82, targetMime);
        }

        return normalizeThumbBlob(compressedBlob, file, targetMime);
    }

    // ----------------------------------------------------------------------
    // Subida secuencial resiliente con reintentos
    // ----------------------------------------------------------------------
    async function postFormWithTimeout(url, formData, timeoutMs) {
        const hasAbort = typeof global.AbortController === "function";
        const controller = hasAbort ? new global.AbortController() : null;
        const timer = hasAbort ? setTimeout(() => controller.abort(), timeoutMs) : null;
        try {
            return await fetch(url, {
                method: "POST",
                body: formData,
                signal: controller ? controller.signal : undefined
            });
        } finally {
            if (timer) clearTimeout(timer);
        }
    }

    async function uploadSinglePhoto(file, guestName, opts) {
        const options = opts || {};
        const onStage = typeof options.onStage === "function" ? options.onStage : function () {};

        onStage("compressing", 1);
        const thumbFile = await compressThumbnail(file);

        let lastError = null;
        for (let attempt = 1; attempt <= UPLOAD_MAX_ATTEMPTS; attempt++) {
            try {
                onStage(attempt === 1 ? "uploading" : "retrying", attempt);

                const formData = new FormData();
                formData.append("guestName", guestName);
                formData.append("original", file);
                formData.append("thumb", thumbFile);

                const response = await postFormWithTimeout(`${WORKER_URL}/api/upload`, formData, UPLOAD_TIMEOUT_MS);

                if (response.ok) {
                    let payload = null;
                    try {
                        const text = await response.text();
                        if (text) {
                            try { payload = JSON.parse(text); } catch (e) { payload = { raw: text }; }
                        }
                    } catch (e) {
                        payload = null;
                    }

                    // Si el worker devuelve clave/prefijo lo registramos en "Mis fotos"
                    const uploadedKey = payload && (payload.thumb || payload.key || payload.id || payload.original);
                    if (uploadedKey) {
                        const parsed = parseKeyToId(String(uploadedKey));
                        addMyUploadId(parsed || String(uploadedKey));
                    }
                    setSavedPaparazziName(guestName);
                    return { ok: true, payload };
                }

                // Errores 4xx (excepto 429) no se reintentan
                const errText = await response.text().catch(() => "");
                const err = new Error(`HTTP ${response.status}${errText ? ": " + errText.slice(0, 120) : ""}`);
                err.status = response.status;
                if (response.status >= 400 && response.status < 500 && response.status !== 429) {
                    throw err;
                }
                lastError = err;
            } catch (err) {
                lastError = err;
                if (err && err.status >= 400 && err.status < 500 && err.status !== 429) {
                    throw err;
                }
            }

            if (attempt < UPLOAD_MAX_ATTEMPTS) {
                const delay = UPLOAD_RETRY_DELAYS[attempt - 1] || 2500;
                await wait(delay);
            }
        }

        throw lastError || new Error("Upload failed after retries");
    }

    async function uploadBatch(items, guestName, callbacks) {
        const cb = callbacks || {};
        const list = Array.isArray(items) ? items : [];
        let uploadedCount = 0;
        const failedItems = [];
        const uploadedItems = [];

        setSavedPaparazziName(guestName);

        for (let i = 0; i < list.length; i++) {
            const entry = list[i];
            const file = entry && entry.file ? entry.file : entry;
            if (typeof cb.onItemStart === "function") cb.onItemStart(entry, i, list.length);

            try {
                const result = await uploadSinglePhoto(file, guestName, {
                    onStage: (stage, attempt) => {
                        if (typeof cb.onItemStage === "function") cb.onItemStage(entry, i, list.length, stage, attempt);
                    }
                });
                uploadedCount++;
                uploadedItems.push(entry);
                if (typeof cb.onItemDone === "function") cb.onItemDone(entry, i, list.length, result);
            } catch (err) {
                console.error("Chicosgram upload error:", file && file.name, err);
                failedItems.push(entry);
                if (typeof cb.onItemError === "function") cb.onItemError(entry, i, list.length, err);
            }
        }

        return { uploadedCount, uploadedItems, failedItems };
    }

    // ----------------------------------------------------------------------
    // Carga y parseo de galería desde Cloudflare R2
    // ----------------------------------------------------------------------
    function parseKeyToId(key) {
        const match = String(key || "").match(/^(\d+)-(.*?)-(thumb|original)\.\w+$/);
        if (match) return `${match[1]}-${match[2]}`;
        if (String(key || "").includes("-thumb.")) return String(key).split("-thumb.")[0];
        if (String(key || "").includes("-original.")) return String(key).split("-original.")[0];
        return null;
    }

    function parseGalleryKeys(allKeys) {
        if (!Array.isArray(allKeys)) return [];
        const mapByPrefix = {};

        allKeys.forEach(rawKey => {
            if (typeof rawKey !== "string" || !rawKey.trim()) return;
            const key = rawKey.trim();
            const match = key.match(/^(\d+)-(.*?)-(thumb|original)\.\w+$/);
            if (match) {
                const ts = parseInt(match[1], 10) || 0;
                const rawName = match[2] || "anonimo";
                const kind = match[3];
                const prefix = `${match[1]}-${rawName}`;
                if (!mapByPrefix[prefix]) {
                    mapByPrefix[prefix] = { id: prefix, timestamp: ts, rawName, thumb: null, original: null };
                }
                mapByPrefix[prefix][kind] = key;
            } else if (key.includes("-thumb.")) {
                const prefix = key.split("-thumb.")[0];
                const parts = prefix.split("-");
                const ts = parseInt(parts[0], 10) || 0;
                const rawName = parts.slice(1).join("-") || "anonimo";
                if (!mapByPrefix[prefix]) {
                    mapByPrefix[prefix] = { id: prefix, timestamp: ts, rawName, thumb: key, original: key };
                } else {
                    mapByPrefix[prefix].thumb = key;
                }
            } else if (key.includes("-original.")) {
                const prefix = key.split("-original.")[0];
                const parts = prefix.split("-");
                const ts = parseInt(parts[0], 10) || 0;
                const rawName = parts.slice(1).join("-") || "anonimo";
                if (!mapByPrefix[prefix]) {
                    mapByPrefix[prefix] = { id: prefix, timestamp: ts, rawName, thumb: null, original: key };
                } else if (!mapByPrefix[prefix].original) {
                    mapByPrefix[prefix].original = key;
                }
            }
        });

        const items = Object.values(mapByPrefix)
            .filter(item => item.thumb || item.original)
            .map(item => {
                const thumbKey = item.thumb || item.original;
                const originalKey = item.original || item.thumb;
                const author = formatAuthorName(item.rawName);
                const isAnon = !author || normalizeText(author) === "anonimo" || normalizeText(author) === "anonymous";
                return {
                    id: item.id,
                    fbKey: sanitizeFirebaseKey(item.id),
                    timestamp: item.timestamp,
                    rawName: item.rawName,
                    author: isAnon ? "" : author,
                    authorNorm: isAnon ? "" : normalizeText(author),
                    thumbKey,
                    originalKey,
                    thumbUrl: `${WORKER_URL}/api/fotos/${encodeURIComponent(thumbKey)}`,
                    originalUrl: `${WORKER_URL}/api/fotos/${encodeURIComponent(originalKey)}`
                };
            });

        items.sort((a, b) => b.timestamp - a.timestamp);
        return items;
    }

    async function fetchGalleryPhotos() {
        const response = await fetch(`${WORKER_URL}/api/fotos`, { cache: "no-store" });
        if (!response.ok) {
            throw new Error(`HTTP ${response.status} fetching gallery`);
        }
        const allKeys = await response.json();
        return parseGalleryKeys(allKeys);
    }

    function formatRelativeTime(timestamp, lang) {
        const ts = Number(timestamp) || 0;
        if (ts <= 0) return "";
        const isEn = lang === "en";
        const now = Date.now();
        const diffSec = Math.floor((now - ts) / 1000);

        if (diffSec < 60) return isEn ? "Just now" : "Ahora mismo";
        const diffMin = Math.floor(diffSec / 60);
        if (diffMin < 60) return isEn ? `${diffMin}m ago` : `Hace ${diffMin} min`;
        const diffHr = Math.floor(diffMin / 60);
        if (diffHr < 24) return isEn ? `${diffHr}h ago` : `Hace ${diffHr} h`;
        const diffDay = Math.floor(diffHr / 24);
        if (diffDay < 7) return isEn ? `${diffDay}d ago` : `Hace ${diffDay} d`;

        try {
            const d = new Date(ts);
            const locale = isEn ? "en-US" : "es-MX";
            return d.toLocaleDateString(locale, { day: "numeric", month: "short" }) +
                " · " +
                d.toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" });
        } catch (e) {
            return "";
        }
    }

    // ----------------------------------------------------------------------
    // Guardar al Carrete / Compartir (Web Share API + fallback desktop)
    // ----------------------------------------------------------------------
    async function saveOrSharePhoto(photo, lang) {
        const url = (typeof photo === "string") ? photo : (photo && (photo.originalUrl || photo.thumbUrl));
        const fallbackUrl = (typeof photo === "object" && photo && photo.thumbUrl) ? photo.thumbUrl : url;
        if (!url) throw new Error("No photo URL");

        const baseName = (typeof photo === "object" && photo && photo.id)
            ? `chicosgram-${photo.id}`
            : `chicosgram-${Date.now()}`;

        let blob = null;
        try {
            const res = await fetch(url);
            if (!res.ok) throw new Error("HTTP " + res.status);
            blob = await res.blob();
        } catch (err) {
            if (fallbackUrl && fallbackUrl !== url) {
                try {
                    const res2 = await fetch(fallbackUrl);
                    if (res2.ok) blob = await res2.blob();
                } catch (e2) {
                    // caerá al window.open
                }
            }
        }

        if (!blob) {
            global.open(url, "_blank", "noopener");
            return { method: "open" };
        }

        const ext = mimeToExt(blob.type);
        const filename = baseName.replace(/\.[a-z0-9]+$/i, "") + ext;
        const mime = blob.type || "image/jpeg";

        if (navigator && typeof navigator.share === "function" && typeof File === "function") {
            try {
                const shareFile = new File([blob], filename, { type: mime });
                const canShareFiles = typeof navigator.canShare === "function"
                    ? navigator.canShare({ files: [shareFile] })
                    : false;
                if (canShareFiles) {
                    await navigator.share({
                        files: [shareFile],
                        title: lang === "en" ? "Chicosgram — Mariana & Memo" : "Chicosgram — Mariana & Memo"
                    });
                    return { method: "share" };
                }
            } catch (shareErr) {
                if (shareErr && shareErr.name === "AbortError") {
                    return { method: "cancelled" };
                }
                console.warn("Chicosgram: navigator.share falló, usando descarga directa.", shareErr);
            }
        }

        const blobUrl = URL.createObjectURL(blob);
        const tempLink = document.createElement("a");
        tempLink.href = blobUrl;
        tempLink.download = filename;
        tempLink.rel = "noopener";
        document.body.appendChild(tempLink);
        tempLink.click();
        document.body.removeChild(tempLink);
        setTimeout(() => URL.revokeObjectURL(blobUrl), 3000);
        return { method: "download" };
    }

    // ----------------------------------------------------------------------
    // Controlador de Likes en Firebase RTDB (/chicosgram/likes)
    // ----------------------------------------------------------------------
    function isPermissionDeniedError(err) {
        if (!err) return false;
        const code = (err.code || "").toString().toUpperCase();
        const msg = (err.message || String(err)).toUpperCase();
        return code === "PERMISSION_DENIED" || msg.includes("PERMISSION_DENIED");
    }

    function createLikesController(onUpdate) {
        const deviceId = getDeviceId();
        let likesMap = {}; // { fbKey: { deviceId: true, ... } }
        let enabled = false;
        let permissionDenied = false;
        let ready = false;
        let likesRef = null;
        let destroyed = false;

        function notify() {
            if (!destroyed && typeof onUpdate === "function") {
                try { onUpdate(); } catch (e) { console.error(e); }
            }
        }

        try {
            if (global.firebase && typeof global.firebase.database === "function") {
                if (!global.firebase.apps || !global.firebase.apps.length) {
                    global.firebase.initializeApp(FIREBASE_CONFIG);
                }
                const db = global.firebase.database();
                likesRef = db.ref("chicosgram/likes");
                enabled = true;

                likesRef.on(
                    "value",
                    snapshot => {
                        if (destroyed) return;
                        likesMap = snapshot.val() || {};
                        ready = true;
                        enabled = true;
                        permissionDenied = false;
                        notify();
                    },
                    err => {
                        if (destroyed) return;
                        if (isPermissionDeniedError(err)) {
                            permissionDenied = true;
                            enabled = false;
                            ready = true;
                            console.warn("Chicosgram likes desactivados: falta regla de lectura/escritura en /chicosgram/likes.");
                            notify();
                        } else {
                            console.warn("Chicosgram likes error:", err);
                        }
                    }
                );
            }
        } catch (err) {
            console.warn("Chicosgram: Firebase likes no disponible.", err);
            enabled = false;
            ready = true;
        }

        function getKey(photo) {
            if (!photo) return "";
            return typeof photo === "string" ? sanitizeFirebaseKey(photo) : (photo.fbKey || sanitizeFirebaseKey(photo.id));
        }

        function getCount(photo) {
            const key = getKey(photo);
            const bucket = key && likesMap[key];
            if (!bucket || typeof bucket !== "object") return 0;
            return Object.keys(bucket).filter(k => Boolean(bucket[k])).length;
        }

        function isLiked(photo) {
            const key = getKey(photo);
            const bucket = key && likesMap[key];
            return Boolean(bucket && typeof bucket === "object" && bucket[deviceId]);
        }

        async function toggleLike(photo, forceState) {
            if (!enabled || !likesRef) return { ok: false, reason: "disabled" };
            const key = getKey(photo);
            if (!key) return { ok: false, reason: "invalid" };

            const currentlyLiked = isLiked(photo);
            const nextLiked = (typeof forceState === "boolean") ? forceState : !currentlyLiked;
            if (nextLiked === currentlyLiked) return { ok: true, liked: currentlyLiked, count: getCount(photo) };

            // Actualización optimista local
            if (!likesMap[key] || typeof likesMap[key] !== "object") likesMap[key] = {};
            if (nextLiked) likesMap[key][deviceId] = true;
            else delete likesMap[key][deviceId];
            notify();

            try {
                await likesRef.child(key).child(deviceId).set(nextLiked ? true : null);
                return { ok: true, liked: nextLiked, count: getCount(photo) };
            } catch (err) {
                // Revertir si falló
                if (!likesMap[key] || typeof likesMap[key] !== "object") likesMap[key] = {};
                if (currentlyLiked) likesMap[key][deviceId] = true;
                else delete likesMap[key][deviceId];

                if (isPermissionDeniedError(err)) {
                    permissionDenied = true;
                    enabled = false;
                }
                notify();
                return { ok: false, reason: isPermissionDeniedError(err) ? "permission" : "network" };
            }
        }

        function destroy() {
            destroyed = true;
            if (likesRef) {
                try { likesRef.off("value"); } catch (e) {}
            }
        }

        return {
            deviceId,
            getCount,
            isLiked,
            toggleLike,
            isEnabled: () => enabled,
            isReady: () => ready,
            isPermissionDenied: () => permissionDenied,
            destroy
        };
    }

    // ----------------------------------------------------------------------
    // Fancybox v5 (anti-parpadeo iOS + Like + Guardar/Compartir + Gestos)
    // ----------------------------------------------------------------------
    const SVG_HEART_OUTLINE = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>`;
    const SVG_HEART_FILLED = `<svg width="22" height="22" viewBox="0 0 24 24" fill="#ff5a76" stroke="#ff5a76" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>`;
    const SVG_HEART_BURST = `<svg viewBox="0 0 24 24" fill="#ff4d6d" stroke="#ffffff" stroke-width="1.2" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>`;
    const SVG_SHARE_SAVE = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7"></path><polyline points="16 6 12 2 8 6"></polyline><line x1="12" y1="2" x2="12" y2="15"></line></svg>`;
    const SVG_DOWNLOAD = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>`;

    function ensureLightboxHeartStyles() {
        if (!document || !document.head || document.getElementById("cg-lightbox-heart-styles")) return;
        const style = document.createElement("style");
        style.id = "cg-lightbox-heart-styles";
        style.textContent = `
            .fancybox__container .fancybox__slide,
            .fancybox__container .fancybox__content,
            .fancybox__container .fancybox__content img {
                touch-action: manipulation !important;
                -webkit-user-select: none;
                user-select: none;
                -webkit-touch-callout: none;
            }
            .fancybox__container .fancybox__toolbar,
            .fancybox__container .fancybox__footer,
            .fancybox__container .fancybox__caption,
            .fancybox__container .fancybox__thumbs,
            .fancybox__container .fancybox__nav {
                transition: opacity 0.22s ease !important;
            }
            .fancybox__container.is-idle:not(.cg-fb-clean-ui) .fancybox__toolbar,
            .fancybox__container.is-idle:not(.cg-fb-clean-ui) .fancybox__footer,
            .fancybox__container.is-idle:not(.cg-fb-clean-ui) .fancybox__caption,
            .fancybox__container.is-idle:not(.cg-fb-clean-ui) .fancybox__thumbs,
            .fancybox__container.is-idle:not(.cg-fb-clean-ui) .fancybox__nav {
                opacity: 1 !important;
                pointer-events: auto !important;
                visibility: visible !important;
            }
            .fancybox__container.cg-fb-clean-ui .fancybox__toolbar,
            .fancybox__container.cg-fb-clean-ui .fancybox__footer,
            .fancybox__container.cg-fb-clean-ui .fancybox__caption,
            .fancybox__container.cg-fb-clean-ui .fancybox__thumbs,
            .fancybox__container.cg-fb-clean-ui .fancybox__nav {
                opacity: 0 !important;
                pointer-events: none !important;
            }
            .cg-fb-heart-burst {
                position: absolute;
                top: 50%;
                left: 50%;
                width: 104px;
                height: 104px;
                transform: translate(-50%, -50%) scale(0.3);
                opacity: 0;
                pointer-events: none;
                z-index: 25;
                filter: drop-shadow(0 8px 22px rgba(0, 0, 0, 0.36));
            }
            .cg-fb-heart-burst svg {
                width: 100%;
                height: 100%;
                display: block;
            }
            .cg-fb-heart-burst.pop {
                animation: cgFbHeartPop 0.78s cubic-bezier(0.22, 1, 0.36, 1) forwards;
            }
            @keyframes cgFbHeartPop {
                0% { opacity: 0; transform: translate(-50%, -50%) scale(0.3) rotate(-6deg); }
                20% { opacity: 1; transform: translate(-50%, -50%) scale(1.18) rotate(3deg); }
                40% { opacity: 1; transform: translate(-50%, -50%) scale(0.94) rotate(-1deg); }
                65% { opacity: 0.98; transform: translate(-50%, -50%) scale(1.04) rotate(0deg); }
                100% { opacity: 0; transform: translate(-50%, -50%) scale(1.26) rotate(0deg); }
            }
            @media (prefers-reduced-motion: reduce) {
                .cg-fb-heart-burst.pop { animation-duration: 0.25s; }
            }
        `;
        document.head.appendChild(style);
    }

    function triggerLightboxHeartBurst(fb) {
        if (!fb || !fb.container) return;
        const slide = typeof fb.getSlide === "function" ? fb.getSlide() : null;
        const slideEl = (slide && slide.el) || fb.container.querySelector(".fancybox__slide.is-selected");
        const host = (slideEl && slideEl.querySelector(".fancybox__content")) || slideEl || fb.container;
        if (!host) return;
        if (!host.style.position) host.style.position = "relative";

        let burst = host.querySelector(".cg-fb-heart-burst");
        if (!burst) {
            burst = document.createElement("div");
            burst.className = "cg-fb-heart-burst";
            burst.innerHTML = SVG_HEART_BURST;
            host.appendChild(burst);
        }
        burst.classList.remove("pop");
        void burst.offsetWidth;
        burst.classList.add("pop");
    }

    function bindLightboxDoubleTapLike(fb, photos, likesController, canLike) {
        if (!fb || !fb.container) return;
        const container = fb.container;
        if (container.dataset && container.dataset.cgDoubleTapBound === "1") return;
        if (container.dataset) container.dataset.cgDoubleTapBound = "1";

        const isIgnoredTarget = (target) => {
            if (!target || typeof target.closest !== "function") return false;
            return Boolean(target.closest(".fancybox__toolbar, .fancybox__nav, .fancybox__thumbs, .fancybox__footer, .f-button, .fancybox__caption, button, a"));
        };

        let startX = 0;
        let startY = 0;
        let lastTapTime = 0;
        let lastTapX = 0;
        let lastTapY = 0;
        let lastTapIdx = -1;
        let lastTouchEndAt = 0;
        let singleTapTimer = null;

        const clearSingleTapTimer = () => {
            if (singleTapTimer !== null) {
                clearTimeout(singleTapTimer);
                singleTapTimer = null;
            }
        };
        fb._cgClearSingleTapTimer = clearSingleTapTimer;

        const getCurrentSlideIndex = () => {
            const slide = typeof fb.getSlide === "function" ? fb.getSlide() : null;
            return slide ? slide.index : 0;
        };

        const toggleHud = (expectedIdx) => {
            if (container.isConnected === false) return;
            if (getCurrentSlideIndex() !== expectedIdx) return;
            container.classList.toggle("cg-fb-clean-ui");
        };

        const handleDoubleLike = async () => {
            if (!canLike || !likesController) return;
            const slide = typeof fb.getSlide === "function" ? fb.getSlide() : null;
            const idx = slide ? slide.index : 0;
            const photo = photos[idx];
            if (!photo) return;
            triggerLightboxHeartBurst(fb);
            await likesController.toggleLike(photo, true);
            syncFancyboxLikeButton(fb, photos, likesController);
        };

        container.addEventListener("touchstart", (e) => {
            if (isIgnoredTarget(e.target) || !e.changedTouches || !e.changedTouches[0]) return;
            startX = e.changedTouches[0].clientX;
            startY = e.changedTouches[0].clientY;
        }, { passive: true });

        container.addEventListener("touchend", (e) => {
            if (isIgnoredTarget(e.target) || !e.changedTouches || !e.changedTouches[0]) return;
            if (e.touches && e.touches.length > 0) return;
            const t = e.changedTouches[0];
            const moveDist = Math.hypot(t.clientX - startX, t.clientY - startY);
            if (moveDist > 18) {
                clearSingleTapTimer();
                lastTapTime = 0;
                return;
            }
            const curIdx = getCurrentSlideIndex();
            const now = Date.now();
            lastTouchEndAt = now;
            const gapDist = Math.hypot(t.clientX - lastTapX, t.clientY - lastTapY);

            if (curIdx === lastTapIdx && now - lastTapTime > 30 && now - lastTapTime < 320 && gapDist < 65) {
                clearSingleTapTimer();
                if (e.cancelable) e.preventDefault();
                lastTapTime = 0;
                handleDoubleLike();
            } else {
                lastTapTime = now;
                lastTapX = t.clientX;
                lastTapY = t.clientY;
                lastTapIdx = curIdx;
                clearSingleTapTimer();
                singleTapTimer = setTimeout(() => {
                    singleTapTimer = null;
                    toggleHud(curIdx);
                }, 300);
            }
        }, { passive: false });

        container.addEventListener("click", (e) => {
            if (isIgnoredTarget(e.target)) return;
            if (Date.now() - lastTouchEndAt < 500) return;
            if (e.detail >= 2) {
                clearSingleTapTimer();
                return;
            }
            const curIdx = getCurrentSlideIndex();
            clearSingleTapTimer();
            singleTapTimer = setTimeout(() => {
                singleTapTimer = null;
                toggleHud(curIdx);
            }, 280);
        });

        container.addEventListener("dblclick", (e) => {
            if (isIgnoredTarget(e.target)) return;
            clearSingleTapTimer();
            if (e.cancelable) e.preventDefault();
            if (Date.now() - lastTouchEndAt < 500) return;
            handleDoubleLike();
        });
    }

    function bindLightboxMobileGestures() {
        if (_mobileGesturesBound) return;
        _mobileGesturesBound = true;

        global.addEventListener("popstate", () => {
            if (typeof global.Fancybox !== "undefined") {
                const fb = global.Fancybox.getInstance();
                if (fb) fb.close();
            }
        });

        let touchStartX = 0;
        let touchStartY = 0;
        let touchEndX = 0;
        let touchEndY = 0;

        document.addEventListener("touchstart", e => {
            if (typeof global.Fancybox !== "undefined" && global.Fancybox.getInstance() && e.changedTouches && e.changedTouches[0]) {
                touchStartX = e.changedTouches[0].screenX;
                touchStartY = e.changedTouches[0].screenY;
            }
        }, { passive: true });

        document.addEventListener("touchend", e => {
            if (typeof global.Fancybox !== "undefined" && global.Fancybox.getInstance() && e.changedTouches && e.changedTouches[0]) {
                touchEndX = e.changedTouches[0].screenX;
                touchEndY = e.changedTouches[0].screenY;
                const dx = touchEndX - touchStartX;
                const dy = touchEndY - touchStartY;
                if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) {
                    const fb = global.Fancybox.getInstance();
                    if (!fb) return;
                    if (dx < 0) fb.next();
                    else fb.prev();
                }
            }
        }, { passive: true });
    }

    function syncFancyboxLikeButton(fb, photos, likesController) {
        if (!fb || !likesController || !likesController.isEnabled()) return;
        const container = fb.container;
        if (!container) return;
        const btn = container.querySelector(".cg-fb-like-btn");
        if (!btn) return;
        const slide = fb.getSlide();
        const idx = slide ? slide.index : 0;
        const photo = photos[idx];
        if (!photo) return;
        const liked = likesController.isLiked(photo);
        const count = likesController.getCount(photo);
        btn.innerHTML = `${liked ? SVG_HEART_FILLED : SVG_HEART_OUTLINE}${count > 0 ? `<span class="cg-fb-like-count">${count}</span>` : ""}`;
        btn.setAttribute("aria-pressed", liked ? "true" : "false");
    }

    function buildLightboxCaption(photo, lang) {
        if (!photo || !photo.author) return "";
        return lang === "en" ? `📸 Captured by: ${photo.author}` : `📸 Subida por: ${photo.author}`;
    }

    function openLightboxForPhotos(photos, startIndex, opts) {
        if (typeof global.Fancybox === "undefined") return;
        if (!Array.isArray(photos) || !photos.length) return;

        ensureLightboxHeartStyles();
        bindLightboxMobileGestures();

        const options = opts || {};
        const lang = options.lang === "en" ? "en" : "es";
        const likesController = options.likesController || null;
        const onToast = typeof options.onToast === "function" ? options.onToast : null;
        const canLike = Boolean(likesController && likesController.isEnabled());
        const canShareMobile = isIOS() || /Android/i.test(navigator.userAgent || "");

        const slides = photos.map(p => ({
            src: p.thumbUrl,
            type: "image",
            caption: buildLightboxCaption(p, lang),
            thumb: p.thumbUrl
        }));

        const rightTools = [];
        if (canLike) rightTools.push("cgLikeAction");
        rightTools.push("cgSaveAction");
        rightTools.push("slideshow");
        rightTools.push("close");

        const toolbarItems = {
            cgSaveAction: {
                tpl: `<button class="f-button cg-fb-save-btn" title="${lang === "en" ? "Save / Share" : "Guardar / Compartir"}" aria-label="${lang === "en" ? "Save or share photo" : "Guardar o compartir foto"}">${canShareMobile ? SVG_SHARE_SAVE : SVG_DOWNLOAD}</button>`,
                click: async () => {
                    const fb = global.Fancybox.getInstance();
                    if (!fb) return;
                    const slide = fb.getSlide();
                    const photo = photos[slide ? slide.index : 0];
                    if (!photo) return;
                    const btn = fb.container ? fb.container.querySelector(".cg-fb-save-btn") : null;
                    if (btn) btn.style.opacity = "0.5";
                    try {
                        const result = await saveOrSharePhoto(photo, lang);
                        if (onToast && result && result.method === "download") {
                            onToast(lang === "en" ? "Photo downloaded ✓" : "Foto descargada ✓");
                        }
                    } catch (e) {
                        if (onToast) {
                            onToast(lang === "en" ? "Could not save photo" : "No se pudo guardar la foto");
                        }
                    } finally {
                        if (btn) btn.style.opacity = "1";
                    }
                }
            }
        };

        if (canLike) {
            toolbarItems.cgLikeAction = {
                tpl: `<button class="f-button cg-fb-like-btn" style="display:inline-flex;align-items:center;gap:4px;min-width:44px;padding:0 8px;width:auto;" title="${lang === "en" ? "Like" : "Me gusta"}" aria-label="${lang === "en" ? "Like photo" : "Me gusta esta foto"}">${SVG_HEART_OUTLINE}</button>`,
                click: async () => {
                    const fb = global.Fancybox.getInstance();
                    if (!fb) return;
                    const slide = fb.getSlide();
                    const photo = photos[slide ? slide.index : 0];
                    if (!photo) return;
                    await likesController.toggleLike(photo);
                    syncFancyboxLikeButton(fb, photos, likesController);
                }
            };
        }

        const fbInstance = global.Fancybox.show(slides, {
            startIndex: Math.max(0, Math.min(startIndex || 0, slides.length - 1)),
            idle: false,
            backdropClick: false,
            click: false,
            contentClick: false,
            contentDblClick: false,
            Toolbar: {
                display: {
                    left: ["infobar"],
                    middle: [],
                    right: rightTools
                },
                items: toolbarItems
            },
            Carousel: { preload: 2, Panzoom: { touch: false, click: false } },
            Images: {
                zoom: false,
                Panzoom: {
                    maxScale: 1,
                    click: false,
                    dblClick: false,
                    touch: false
                }
            },
            showClass: "f-fadeIn",
            hideClass: "f-fadeOut",
            Hash: false,
            on: {
                ready: fb => {
                    if (fb && fb.container) fb.container.classList.remove("is-idle");
                    bindLightboxDoubleTapLike(fb, photos, likesController, canLike);
                },
                reveal: fb => {
                    if (fb && fb.container) fb.container.classList.remove("is-idle");
                    bindLightboxDoubleTapLike(fb, photos, likesController, canLike);
                    syncFancyboxLikeButton(fb, photos, likesController);
                },
                setIdle: fb => {
                    if (fb && fb.container) fb.container.classList.remove("is-idle");
                },
                "Carousel.change": fb => {
                    if (fb && typeof fb._cgClearSingleTapTimer === "function") fb._cgClearSingleTapTimer();
                    syncFancyboxLikeButton(fb, photos, likesController);
                },
                close: fb => {
                    if (fb && typeof fb._cgClearSingleTapTimer === "function") fb._cgClearSingleTapTimer();
                },
                destroy: fb => {
                    if (fb && typeof fb._cgClearSingleTapTimer === "function") fb._cgClearSingleTapTimer();
                }
            }
        });

        return fbInstance;
    }

    global.ChicosgramCore = {
        WORKER_URL,
        MAX_BATCH,
        LS_KEYS,
        FIREBASE_CONFIG,
        getDeviceId,
        getSavedPaparazziName,
        setSavedPaparazziName,
        getMyUploadIds,
        addMyUploadId,
        escapeHtml,
        normalizeText,
        sanitizeFirebaseKey,
        formatAuthorName,
        isIOS,
        supportsCanvasWebP,
        compressThumbnail,
        uploadSinglePhoto,
        uploadBatch,
        parseGalleryKeys,
        fetchGalleryPhotos,
        formatRelativeTime,
        saveOrSharePhoto,
        createLikesController,
        bindLightboxMobileGestures,
        openLightboxForPhotos,
        syncFancyboxLikeButton
    };
})(window);
