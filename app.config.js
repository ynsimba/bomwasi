const { execFileSync } = require('node:child_process');
const path = require('node:path');

/** Un build de production échoue si un contenu médical utilisé est en brouillon (SPEC §8). */
function estProduction() {
  return process.env.EAS_BUILD_PROFILE === 'production' || process.env.BOMWASI_PRODUCTION === '1';
}

module.exports = ({ config }) => {
  if (estProduction()) {
    execFileSync(process.execPath, ['--disable-warning=MODULE_TYPELESS_PACKAGE_JSON', path.join(__dirname, 'scripts', 'verifier-contenus.ts'), '--production'], {
      stdio: 'inherit',
    });
  }
  return config;
};
