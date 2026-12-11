# AGENTS.md

## What this is

A client-side browser UI for a shoe store ("CambiaZO") tracking transfers, size exchanges, and
store credit in Bolivianos (Bs.). There is no package manager, build step, test suite, or backend.
Files:

- `index.html` — markup only; loads the rest.
- `styles.css` — custom CSS (glassmorphism, bubbles, buttons).
- `app.js` — all application logic and rendering (classic script, not a module).
- `tailwind.config.js` — sets the `brand` (red) palette and fonts on the Tailwind CDN.
- `favicon.svg`, `404.html` — app icon and branded not-found page.
- `scripts/build-public.js` — copies the deployable files into the generated `public/` folder.
- `firebase.json`, `.firebaserc` — Firebase Hosting config and project `zapos-ecd4e`.
- `FIRESTORE.md` — optional guide for uploading the Firestore export with the Admin SDK.

## Run / verify

- Open `index.html` directly in a browser. No dev server needed.
- Requires internet on load: Tailwind, Google Fonts, FontAwesome, jsPDF, and jsPDF-AutoTable
  are all loaded from CDNs. `tailwind.config.js` must load immediately after the Tailwind CDN
  script, before `styles.css`.
- To verify changes, reload and exercise both tabs; there is nothing else to run.

## Deploy (Firebase Hosting)

- Source files stay at the repo root. `npm run build` runs `scripts/build-public.js`, which wipes and
  regenerates `public/` with `index.html`, `app.js`, `styles.css`, `tailwind.config.js`,
  `favicon.svg` and `404.html`. `public/` is gitignored; never edit it directly.
- `npm run deploy` (build + `firebase deploy --only hosting`) targets project `zapos-ecd4e`;
  `npm run deploy:preview` publishes a temporary preview channel. `npm run serve` starts the
  Hosting emulator.
- `firebase.json` has no SPA rewrite on purpose: this is a single static page, so missing assets
  must return 404 instead of `index.html`. Keep cache headers short because filenames are not
  content-hashed.
- GitHub workflows build `public/` before the Firebase action. Do not remove the build step.
- Changing the deployment origin changes the `localStorage` origin; export a backup before the
  first deploy and import it on the published site.

## Persistence (easy to break)

- Data lives in `localStorage` under `calzagestion_traspasos_v1` and `calzagestion_creditos_v1`
  (see `STORAGE_KEYS`). Stored JSON is parsed as-is; there are no formal migrations.
- `normalizarTraspaso()` backfills new optional fields (`tallaNueva`, `llegado`, `tiendaAlias`)
  for old records. Add normalization there when introducing optional fields; bump the `_v1` key
  only for breaking shape changes, since a bump discards existing users' data.
- On first load, `cargarDatos()` seeds demo records into those keys if they are absent. To reset
  to demo data, delete both keys and reload.
- State mutation pattern: mutate the `traspasos` / `creditos` arrays, then call
  `guardarTraspasos()` / `guardarCreditos()` (which also refresh the dashboard), then call
  `renderTraspasos()` / `renderCreditos()`. Saving alone does not re-render the lists.

## Backup / import

- `exportarRespaldo()` downloads `cambiazo-respaldo-<fecha>_<hora>.json` containing
  `{ app, schemaVersion, exportedAt, sucursales, traspasos, creditos }`. Keep this shape stable;
  it is meant for a later Firestore upload (one collection per array).
- `exportarParaFirestore()` downloads a separate file shaped as
  `{ app, exportedAt, collections: { sucursales, traspasos, creditos } }`, where each record is a
  `{ id, ...campos }` document ready to write into a Firestore collection with `setDoc`.
- `procesarArchivoRespaldo()` → `normalizarRespaldo()` accepts that wrapper, a `{ data: {...} }`
  wrapper, or a plain traspasos array. Records without a string `id` are discarded.
- `abrirModalImportacion()` offers "Combinar" (merge by `id`, imported wins) or "Reemplazar
  todo". Both persist with `guardarTraspasos()` / `guardarCreditos()` and re-render.
- Last export timestamp lives under `cambiazo_ultimo_respaldo_v1`; `actualizarInfoRespaldo()`
  updates the backup card and is called from both save functions.

## Printing (hoja o ticket)

- `abrirModalImpresion()` offers three ranges: `hoy`, `pendientes` (only records dated before today
  that still lack `llegado`, `conDocumento` or `subidoSistema`), and `ambos` (the default union).
  `movimientosParaImprimir()` applies the filter and sorts "Urgente" first.
- `imprimirMovimientos(papel)` accepts `hoja`, `ticket80` or `ticket58`; it renders into
  `#area-impresion` and injects `#estilo-pagina-impresion` with `@page { size: A4 }`,
  `80mm auto` (3 mm margin) or `58mm auto` (2.5 mm margin). `styles.css` hides every other direct
  child of `<body>` under `@media print`, so keep `#area-impresion` as a direct body child.
