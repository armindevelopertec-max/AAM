/**
 * Crea los symlinks de node_modules/.bin a partir del package-lock.
 *
 * Workaround para `npm ci` en servidores donde la creación de symlinks
 * falla con ENOENT (npm intenta enlazar bins de paquetes omitidos).
 * Uso: node scripts/fix-bin-links.js
 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const lock = require(path.join(root, 'package-lock.json'));
const nodeModules = path.join(root, 'node_modules');
const binDir = path.join(nodeModules, '.bin');

if (!fs.existsSync(nodeModules)) {
  console.error('node_modules no existe');
  process.exit(1);
}
fs.mkdirSync(binDir, { recursive: true });

let created = 0;
for (const [pkgPath, meta] of Object.entries(lock.packages || {})) {
  if (!pkgPath.startsWith('node_modules/') || !meta.bin) continue;

  // Nombre del paquete: último segmento tras el último "node_modules/".
  const afterLast = pkgPath.split('node_modules/').pop();
  const pkgName = afterLast.includes('/')
    ? afterLast.split('/')[1]
    : afterLast;
  const bins =
    typeof meta.bin === 'string' ? { [pkgName]: meta.bin } : meta.bin;

  for (const [binName, relPath] of Object.entries(bins)) {
    const target = path.join(root, pkgPath, relPath);
    const link = path.join(binDir, binName);
    if (!fs.existsSync(target)) continue;
    try {
      if (fs.lstatSync(link, { throwIfNoEntry: false })) {
        fs.rmSync(link, { force: true });
      }
      fs.symlinkSync(path.relative(binDir, target), link);
      created++;
    } catch (err) {
      console.warn(`  ! ${binName}: ${err.message}`);
    }
  }
}

console.log(`Symlinks creados: ${created}`);
