// Local preview server used by Lootlane Studio.
// Serves a built website shell plus the selected project's live content JSON
// and public/assets files, so preview works from any drive/folder.

const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const ALLOWED_JSON_FILES = new Set([
  'rewards.json',
  'tasks.json',
  'offers.json',
  'events.json',
  'homepage.json',
  'settings.json',
]);

const ALLOWED_IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.svg', '.ico']);

const MIME_BY_EXT = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
};

function ensureInside(baseDir, targetPath) {
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(targetPath);
  if (resolvedTarget !== resolvedBase && !resolvedTarget.startsWith(resolvedBase + path.sep)) {
    return null;
  }
  return resolvedTarget;
}

function sendFile(res, filePath, status = 200) {
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(status, {
    'Content-Type': MIME_BY_EXT[ext] || 'application/octet-stream',
    'Cache-Control': 'no-store',
  });
  fs.createReadStream(filePath).pipe(res);
}

// A project's own dist/ is used only if it was built with runtime content support.
function hasRuntimeContent(dir) {
  return (
    fs.existsSync(path.join(dir, 'index.html')) &&
    fs.existsSync(path.join(dir, 'content', 'settings.json'))
  );
}

function createPreviewServer(projectRoot, bundledDir) {
  const contentDir = path.join(projectRoot, 'content');
  const publicDir = path.join(projectRoot, 'public');
  const projectDist = path.join(projectRoot, 'dist');

  let shellDir = null;
  if (hasRuntimeContent(projectDist)) {
    shellDir = projectDist;
  } else if (bundledDir && fs.existsSync(path.join(bundledDir, 'index.html'))) {
    shellDir = bundledDir;
  } else if (fs.existsSync(path.join(projectDist, 'index.html'))) {
    shellDir = projectDist;
  }

  if (!shellDir) {
    throw new Error(
      'No website preview files found. Keep the website dist/ folder, or rebuild it from Lootlane Studio.',
    );
  }

  const server = http.createServer((req, res) => {
    try {
      const reqPath = decodeURIComponent((req.url || '/').split('?')[0]);
      const rel = reqPath.replace(/^\/+/, '');

      // Live content JSON from the selected project.
      if (rel.startsWith('content/')) {
        const filename = rel.slice('content/'.length);
        if (!ALLOWED_JSON_FILES.has(filename) || filename.includes('/')) {
          res.writeHead(404);
          res.end('Not found');
          return;
        }
        const target = ensureInside(contentDir, path.join(contentDir, filename));
        if (!target || !fs.existsSync(target)) {
          res.writeHead(404);
          res.end('Not found');
          return;
        }
        sendFile(res, target);
        return;
      }

      // Live images from the selected project's public/assets folder.
      if (rel.startsWith('assets/')) {
        const ext = path.extname(rel).toLowerCase();
        if (ALLOWED_IMAGE_EXTS.has(ext)) {
          const target = ensureInside(publicDir, path.join(publicDir, rel));
          if (target && fs.existsSync(target) && fs.statSync(target).isFile()) {
            sendFile(res, target);
            return;
          }
          const fallback = ensureInside(shellDir, path.join(shellDir, rel));
          if (fallback && fs.existsSync(fallback) && fs.statSync(fallback).isFile()) {
            sendFile(res, fallback);
            return;
          }
        }
        const bundledTarget = ensureInside(shellDir, path.join(shellDir, rel));
        if (bundledTarget && fs.existsSync(bundledTarget) && fs.statSync(bundledTarget).isFile()) {
          sendFile(res, bundledTarget);
          return;
        }
        res.writeHead(404);
        res.end('Not found');
        return;
      }

      // Static shell files (index.html, JS, CSS, fonts).
      const normalized = rel === '' ? 'index.html' : rel;
      let target = ensureInside(shellDir, path.join(shellDir, normalized));
      if (!target || !fs.existsSync(target) || fs.statSync(target).isDirectory()) {
        target = path.join(shellDir, 'index.html');
      }
      sendFile(res, target);
    } catch {
      res.writeHead(400);
      res.end('Bad request');
    }
  });

  return new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      const port = typeof addr === 'object' && addr ? addr.port : null;
      resolve({ server, port, url: `http://127.0.0.1:${port}` });
    });
  });
}

module.exports = { createPreviewServer };
