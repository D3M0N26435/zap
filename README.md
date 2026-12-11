# CambiaZO

App web para controlar traspasos, cambios de talla y créditos de calzado entre sucursales.

## Uso local

Abrir `index.html` directamente en el navegador. No requiere build ni servidor.

La app usa CDNs para Tailwind, Google Fonts, FontAwesome, jsPDF y jsPDF-AutoTable, así que
necesita conexión a internet.

## Deploy en Firebase Hosting

Proyecto: `zapos-ecd4e`  
Sitio: https://zapos-ecd4e.web.app

```bash
npm install        # solo la primera vez
npm run build      # genera public/ desde los archivos de la raíz
npm run deploy     # build + deploy a producción
```

Preview (no afecta producción):

```bash
npm run deploy:preview
```

Emulador local de Hosting:

```bash
npm run serve
```

`public/` es una carpeta generada y está en `.gitignore`. No editar archivos ahí: los cambios se
hacen en `index.html`, `app.js`, `styles.css`, `tailwind.config.js`, `favicon.svg` o `404.html`, y
luego se vuelve a ejecutar `npm run build`.

## Datos

Los datos viven en `localStorage` del navegador. Al cambiar de `file://` al dominio de Firebase,
el navegador los considera otro origen: **exporta un respaldo desde la app local e impórtalo en la
versión publicada** para no perder los registros.

## Firestore

Ver `FIRESTORE.md` para el formato de exportación y el script de subida con Admin SDK.
