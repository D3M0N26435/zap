#!/usr/bin/env node
/**
 * Genera public/ con los archivos que Firebase Hosting debe publicar.
 * La app se sigue editando en la raíz (index.html, app.js, styles.css).
 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const outDir = path.join(root, 'public');
const archivos = [
    'index.html',
    'app.js',
    'styles.css',
    'tailwind.config.js',
    'favicon.svg',
    '404.html'
];

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

for (const archivo of archivos) {
    const origen = path.join(root, archivo);
    if (!fs.existsSync(origen)) {
        throw new Error(`Falta el archivo requerido: ${archivo}`);
    }
    fs.copyFileSync(origen, path.join(outDir, archivo));
}

const html = fs.readFileSync(path.join(outDir, 'index.html'), 'utf8');
for (const asset of ['app.js', 'styles.css', 'tailwind.config.js']) {
    if (!html.includes(asset)) {
        throw new Error(`index.html no referencia ${asset}`);
    }
}

console.log(`public/ listo (${archivos.length} archivos): ${archivos.join(', ')}`);
