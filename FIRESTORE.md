# Subir CambiaZO a Firestore

El botón **Exportar para Firestore** genera `cambiazo-firestore-<fecha>.json`:

```json
{
  "app": "CambiaZO",
  "exportedAt": "...",
  "collections": {
    "sucursales": [{ "id": "01", "codigo": "24401", "alias": "01" }],
    "traspasos": [{ "id": "TR-...", "...": "campos del registro" }],
    "creditos": [{ "id": "CR-...", "...": "campos del registro" }]
  }
}
```

Cada elemento ya trae su `id`: úsalo como ID de documento, así se mantienen las relaciones y
re-subir el archivo sobrescribe (no duplica).

## Opción recomendada: Admin SDK (Node)

Requiere un proyecto de Firebase y una cuenta de servicio con permiso de escritura.

```bash
npm install firebase-admin
node firestore-upload.js cambiazo-firestore-2026-11-23.json ./serviceAccount.json
```

`firestore-upload.js`:

```js
const admin = require('firebase-admin');
const fs = require('fs');

const [archivo, cuenta] = process.argv.slice(2);
if (!archivo || !cuenta) {
  console.error('Uso: node firestore-upload.js <respaldo.json> <serviceAccount.json>');
  process.exit(1);
}

const datos = JSON.parse(fs.readFileSync(archivo, 'utf8'));
admin.initializeApp({ credential: admin.credential.cert(require(cuenta)) });
const db = admin.firestore();

(async () => {
  const escrituras = [];
  for (const [nombreColeccion, documentos] of Object.entries(datos.collections)) {
    for (const { id, ...campos } of documentos) {
      escrituras.push({ ref: db.collection(nombreColeccion).doc(id), campos });
    }
  }

  // Firestore permite máximo 500 operaciones por lote.
  for (let i = 0; i < escrituras.length; i += 450) {
    const lote = db.batch();
    for (const { ref, campos } of escrituras.slice(i, i + 450)) lote.set(ref, campos);
    await lote.commit();
  }

  console.log(`Subidos ${escrituras.length} documentos en ${Object.keys(datos.collections).length} colecciones.`);
})().catch(err => { console.error(err); process.exit(1); });
```

Reglas mínimas de seguridad mientras migras (ajusta a tu caso):

```text
match /databases/{database}/documents {
  match /{collection}/{doc} {
    allow read, write: if request.auth != null;
  }
}
```

## Notas

- El respaldo normal (`Guardar y exportar`) también incluye `sucursales`; el importador lo ignora
  sin problema.
- Si cambias un alias, edita `SUCURSALES` en `app.js` y vuelve a exportar; los IDs de documento
  de `sucursales` son los alias.
- Fechas se guardan como cadenas ISO `YYYY-MM-DD` (`fechaRegistro`, `fechaSistema`).
