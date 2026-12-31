# 💍 Contexto Maestro del Proyecto: Boda Mariana & Memo ("Boda de los Chicos")

Este documento contiene la arquitectura completa, estado actual, historial de decisiones técnicas, errores superados y soluciones implementadas para el proyecto de la boda. Sirve como referencia integral para continuar el desarrollo en cualquier sesión de trabajo.

---

## 1. Infraestructura y Enlaces Principales

- **URL de Producción:** [https://bodadeloschicos.com/](https://bodadeloschicos.com/) (Dominio oficial personalizado) / `https://bodadeloschicos.pages.dev/` (Cloudflare Pages).
- **Repositorio de GitHub:** `https://github.com/memogrinan/bodadeloschicos.git` (Rama: `main`).
  *Cada `git push origin main` despliega automáticamente la nueva versión en Cloudflare Pages en segundos.*
- **Backend Google Apps Script (Trix / Google Sheets):**
  `https://script.google.com/macros/s/AKfycbwzF6-fMJJeXgOj3djFSm_vo1ZEteYRIj0PFXXhq_4q7eLcoCVmuTNRcKto2GSR-G8XSQ/exec`
  *Maneja la lista oficial de invitados, integrantes de familias, pases, confirmación civil/sábado, alergias y estadísticas del Arcade.*
- **Google Sheet Oficial ("Trix"):**
  Spreadsheet ID: `1AiNEGxAMVmaD59qRtYDkTkYoQiv9GvtDvnCKRfQ1DcE` (pestañas: `Hoja 1`, `Analíticos`, `Invitados`, `Pagos`, `Pagos Chica`, `Hotel Regente`, `Maquillaje y Peinado`). *Acceso directo disponible vía plugin `gsheets`.*
- **Base de Datos Firebase Realtime Database:**
  `https://boda-los-chicos-default-rtdb.firebaseio.com/`
  *Maneja puntajes de los minijuegos, ChiCoins, tiempos de juego y el Leaderboard en tiempo real.*
- **Versión de Cache-Buster Actual:** `js/index.js?v=41.0`, `js/chicosgram-core.js?v=3.0`, `js/hostess.js?v=1.0`, `js/juegos.js?v=65.0`, `js/admin.js?v=39.0`, `sw.js` (`boda-cache-v2`), favicons e imágenes clave en `v=29.0`, miniaturas de tienda en `v=25.0`.

---

## 2. Mapa de Archivos del Proyecto

| Archivo | Rol y Responsabilidad |
| :--- | :--- |
| `index.html` & `js/index.js` | Invitación principal: portada, contador regresivo al 13-Feb-2027 2:40 PM, historia, lugares, itinerario condicional, hospedaje, regalos (enlace directo a Uniko), RSVP conectado a Sheets, acceso a minijuegos y galería de fotos. |
| `juegos.html` & `js/juegos.js` | Plataforma de 4 minijuegos web (Chicosaurio, Atrapa el Amor, Atrapa a Maddie, Camino a Puebla), sistema de ChiCoins y Leaderboard sincronizado con Firebase. |
| `regalos.html` & `js/regalos.js` | Tienda interactiva histórica de regalos de luna de miel (se mantiene como página de respaldo; el botón principal de regalos en `index.html` lleva a la mesa oficial de Uniko). |
| `admin.html` & `js/admin.js` | Panel administrativo protegido por contraseña para monitoreo de jugadores, ajuste manual de monedas, canjes de premios físicos y gestión de base de datos. |
| `pase.html` | Pase digital independiente con código QR (`qrcodejs`), nombre de la invitación e integrantes (bilingüe ES/EN, sin mostrar número de mesa ni datos sensibles). |
| `hostess-viernes.html`, `hostess-sabado.html` & `js/hostess.js` | Herramienta de check-in en tiempo real para hostess (PIN `trapiche`), dos enlaces separados por día, escáner QR (`html5-qrcode`), buscador instantáneo, vista principal limpia y pestaña aparte de Estatus/Notas. |
| `chicosgram.html` & `js/chicosgram-core.js` | Página independiente pública y móvil de Chicosgram (`/chicosgram`, acceso por QR sin enlace de vuelta a la invitación) + motor compartido usado también por el bloque embebido en `index.html` y `en/index.html`. |
| `worker/` & `TODO_STRIPE.md` | Código y especificación técnica archivada del Cloudflare Worker para Stripe. |

---

## 3. Arquitectura del RSVP y Parámetros Personalizados

### A. Detección de Invitación
- Los invitados entran con enlaces del tipo `/?p=chicos` (o `?id=chicos`, o `?invitado=chicos`).
- El valor del parámetro se guarda persistentemente en `localStorage.getItem("bodachicos_party_id")`. Si no se provee ningún parámetro en la URL ni en memoria, el sistema utiliza `"chicos"` como valor por defecto para pruebas.
- Al cargar `index.html`, se realiza una petición GET a `APPS_SCRIPT_URL?id={partyId}`.

### B. Mapeo de Google Sheets & Columna O ("ID Arcade")
- El Apps Script devuelve un objeto JSON estructurado:
  ```json
  {
    "status": "success",
    "id": "chicos",
    "nombre": "Chicos",
    "integrantes": "Guillermo Griñán, Mariana Cordero",
    "integrantesData": [
      { "id": "001", "name": "Guillermo Griñán", "invitaCivil": "SI" },
      { "id": "002", "name": "Mariana Cordero", "invitaCivil": "SI" }
    ],
    "invitaCivil": "SI",
    "pasesSabado": 2,
    "estadoSabado": "...",
    "estadoCivil": "...",
    "alergias": "...",
    "celebracion": "..."
  }
  ```
- **Invitaciones Mixtas (Boda Civil por Integrante):** Cada objeto en `integrantesData` incluye `invitaCivil` (`"SI"`/`"NO"`) leído de su propia fila en la Columna D. Si solo una persona de la invitación tiene `"SI"`, el formulario y el resumen del viernes muestran únicamente a esa persona con el subtítulo en singular discreto (*"¡Estás invitado(a) a nuestra ceremonia íntima!"*), y la otra persona solo confirma para el sábado. Si el Apps Script aún no devuelve `invitaCivil` por integrante, el frontend hace fallback automático al valor general.
- **La Columna O del Google Sheet ("ID Arcade"):**
  - Los novios asignan IDs fijos en texto con formato `001`, `002`, `003`... directamente en la Columna O.
  - Se eliminó cualquier dependencia del índice de fila (`rowIndex`) para que reordenar o insertar filas en el Sheet nunca altere el ID de ningún invitado.
  - El frontend normaliza automáticamente cualquier ID asegurando el prefijo **`GID_`** (`001` -> `GID_001`), evitando que ningún motor numérico o base de datos se coma los ceros a la izquierda.
- **Itinerario Condicional:** El bloque `#itineraryFridayBlock` (Boda Civil del viernes 12) se muestra si al menos un integrante de la invitación tiene `invitaCivil === "SI"`.

---

## 4. Arquitectura del Arcade y Base de Datos (Firebase)

### A. Llave Primaria Inmutable (`Guest ID`)
- En Firebase Realtime Database, todos los registros dentro de `/players/` se guardan utilizando el **`Guest ID`** como llave primaria estricta (ej. `/players/GID_001`, `/players/GID_002`).
- **Por qué esta decisión es crítica:**
  - El ID es la única fuente de verdad inmutable.
  - La clave del registro en Firebase ignora el nombre real o apodo de la persona para su identidad estructural.
  - Si el invitado cambia de apodo o los novios ajustan el nombre en el Google Sheet, **solo se actualizan las propiedades del registro existente**, NUNCA se crea una nueva línea o registro.

### B. Autocompletado Inteligente en Modal (`selectMemberChoice`)
- Cuando un invitado abre el modal de Gamertag y toca el botón con su nombre:
  1. El input se limpia brevemente para evitar confusiones.
  2. Consulta a Firebase bajo `/players/{playerGuestId}` directamente por su ID inmutable. Si ya tiene un `gamerTag`, lo rellena y parpadea en verde (`bg-green-50`).

### C. Cazafantasmas y Deduplicación
- En `saveGamerTag()` y `syncPlayerToFirebase()`, el sistema busca y elimina cualquier nodo obsoleto que tuviera el Gamertag como clave (`/players/{cleanGamertag}`), purgando registros duplicados automáticamente en cuanto el jugador sincroniza con su `Guest ID`.
- Se añadió en `admin.html` el botón **"👻 Purgar Duplicados sin GID"** que detecta y elimina nodos huérfanos sin tocar los récords oficiales `GID_xxx`.
- En `renderLeaderboardTable()`, el código agrupa por `guestId` inmutable (`GID_001`, `GID_002`), garantizando matemáticamente que jamás aparezcan dos filas para la misma persona en el ranking.

---

## 5. Solución Universal Anti-Layout Shift (Scroll Jumps en la Invitación)

### A. El Problema Original
Al ingresar con enlace personalizado, Google Sheets tarda 1.5 - 2 segundos en responder. Durante ese tiempo, el usuario podía hacer clic en el menú (ej. "Juegos") o desplazarse. Cuando Google Sheets finalmente respondía:
1. Se mostraba el Itinerario del Viernes (+350px de altura arriba).
2. La tarjeta de RSVP cambiaba de spinner (~80px) a resumen (~450px).
3. Esta inyección de casi 800px empujaba todo el contenido inferior hacia abajo. El navegador quedaba varado en las coordenadas viejas, dejando al usuario mirando la tarjeta de RSVP en lugar de Juegos.

### B. Lo que NO funcionó (Soluciones descartadas para NO repetir):
1. **Animar scroll post-fetch (`scrollIntoView({ behavior: 'smooth' })` con `setTimeout`):** Provocaba un rebote visual muy tosco donde la pantalla se desplazaba primero a RSVP y luego bajaba a Juegos, pareciendo un bug.
2. **`scroll-margin-top: 75px` global:** Añadía una separación fija que no gustó estéticamente.
3. **Condicionales por nombre de sección (`if (hash === '#juegos' || hash === '#fotos')`):** Enfoque frágil y difícil de mantener que ignoraba las secciones intermedias y rompía los scrolls suaves al inicio de la página.

### C. La Solución Universal Implementada (`v=15.0`):
1. **Altura Estable en RSVP:**
   Se aplicó a la tarjeta de confirmación en `index.html`:
   ```css
   min-height: 380px; display: flex; flex-direction: column; justify-content: center;
   ```
   El spinner de carga ahora vive dentro de una tarjeta con altura reservada, eliminando el crecimiento brusco de RSVP.
2. **Compensación Matemática por Elemento Activo (Condicionada a `isPastItinerary`):**
   Inmediatamente antes y después de que Google Sheets altere el DOM:
   ```javascript
   const itinerarioEl = document.getElementById("itinerario");
   // Solo compensar si el usuario ya alcanzó o superó la sección de Itinerario.
   // Si todavía no llega (Inicio, Historia, Lugar), el DOM inferior no afecta su pantalla y no se altera el scroll:
   const isPastItinerary = itinerarioEl ? (itinerarioEl.getBoundingClientRect().top <= 100) : false;

   const hashTarget = (window.location.hash && window.location.hash !== "#inicio") 
       ? document.querySelector(window.location.hash) 
       : null;
   const anchorEl = isPastItinerary
       ? (hashTarget || (window.scrollY > 150 ? document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 3) : null))
       : null;
   const prevTop = anchorEl ? anchorEl.getBoundingClientRect().top : 0;

   // ... Se modifica el DOM con la respuesta de Google Sheets ...

   if (anchorEl) {
       const newTop = anchorEl.getBoundingClientRect().top;
       const delta = newTop - prevTop;
       if (delta !== 0) {
           window.scrollBy(0, delta);
       }
   }
   ```
   - **Sincrónico:** Se ejecuta en el mismo ciclo de renderizado del navegador.
   - **Estabilidad Absoluta en Inicio/Historia/Lugar:** Si el usuario está antes de Itinerario (`isPastItinerary === false`), `anchorEl` es `null` y el scroll no se altera en lo más mínimo.
   - **Invisible:** Si estás en secciones inferiores (Itinerario, Hospedaje, RSVP, Juegos, Fotos), se compensa la diferencia exacta sin animaciones ni brincos.

---

## 6. Historial de Decisiones en la Galería de Fotos (Fancybox / Chicosgram)

- **Parpadeo y Flickering al Abrir Fotos en Celular:**
  - Ocurría cuando Fancybox intentaba recalcular dimensiones durante la apertura usando zoom animado o arrastre táctil de Panzoom.
  - **Solución definitiva aplicada:**
    - `Images: { zoom: false }` para evitar cálculos dinámicos de escala.
    - `showClass: "f-fadeIn"`, `hideClass: "f-fadeOut"` para transiciones suaves basadas en opacidad.
    - `Panzoom: { touch: false }` en el carrusel de Fancybox.
- **Botón Atrás del Navegador (Android/iOS):**
  - Se vinculó `window.addEventListener('popstate', ...)` para que al presionar el botón físico o gesto de "Atrás", se cierre Fancybox limpiamente sin retroceder a la página web anterior.

---

## 7. Menú Móvil y Acceso Directo PWA Cross-Platform (`v=16.0`)

- **Cierre Táctil al Dar Clic Fuera:**
  - Se implementó un overlay difuso (`#drawerOverlay`) con `backdrop-filter: blur(4px)` y fondo semi-transparente oscuro.
  - Al hacer clic o tocar fuera de `#mobileDrawer` y `#menuToggle`, se cierra automáticamente el menú y el icono vuelve a alternar a hamburguesa.
- **Botón "Instalar App de los Chicos" Anclado al Fondo:**
  - Vive dentro de un contenedor `.drawer-bottom` con `margin-top: auto` y respeta `env(safe-area-inset-bottom)` de iPhones.
- **Estrategia Adaptativa Cross-Platform:**
  - **Android / Chromium:** Utiliza el evento `beforeinstallprompt` para abrir el diálogo nativo de instalación con 1 clic.
  - **iOS (iPhone/iPad Safari):** Abre el modal interactivo `#iosInstallModal` con guía visual paso a paso (Compartir -> Añadir a inicio).
  - **Modo Standalone:** Detecta si la web ya corre como app instalada y actualiza el botón a *"App Instalada ✓"*.

---

## 8. Acabado Editorial y Mejoras Estéticas Profesionales (`v=18.0`)

- **Sistema de Sombras Multicapa (Layered Soft Shadows):**
  - Implementación de variables CSS (`--shadow-subtle`, `--shadow-card`, `--shadow-elevated`, `--shadow-btn`, `--shadow-btn-hover`) con tintes olivo translúcidos que reemplazan las sombras oscuras duras.
  - Aplicadas en tarjetas de ceremonia y recepción (`.glass-card`), carrusel principal (`.carousel-container`), tarjeta de confirmación (`#confirmacion`) e hitos del timeline (`.hz-icon-wrapper`).
- **Microinteracciones y Feedback Táctil Háptico:**
  - Botones (`.btn`, `.btn-rsvp`, `.btn-hotel`, `.btn-cal`, `.carousel-btn`, acordeones del FAQ) con respuesta inmediata al tacto: `:active { transform: scale(0.96-0.97); }` con curvas cúbicas suaves y supresión del resaltado gris del navegador.
- **Celebración con Confetti post-RSVP (`canvas-confetti`):**
  - Al completar la confirmación con al menos un "Sí asistirá", se dispara automáticamente una ráfaga con la paleta de la boda (dorado `#d4af37`, olivo `#52582f`, crema `#f3e8c8`, champagne).
- **Adaptación a Áreas Seguras de iPhone:**
  - `viewport-fit=cover` en la meta etiqueta viewport y `padding-bottom: calc(... + env(safe-area-inset-bottom))` en el footer para evitar interferencias con la barra de inicio de iOS.
- **Protección de Rendimiento y Memoria en Chicosgram:**
  - Límite de hasta **10 fotos por turno** tanto al seleccionar archivos como al procesar la subida, garantizando alta velocidad de compresión sin riesgo de saturar la memoria RAM en celulares de invitados.
  - Indicador visual explícito `(Hasta 10 por turno)` junto a la etiqueta de selección.

---

## 9. Actualización del Carrusel "Nuestra Historia en Fotos" (`v=22.0`)

- **Incorporación y Optimización de Fotografías:**
  - Se convirtieron `foto_bimbo.jpeg` y `foto_casa_puebla.jpeg` a formato WebP optimizado en `ImagenesWeb/Optimizadas/` (`foto_bimbo.webp` con 88.1 KB tras ajuste de recorte y `foto_casa_puebla.webp` con 223.8 KB) preservando orientación EXIF y resolución nítida.
- **Orden Oficial de las 5 Fotografías en `index.html`:**
  1. `ImagenesWeb/Optimizadas/foto_bimbo.webp?v=22.0` (Nuestros inicios / Oficina Bimbo 2018)
  2. `ImagenesWeb/Optimizadas/historia_omitlan.webp` (Viaje a Omitlán 2021)
  3. `ImagenesWeb/Optimizadas/foto_casa_puebla.webp` (Casa en Puebla 2023)
  4. `ImagenesWeb/Optimizadas/historia_maddie_solita.webp` (Llegada de Maddie)
  5. `ImagenesWeb/Optimizadas/historia_propuesta.webp` (Propuesta de matrimonio 2025)

---

## 10. Reordenamiento de Menús y Botones Editoriales de Navegación (`v=23.0`)

- **Sincronización del Menú Web (Escritorio):**
  - Se reordenó `.nav-links` para respetar estrictamente la secuencia vertical de la página:
    `Inicio` → `Historia` → `Lugar` → `Itinerario` → `Hospedaje` → `Regalos` → `RSVP` → `Juegos` → `Fotos`.
  - Ahora coincide al 100% con la navegación del drawer móvil `.mobile-drawer`.
- **Botones Píldora de Navegación (Google Maps & Waze):**
  - Se reemplazaron los antiguos botones rectangulares azules (#4285F4 y #33CCFF) en las tarjetas de Ceremonia y Fiesta por botones con silueta de píldora redondeada (`border-radius: 9999px`) en tono verde olivo institucional (`#4a4e30`).
  - Cuentan con tipografía en mayúsculas con espaciado editorial, iconos vectoriales SVG precisos (Pin clásico de Maps y contorno de Waze con rostro y ruedas) y feedback táctil `:active` con microelevación en `:hover`.

---

## 11. Corrección de Restricciones Alimenticias y Resumen RSVP (`v=24.0`)

- **Prevención de Contaminación Cruzada y Duplicados:**
  - Se eliminó el bug donde si solo un integrante tenía restricciones, el fallback de Apps Script o el split asignaba la restricción del otro integrante a quien no tenía nada (ej. *Guillermo: Mariana: Alergica al gluten*).
  - Al cargar el formulario (`renderRSVPForm`), se verifica y limpia cualquier prefijo cruzado. Si el integrante no tiene restricción o dice "Ninguna", el campo `<textarea>` queda **estrictamente vacío** mostrando su placeholder limpio (evitando autollenar con "Ninguna").
- **Envío Pareado y Escritura Limpia en Google Sheets (Trix):**
  - Al enviar (`submitRSVPForm`), se envía siempre el par `Nombre: Restricción` para cada integrante. Si el campo está vacío, se envía vacío y Apps Script guarda la celda en blanco `""` en lugar de la palabra "Ninguna", evitando registros fantasmas.
- **Formato Editorial en Resumen de Confirmación:**
  - El resumen (`renderRSVPSummaryView`) adopta el mismo patrón de las confirmaciones de asistencia: desglosa a cada invitado en una línea con su nombre y restricción (o `Ninguna` en tipografía sutil por defecto).
  - Se actualizó el emoji a **🍽️ (Plato con cubiertos)** reemplazando a `🥗` para una estética nítida y elegante.

---

## 12. Actualización de Mesa de Regalos, Contador e Identidad Visual (`v=28.0` / `v=29.0`)

1. **Mesa de Regalos Oficial (UNIKO):**
   - Se deprecó la integración de cobro directo con Stripe en `index.html`.
   - El botón principal de la sección de regalos ahora abre directamente la mesa oficial de Uniko en pestaña nueva: `https://evento.uniko.co/bodadeloschicos/`.
   - `regalos.html` se mantiene como respaldo histórico.
2. **Contador Regresivo en Portada:**
   - Fecha objetivo configurada: **Sábado 13 de febrero de 2027 a las 2:40 PM** (`2027-02-13T14:40:00-06:00`).
   - Cuenta hacia atrás con exactitud horaria y se desactiva limpiamente una vez alcanzada la fecha.
3. **Identidad Visual de Maddie & Favicon:**
   - **Ícono de Maddie en la Línea de Tiempo (Hito 2024):** Actualizado con el trazo oficial `maddie_logo_contorno.webp` en `ImagenesWeb/Optimizadas/` (color olivo institucional `#52582F`).
   - **Favicon de todo el sitio:** Se actualizó en `index.html`, `regalos.html`, `juegos.html` y `admin.html` a `maddie_logo_contorno_fondo.webp` con refresco de caché `?v=29.0`.

---

## 13. Arquitectura Multi-Idioma & Versión en Inglés (`v=30.0`)

1. **Estructura de Directorio y Enrutamiento:**
   - La versión en inglés vive en el subdirectorio físico `/en/` (`en/index.html`), aprovechando el enrutamiento nativo de Cloudflare Pages.
   - Permite compartir enlaces directos como `https://bodadeloschicos.com/en/?p=smith` con Open Graph tags dedicados en inglés (título y descripción para WhatsApp / iMessage sin flash de traducción).
2. **Selector de Idioma Bilingüe:**
   - **Escritorio:** Píldora estética en `.nav-links` (`🇲🇽 ES | 🇺🇸 EN`) con estado activo resaltado.
   - **Móvil:** Botones interactivos con banderas (`🇲🇽 Español` / `🇺🇸 English`) dentro de `.mobile-drawer`.
3. **Persistencia de Parámetro `?p=` y Lenguaje:**
   - El script `js/index.js` detecta si el usuario está en `/en/` o `/` y persiste su preferencia en `localStorage.getItem('bodachicos_lang')`.
   - El inyector de enlaces `GLOBAL URL PARAMETER PRESERVER` propaga transparentemente el `partyId` tanto a enlaces en español como en inglés (`/en/` y `/`).
4. **Traducción Contextual Completa:**
   - Portada, contador, Nuestra Historia (anécdota de oficina 2018, Puebla 2021, Cholula 2023, Maddie 2024, compromiso 2025).
   - Locaciones ("Church Ceremony" y "Wedding Reception" manteniendo nombres propios en español: "Parroquia de San Andrés Apóstol" y "Hacienda San José Actipan").
   - Hospedaje con código internacional (+52) en todos los teléfonos y tarifas en MXN.
   - FAQ totalmente en inglés ("Frequently Asked Questions" y respuesta de estacionamiento traducida).
   - Mesa de regalos oficial apuntando directamente a Uniko (se removió "y futuro hogar" de todos los textos).
   - RSVP dinámico: títulos, alertas, opciones (*"Will attend" / "Will not attend"*), placeholders de restricciones alimenticias y resumen de confirmación en inglés con compatibilidad directa hacia Google Sheets.
   - Nombres oficiales de minijuegos en inglés: **Chicosaurus**, **Love in the Air**, **Whack-a-Maddie!** y **Road to Puebla**.
   - Arcade bilingüe completo: `en/juegos.html` con UI traducida (GamerTag, Leaderboard, modales, instrucciones retro dinámicas, Game Over bilingüe) y selector de idioma directo en la cabecera del Arcade (`juegos.html` ⟷ `en/juegos.html`).
   - Chicosgram (paparazzi upload, validaciones de lote y mensajes de estado).

---

## 14. Actualizaciones de Producción (Diciembre 2026)

1. **RSVP Mixto y Confirmaciones Parciales (`js/index.js?v=38.7`):**
   - Soporte de `invitaCivil` individual por integrante (Columna D de `Hoja 1`) con fallback automático al valor general. En invitaciones mixtas (ej. `oso`, `amilcar`), el bloque del viernes muestra **únicamente** al invitado con `SI` y cambia el subtítulo a singular discreto (*"¡Estás invitado(a) a nuestra ceremonia íntima!"*).
   - Si una invitación de 2+ personas tiene integrantes aún sin responder el sábado, la tarjeta de resumen muestra un aviso ámbar con el nombre faltante, lo marca como *Pendiente por confirmar ⏳* y cambia el botón a *"Completar confirmación pendiente ✏️"*.
   - `submitRSVPForm` filtra textos vacíos o negativos (`"No"`, `"Nada"`, `"NA"`, `"N/A"`, `"Ninguna"`, `"Sin restricciones alimentarias"`, etc.) para evitar volver a ensuciar `Hoja 1` y `Analíticos`.
   - En la Trix se limpiaron los 37 `"Nombre:"` vacíos, los 16 `"No"/"Nada"/"NA"` de Celebración Especial, los 6 `"Sin restricciones"/"Ninguna"` de Alergias, y se actualizaron las 233 fórmulas de Columna J (`Link_WhatsApp`) de `bodadeloschicos.pages.dev` a `bodadeloschicos.com`.
2. **Itinerario y Código de Vestimenta (`index.html`, `en/index.html`):**
   - Píldoras de código de vestimenta bajo cada día del itinerario: **Viernes → Cocktail** y **Sábado → Formal →** (con scroll suave a `#dresscode`).
   - La sección `#dresscode` se mantiene **exclusivamente en Formal** (no añadir *Cocktail* ahí para evitar confusiones con el sábado).
3. **Apps Script (`scripts/google-apps-script/AppsScript_Nuevo.txt`):**
   - `doGet` envía `invitaCivil` por integrante en `integrantesData` (en vivo ya verificado con `?id=oso`).
   - `doPost` arma los correos de notificación usando los valores reales guardados en la Trix (nunca incluye invitados no-civiles en viernes ni `"Nombre:"` vacíos), añade el resumen acumulado de **Viernes (Boda Civil)** y desglosa todas las categorías por **Novio / Novia** (Columna K).
   - La detección de columnas de perros ahora toma solo la **primera** coincidencia (`colPerroNombres === -1` / `colPerroFotos === -1`); la celda `U1` de la Trix fue renombrada a `Pancartas listos` (resolviendo la lectura de `Bowie` en `oso`).
   - *(Recordatorio: si aún no se republica el último commit de `AppsScript_Nuevo.txt` en el editor de Google Apps Script, debe publicarse vía **Implementar → Administrar implementaciones → Editar → Nueva versión** para conservar la misma URL `/exec`.)*
4. **Rendimiento y Estabilidad Web:**
   - `defer` aplicado a `canvas-confetti`, `browser-image-compression` y `fancybox.umd.js`.
   - Corregida la llave faltante en `#cgGalleryGrid .gallery-item, #cgGalleryGrid .gallery-item img`.
   - Logo `.nav-logo` (`M & M`) protegido con `white-space: nowrap; flex-shrink: 0;` y `.nav-links` con `gap` fluido.
   - Guard `if (!container) return;` en la función heredada `loadGithubGallery()` para evitar fetch innecesario y errores en consola.
   - `sw.js` (`boda-cache-v2`) ahora elimina cachés previas e ignora peticiones cross-origin y `/api/` (nunca cachea Google Apps Script ni Firebase).
5. **Sistema de Pausa en el Arcade (`juegos.html`, `en/juegos.html`, `js/juegos.js?v=61.0`):**
   - Botón cuadrado minimalista (`w-8 h-8`) en la barra superior solo con SVG blanco centrado (dos barras `❚❚` en juego, triángulo Play `▶` en pausa; sin texto ni emoji) y `aria-label`/`title` bilingües.
   - Overlay de pausa con SVG de dos barras blancas puras en el centro y conteo regresivo **`3 → 2 → 1`** sobre velo translúcido sin blur (`bg-black/30`) para ver obstáculos antes de reanudar.
   - Auto-pausa al cambiar de pestaña/app (`visibilitychange`), atajos `P`/`Esc`, `.blur()` en botones para evitar disparos accidentales con `Espacio`, y protección anti-trampa en *Atrapa a Maddie*.
   - Todos los timers, `AudioContext` y SFX (`bgMusic`, `sfxSpaceEngine`, `sfxCarHonk`, `sfxMaddieBark`) se congelan y reanudan en el punto exacto **después** del conteo; el easter egg del OVNI en *Chicosaurio* y el vuelo del marciano ahora avanzan 100% por frames (`maddieUfoPending`, `elapsedMs`).
6. **Calibración de Tiendita y Premios Automáticos del Ranking (`admin.html`, `js/admin.js?v=27.0`, `juegos.html`, `en/juegos.html`, `js/juegos.js?v=63.0`):**
   - Catálogo recalibrado en `DEFAULT_INVENTORY` y sincronizado en Firebase (`players/__inventory__`): **23 variantes · 288 uds · `815,800 🪙`** (N1 Exclusivo: Sudadera `5,800`, Playera `4,500`, Gorra `3,600`; N2 Premium: Cosmetiquera Grande Negra `3,000`, Taza Negro Matte `2,800`, Barber Neceser `2,800`, Chalina `2,600`, Set de Vino `2,600`; N3 Intermedio: Juego Flop `2,200`, Bolsa de Yute `2,000`, Vaso Cervecero `2,000`, Cosmetiquera Chica Blanca `2,000`; N4 Entrada: Tote Bag `1,500`, Destapador Opener `1,200`, y **40 uds en `1,000`**: Porta Vasos `1,000`, Libreta Lamba `1,000`, Destapador Snap `1,000`, Auch `1,000`).
   - **Piso automático de bienvenida (`1,000 🪙`):** `max(Arcade + Actividades, 1,000) - Canjes` aplicado en `js/admin.js` y `js/juegos.js` (con aviso *Base de Bienvenida* / *Welcome Base* en *Mis ChiCoins*). Cero doble ganancia si un invitado canjea su cortesía y juega después.
   - **Límite automático de 1 turno por actividad:** Plinko (`+600 / +800 🪙`) y Yahtzee (`+600 / +800 🪙`) estandarizados con los mismos puntos; bloquean sus botones al registrar 1 turno (`✓ Plinko usado` / `✓ Yahtzee usado`) y se rehabilitan al revertir.
   - **Alta rápida de invitados sin celular (`➕ Nuevo` en `admin.html`):** crea fichas `STAND_*` directamente desde el panel ya con piso automático de `1,000 🪙` (detectando duplicados por nombre).
   - **Límite automático de 1 pieza por producto por persona (`group`):** si un invitado ya canjeó una Sudadera o Playera (o cualquier otro producto) y el canje no fue devuelto/cancelado, el sistema bloquea automáticamente todas las tallas/variantes de ese mismo producto y muestra la insignia **`✓ Ya canjeó`**. Si se presiona `↩️ Devolver`, vuelve a habilitarse al instante.
   - Miniaturas **PNG transparentes recortadas al contorno (256×256)** en `ImagenesWeb/Optimizadas/tienda/*.png` (17 artículos con foto; Chalina conserva fallback `🧣`), filtros rápidos por nivel (`Todos / N1 / N2 / N3 / N4`) y chip de valor restante en ChiCoins en `admin.html`.
   - **Premios Automáticos del Ranking (`award_ranking_2027`):** corte el **sábado 13 de febrero de 2027 a las 12:00 PM CDMX** (comunicado en el Arcade como **11:59 AM**). Top 5 Global (`+5,000 / +4,000 / +3,000 / +2,500 / +2,000`, premio único) y Top 3 por juego excluyendo al Top 5 Global (`+1,000 / +700 / +500`), excluyendo novios (`GID_001` y `GID_002`), con regla de empates estándar **1-2-2-4**. Candado atómico idempotente en `players/__awards_lock__` para acreditación automática sin duplicados (también operable desde el panel plegable **Premios del Ranking** en `admin.html`, compatible con Sandbox).
   - En `juegos.html` y `en/juegos.html` (sin mencionar la tiendita): banner de fecha límite, nota de cierre en la Tabla de Líderes y modal celebratorio bilingüe (`#rankingAwardModal`) con confeti al abrir el Arcade después del corte. Los invitados pueden seguir jugando después del corte para sumar ChiCoins normales y el bono de 4 metas.

---

## 15. Directrices Operativas Obligatorias para Nuevas Sesiones

1. **Gestión de Git y Despliegue en Cloudflare Pages:**
   - El repositorio usa **sparse-checkout**.
   - Al agregar archivos con `git add`, especificar siempre las rutas explícitas (ej. `git add index.html en/index.html js/index.js`). **Nunca** usar `git add .` o patrones globales que incluyan `img/` (carpeta excluida del sparse-checkout).
   - Siempre hacer `git push origin main` al terminar cualquier cambio (requiere `BypassSandbox: true` por política de red). Cloudflare Pages compila y despliega en producción automáticamente.
2. **Manejo de Imágenes y Pillow en Python:**
   - Toda imagen nueva (.png, .jpg) que se suba debe ser convertida a `.webp` optimizado en `ImagenesWeb/Optimizadas/` antes de enlazarse en el HTML.
   - Pillow está instalado en el entorno de usuario de macOS:
     ```python
     import sys
     sys.path.insert(0, "/Users/ggrinan/Library/Python/3.9/lib/python/site-packages")
     from PIL import Image
     ```
   - Al ejecutar scripts con Pillow o comandos con red, ejecutar con `BypassSandbox: true`.
3. **Cache-Busting & Paridad de Idiomas:**
   - Cada vez que se modifique un archivo `.js`, `.css` o imagen compartida, incrementar el sufijo de versión en los archivos HTML correspondientes (ej. `?v=30.0`).
   - **Regla de Paridad:** Todo cambio visual, estructural o de contenido realizado en `index.html` debe replicarse en `en/index.html` para mantener ambas versiones 100% alineadas.
4. **Preservación del Código y Comentarios:**
   - Mantener la integridad de los comentarios existentes en `index.html`, `en/index.html`, `js/index.js` y `CONTEXTO_PROYECTO.md`.

---

## 16. Herramienta de Hostess, Pase Digital QR y Apps Script v3.0 (Diciembre 2026)

1. **Columnas Actualizadas en la Trix (`Hoja 1`):**
   - `Col J`: se limpió `Link_WhatsApp` y se renombró a **`Mesa`** (sin desplazar `K:P`, evitando impacto en el Arcade).
   - `Col Q` (nueva, después de `Enlace`): **`codigo_QR`** con fórmula `="https://bodadeloschicos.com/pase.html?p=" & LOWER(TRIM(A2))` (filas `2..238`).
   - `Analíticos` (`B13:B14` en `K:K`, `A20` en `A2:I`) verificado sin `#REF!`.
2. **Apps Script v3.0 (`scripts/google-apps-script/AppsScript_Nuevo.txt`):**
   - **Blindaje por encabezados dinámicos (`getColMap`):** todas las columnas (`ID_Party`, `Mesa`, `Lado_Invitado`, `GamerTag`, `ChiCoins`, `Tiempo Jugado`, `ID Arcade`, perrihijos) se resuelven por nombre de encabezado en la Fila 1 con fallback seguro a sus posiciones actuales.
   - `updateGameStats` acepta match directo tanto con `"001"` como con `"GID_001"` (manteniendo fallback por nombre).
   - `restaurarYCorregirTablero()` genera fórmulas con letras de columna dinámicas (`columnToLetter`).
   - Nuevo endpoint solo-lectura **`action=hostessList&key=trapiche`** para sincronizar el padrón completo y mesas hacia las hostess.
   - *(Recordatorio: copiar y publicar v3.0 vía **Implementar → Administrar implementaciones → Editar → Nueva versión** conservando la misma URL `/exec`.)*
3. **Pase Digital con QR (`pase.html`) y Botón Discreto `"Ver QR"` (`v39.0`):**
   - `pase.html` genera al vuelo el QR (`qrcodejs`) codificando `https://bodadeloschicos.com/?p={id}`, con estilo editorial de la boda, lista de integrantes debajo del QR, soporte bilingüe ES/EN y sin número de mesa.
   - En `index.html`, `en/index.html` y `js/index.js?v=39.0`: botón discreto `"Ver QR"` / `"View QR"` en la portada (`#heroQrBtn`) y en el resumen RSVP (`renderRSVPSummaryView`), visible solo para invitados con al menos un `"SI"` confirmado.
4. **Check-in de Hostess (`hostess-viernes.html`, `hostess-sabado.html`, `js/hostess.js`):**
   - Dos URLs separadas con temas distintos: **Viernes · Boda Civil** (`onlyCivil: true`, sin mesas) y **Sábado · Boda y Fiesta** (`showTables: true`, mesa gigante).
   - PIN **`trapiche`** + selector de estación + **Modo Pruebas (`🧪 Sandbox`)** aislado en `/checkin_sandbox/`.
   - Rutas Firebase aisladas: `/checkin/viernes/`, `/checkin/sabado/` y caché compartido `/checkin_roster/latest` (0 impacto en `/players/` e `/inventory/`).
   - Vista principal **`🔍 Check-in`** 100% limpia (apta para mostrar el celular al invitado), buscador instantáneo sin acentos por `Nombre_Invitacion`, `Nombres_Integrantes`, `ID_Party` y `Mesa`, escáner QR (`html5-qrcode`), y palomeo individual sin preselección.
   - Sección aparte **`📋 Estatus y Notas`** con avance en vivo, alertas de pendientes/declinados, alergias/celebraciones, vista por mesas (sábado) y exportación CSV.

---

## 17. Chicosgram Independiente (`/chicosgram`), Core Compartido e Imprimibles QR (Diciembre 2026)

1. **Módulo Compartido (`js/chicosgram-core.js?v=1.0`):**
   - Centraliza toda la lógica de Chicosgram para `chicosgram.html`, `index.html` y `en/index.html` (`js/index.js?v=40.0`), manteniendo el mismo pool de Cloudflare R2 (`https://bodadeloschicos-fotos.memoge55.workers.dev`, `/api/upload` y `/api/fotos`).
   - **Endurecimiento iOS Safari / HEIC / 48 MP:**
     - Detección real de soporte WebP en canvas (`canvas.toDataURL("image/webp")`); en iOS o navegadores sin WebP real comprime a `image/jpeg` (`maxWidthOrHeight: 1080`, `maxSizeMB: 0.3`, `initialQuality: 0.82`) empatando estrictamente MIME y extensión (`.jpg` vs `.webp`).
     - Compresión secuencial con fallback automático de Web Worker → hilo principal → canvas nativo (`createImageBitmap` / `HTMLImageElement` + `revokeObjectURL`).
     - Reintentos automáticos (hasta 3 intentos con backoff y timeout de 45 s por intento) ante señal débil y recuperación parcial conservando únicamente las fotos fallidas para reintentar.
     - Botón de guardar/compartir usando Web Share API (`navigator.share({ files })`) en móvil (guardar directo al Carrete en iPhone) con fallback de descarga en desktop.
   - **Fancybox v5 compartido (`js/chicosgram-core.js?v=3.0`):** conserva `Images: { zoom: false, Panzoom: { maxScale: 1, click: false, dblClick: false, touch: false } }`, `idle: false`, `backdropClick: false`, `click: false`, `contentClick: false`, `contentDblClick: false`, `showClass/hideClass` suaves, cierre con botón Atrás (`popstate`), swipe horizontal y controles de Like + Guardar/Compartir. **Doble tap tipo Instagram** (sin zoom, `touch-action: manipulation`) tanto en el Feed como dentro del Lightbox, mostrando un corazón animado (`#ff4d6d` con borde blanco) e idempotente (`toggleLike(photo, true)`). El HUD del Lightbox (contador, botones, caption, miniaturas y flechas) solo se oculta/muestra con **un solo clic/tap** en la foto (`.cg-fb-clean-ui`, con debounce para nunca ocultarse ni parpadear al dar doble tap).
2. **Página Pública Independiente (`chicosgram.html` → `/chicosgram`):**
   - 100% mobile-first (`viewport-fit=cover`, `100dvh`, `env(safe-area-inset-*)`, inputs/selects con `font-size: 16px` para evitar auto-zoom en iOS).
   - Bilingüe **ES | EN** en el header (un solo QR), toggle **Grid 3×3 ↔ Feed vertical**, filtros (**Todas**, **Populares ❤️**, **Mis fotos**, selector **Por Paparazzi** con conteo), aviso suave flotante de fotos nuevas (polling cada 45 s con pestaña visible), carga progresiva de 24 fotos por lote (`loading="lazy"`, `decoding="async"`, `IntersectionObserver` + botón respaldo) y bottom sheet nativo `<dialog>` con previews y recuperación parcial.
   - **Likes en tiempo real (Firebase RTDB):** nodo aislado `/chicosgram/likes/{photoKey}/{deviceId}: true` usando `deviceId` anónimo en `localStorage` (`bodachicos_cg_uid`, 1 like por celular con toggle ❤️/🤍 y doble tap en Feed). Si las reglas aún devuelven `PERMISSION_DENIED`, desactiva likes suavemente sin afectar la galería.
   - En `index.html` y `en/index.html`: se añadió únicamente botón discreto **de ida** hacia `/chicosgram` (sin camino de vuelta desde `/chicosgram` para no depender de `?p=`), `font-size >= 16px` en `#cgGuestName`, `.skeleton-loader-bg` y paginación progresiva (`#cgLoadMoreWrap`).
3. **Imprimibles QR locales (fuera del repo web, en `../Imprimibles_Chicosgram/`):**
   - Códigos QR vectoriales (`qr_chicosgram_olivo.svg`, `qr_chicosgram_negro.svg`) y PNG 2000×2000 px verificados con Apple Vision apuntando a `https://bodadeloschicos.com/chicosgram`.
   - Plantillas HTML + PDF listos para imprenta: tarjeta de mesa 4×6" (*Misión Paparazzi*), hoja tamaño Carta con 4 tarjetas y guías de corte, y póster tamaño Carta para baños (*¿Retoque rápido? ¡Presume ese look!*).

---

## 18. Temas Pendientes para Futuras Sesiones

1. **Publicar Apps Script v3.0 y Validar en Vivo:**
   - Una vez publicada la v3.0, validar `?id=chicos`, `?id=oso`, `?action=hostessList&key=trapiche` y un check-in de prueba en `/checkin_sandbox/`.
2. **Calibración de la Tienda y Premios (ChiCoins) — Completado (`v=34.0` / `v=64.0`):**
   - Catálogo final anti-sobrantes desplegado en `admin.js` y Firebase `players/__inventory__`: **23 variantes · 288 uds = `596,800 🪙`** (**282 uds invitados = `573,600 🪙`**, reservando 2 sudaderas, 2 playeras y 2 gorras para Mariana & Memo): N1 (`5,200 / 3,800 / 2,600`), N2 (`1,600 / 1,500 / 1,400`), N3 (`1,200 / 1,100`), N4 (`1,000` Tote Bag / `800` resto).
   - Actividades de cóctel estandarizadas en **`+700 / +900 🪙`** (1 turno c/u); Yahtzee Gigante **Opción 3** (`< 3 iguales → +700`, `≥ 3 iguales → +900`) rotulado directamente en los botones.
   - Candados activos: piso automático `1,000 🪙`, `1 pza/producto` (grupo), tope de seguridad **`MAX_REDEMPTIONS_PER_GUEST = 3`**, y botón/modal **`📖 Guía Staff`** + acordeón rápido en pantalla vacía de `admin.html`.
   - **Activación ligada a la Trix (`v=29.0`–`v=31.0`):** se eliminó el alta libre `STAND_*`. **`➕ Nuevo`** y el buscador principal consultan la lista oficial (`?action=hostessList&key=trapiche` + `checkin_roster/latest` + caché local) ligando al **`GID_xxx`** inmutable con **`gamerTag: ""`** (`Sin GamerTag`, `.transaction()` sin sobrescribir). En `v=31.0`: nombres completos sin recorte en móvil, confirmación previa con nombre completo/invitación/pase, botón **`↩️ Desactivar`** sin clave maestra solo para invitados de stand con 0 uso, y **`✨ Cortesía / Extra`** por defecto en la barra de abono libre para excepciones autorizadas (ej. abuelos).
   - **Protección con clave maestra (`v=30.0`), diálogos personalizados (`v=32.0`) y 3 pestañas + tallas visibles (`v=33.0`):** el staff entra con `souvenir`, pero **`🔒 Reiniciar a Ceros`**, **`🔒 Borrar Invitado`**, **`Herramientas de Administrador 🔒`** y premios del ranking exigen `Chicos0212`. Todos los `alert/confirm/prompt` nativos usan `<dialog id="standDialog">`. Panel del invitado organizado en 3 pestañas persistentes (**`🎯 Puntos` · `🛍️ Canje` · `📜 Historial`**) con barra de cortesía en 2 filas en móvil y tarjetas de producto/inventario sin recorte destacando **`Talla S/M/L/XL`** y **`Unitalla`**.
   - **Trazabilidad contable (`v=34.0` / `v=64.0`), limpieza segura (`v=35.0`), recálculo de Ranking (`v=36.0`), `✕` de búsqueda (`v=37.0`), pestañas conectadas (`v=38.0`) y contador Plinko/Yahtzee + limpieza editorial (`v=39.0`):** `↩️ Revertir` y `↩️ Devolver` conservan el movimiento original tachado (`Revertido` / `Devuelto`) y agregan su contramovimiento (`-700` / `+costo`), liberando turnos, grupo y cupo `activeRedemptionsCount`. El botón **`Limpiar Canjes/Actividades (Intacto Arcade y Ranking)`** borra únicamente Plinko/Yahtzee/Extras/canjes y restaura el inventario a 288 uds **sin tocar `award_ranking_2027` ni `__awards_lock__`**. Dentro de `Premios del Ranking`, el botón **`🔒 Borrar y Recalcular Ranking`** (solo novios, clave maestra) borra los bonos `award_ranking_2027` anteriores y al momento recalcula y acredita a los ganadores vigentes según el ranking actual. La barra superior ahora muestra en vivo **`Plinko` / `Yahtzee` / `Canjes`** (solo turnos activos no revertidos), se añadió botón móvil **`↑ Cambiar`** y se redujeron emojis decorativos unificando la paleta de riesgo en herramientas de admin. *(Pendiente menor: agregar nombre de color por talla en Playeras cuando lo confirme el proveedor y foto de Chalina si se desea).*
   - **Blindaje estricto de homónimos por `GID_xxx` (`js/juegos.js?v=65.0`):** `fetchPlayerRecordByGuest`, `applyPlayerScores`, `checkGamertag`, `selectMemberChoice` y `saveGamerTag` nunca fusionan ni consideran iguales dos `GID_xxx` distintos aunque compartan `realName`, ni permiten repetir GamerTag entre ellos. Si un `GID_xxx` pierde su nodo en Firebase y su GamerTag local pertenece a otro `GID_xxx`, limpia su sesión/puntajes y abre el modal para crear uno nuevo en ceros. Se eliminó el nodo duplicado `/players/GID_020` (`boyer`), conservando intacto `/players/GID_016` (`tata_y_abril`, `"Tata"`, `5,475 🪙`).
3. **Galería Final:**
   - Carga y compresión de las fotografías oficiales en alta resolución hacia la carpeta `ImagenesWeb/Optimizadas/`.
4. **Consulta a Google Sheets en Vivo:**
   - Se mantiene la consulta directa y en vivo a Google Sheets (sin caché local forzado) para garantizar que cualquier cambio manual en la lista de invitados o en sus pases se refleje siempre con la información más actualizada.


