// Copy the built Lootlane website shell into lootlane-studio/preview-dist so
// electron-builder can ship it as an extra resource for the Website Preview.
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const studioDir = path.resolve(__dirname, '..');
const repoDir = path.resolve(studioDir, '..');
const repoDist = path.join(repoDir, 'dist');
const destDir = path.join(studioDir, 'preview-dist');

function hasShell(dir) {
  return (
    fs.existsSync(path.join(dir, 'index.html')) &&
    fs.existsSync(path.join(dir, 'content', 'settings.json'))
  );
}

if (!hasShell(repoDist)) {
  const isWin = process.platform === 'win32';
  const res = spawnSync(isWin ? 'npm.cmd' : 'npm', ['run', 'build'], {
    cwd: repoDir,
    shell: isWin,
    stdio: 'inherit',
  });
  if (res.status !== 0) {
    console.error('Could not build the Lootlane website. Run "npm run build" in the website folder first.');
    process.exit(1);
  }
}

if (!hasShell(repoDist)) {
  console.error('Website build is missing dist/content. Check the website build script.');
  process.exit(1);
}

fs.rmSync(destDir, { recursive: true, force: true });
fs.cpSync(repoDist, destDir, { recursive: true });
console.log('Prepared preview shell in lootlane-studio/preview-dist');