- `htmlImpresion()` keeps the detailed four-line body for A4. For tickets it prints only
  `código · talla` plus the selected store checkboxes, in `SUCURSALES` order. The `print-ticket-80`
  class keeps code and stores in one row; `print-ticket-58` stacks them so they fit. Thermal styling
  uses pure black, 700–900 weights, a bordered `.store-box` instead of faint `[ ]` text, and
  `print-color-adjust: exact`; do not lighten these colors. Legacy records with no
  `tiendasPosibles` fall back to their source `tienda`. There is no "all stores" legend. Keep
  `escapeHtml()` on all user text in both branches. Do not call `window.print()` without a
  non-empty filtered list.

## Domain literals — do not rename casually

Status values are exact Spanish strings compared in filters, dashboard, badges, and PDF export:

- `estado`: `Dejó a cuenta` | `Pagado` | `Devolvió`
- `horario`: `Urgente` | `Mañana` | `Tarde`
- `tipo`: `Traspaso` | `Cambio` (the `Cambio` value is displayed as "Cambio de talla")
- Size fields: `talla` is the requested/current size; `tallaNueva` holds the replacement size and
  is only populated when `tipo === 'Cambio'`. Render both as `talla → tallaNueva`.
- `llegado` is a separate boolean from `conDocumento`: "Llegó / No llegó" for the shoe itself. It
  defaults to `false` for new records (`normalizarTraspaso()` backfills it) and is toggled only
  from the movement cards via `toggleTraspasoLlegado()`.
- Sucursales are a fixed catalog in `SUCURSALES`: code `24401` → alias `01`, `24402` → `02`,
  `24403` → `03`, `24405` → `05`, `24406` → `06`, `24901` → `BG`. Records store the full code in
  `tienda` and the short label in `tiendaAlias`; `resolverSucursal()` accepts either one and
  `etiquetaTienda()` renders the alias. Do not replace the catalog with a raw text field.
- `tiendasPosibles` is an array of candidate store codes chosen at creation time (multi-select);
  at least one is required. It is independent from `tienda` (the confirmed source), which is the
  only store editable later from the dashboard card. `normalizarTraspaso()` backfills it to `[]`.

Changing any literal requires updating every comparison (`actualizarDashboard`, `render*`,
`getTraspasosFiltrados`, PDF exports). Business rules embedded in code: a `Dejó a cuenta` whose
payment reaches `precioTotal` becomes `Pagado`; `Devolvió` zeroes payment and skips liquidation;
only `Pagado` records count toward the "Sin Liquidar" metric via the `liquidado` flag.

## UI conventions

- Rendering is full-list replacement via `container.innerHTML = list.map(...)` using template
  strings and inline `onclick`/`onchange` handlers calling global functions. Keep `app.js` a
  classic script; converting it to `type="module"` breaks all inline handlers.
- Keep existing element IDs (traspaso form fields are prefixed `t-`, crédito fields `c-`).
  `handleTipoChange()` swaps the size label and shows/hides `#wrap-talla-nueva`; keep those IDs.
- The store is picked from the `SUCURSALES` catalog via `#t-tienda` (a `<select>` of aliases plus
  an "Otro" option revealed by `handleTiendaChange()` into `#t-tienda-otro`). Keep both IDs.
  It stays editable after creation via `abrirModalEditarTienda()` / `guardarTienda()`, which use
  `#select-edit-tienda` + `#input-edit-tienda` and `handleEditTiendaChange()`. Do not reintroduce a
  `<datalist>` restriction or drop the "Otro" escape hatch.
- `#tiendas-posibles` holds the candidate-store checkboxes, generated from `SUCURSALES` by
  `renderSelectorTiendasPosibles()` on load and cleared by `resetSelectorTiendasPosibles()` after a
  successful submit. `tiendasPosiblesSeleccionadas()` is the only reader at submit time.
- Movement cards are one per row (`#lista-traspasos` is `space-y-2`, not a grid). Use
  `.movimiento-card` for the thin horizontal layout and `.tick-chip` / `.fecha-chip` for the
  compact "Llegó", document, system and date controls defined in `styles.css`.
- `app.js` loads at the end of `<body>` and attaches `submit` listeners immediately, so it relies
  on the DOM already existing. Do not move it to `<head>` without guarding with `DOMContentLoaded`.
- Use the built-in `showToast()` and `openConfirmModal()` helpers; do not introduce native
  `alert`/`confirm`. Use `escapeHtml()` when inserting user text into `innerHTML` or attributes.
- Dates: `getTodayISO()` for storage, `formatFechaLegible()` for display, and custom ISO-week
  helpers (`getCurrentISOWeek`, `getWeekRangeFromISOWeek`) for reporting. Locale is `es-BO`.
