const { app, BrowserWindow, dialog, ipcMain, protocol, shell } = require('electron');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { validateProject } = require('./validator.cjs');
const { createPreviewServer } = require('./preview.cjs');

const ALLOWED_JSON_FILES = new Set([
  'rewards.json',
  'tasks.json',
  'offers.json',
  'events.json',
  'homepage.json',
  'settings.json',
]);

const ALLOWED_ASSET_FOLDERS = new Set(['homepage', 'rewards', 'tasks', 'offers', 'events']);
const LISTABLE_ASSET_FOLDERS = new Set(['homepage', 'rewards', 'tasks', 'offers', 'events', 'brand']);
const ALLOWED_IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.svg']);
const FORBIDDEN_KEY_RE =
  /(apikey|api_key|secret|password|privatekey|private_key|claimcode|claim_code|redemptioncode|service_role|servicerole|access_token|accesstoken|bearer)/i;
// Reward claim credentials set by the owner in Lootlane Studio.
const ALLOWED_CREDENTIAL_KEYS = new Set(['accountName', 'accountPassword']);
const writeQueues = new Map();

protocol.registerSchemesAsPrivileged([
  { scheme: 'lootlane-asset', privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);
const MIME_BY_EXT = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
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

let mainWindow = null;
let previewWindow = null;
let currentProjectRoot = null;
let previewServer = null;
let previewPort = null;

let autoBuildTimer = null;
let buildRunning = false;
let buildQueued = false;
let lastBuild = null; // { ok, output, at }

function getStateFilePath() {
  return path.join(app.getPath('userData'), 'studio-state.json');
}

function loadSavedProjectRoot() {
  try {
    const raw = fs.readFileSync(getStateFilePath(), 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.projectRoot === 'string' && isValidLootlaneRoot(parsed.projectRoot)) {
      return parsed.projectRoot;
    }
  } catch {
    // No previous project saved yet
  }
  return null;
}

function persistProjectRoot(projectRoot) {
  try {
    fs.mkdirSync(path.dirname(getStateFilePath()), { recursive: true });
    fs.writeFileSync(getStateFilePath(), JSON.stringify({ projectRoot }, null, 2), 'utf8');
  } catch {
    // Non-fatal preference write failure
  }
}

function isValidLootlaneRoot(dirPath) {
  if (!dirPath || typeof dirPath !== 'string') return false;
  const contentDir = path.join(dirPath, 'content');
  const pkgPath = path.join(dirPath, 'package.json');
  const distIndex = path.join(dirPath, 'dist', 'index.html');
  try {
    const hasContent = fs.existsSync(contentDir) && fs.statSync(contentDir).isDirectory();
    const hasWebsite = fs.existsSync(pkgPath) || fs.existsSync(distIndex);
    return hasContent && hasWebsite;
  } catch {
    return false;
  }
}

function findRootUpwards(startDir) {
  let dir = startDir;
  for (let i = 0; i < 8 && dir; i += 1) {
    if (isValidLootlaneRoot(dir)) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return null;
}

// Try to find the Lootlane website automatically so the studio works out of the box.
function detectProjectRoot() {
  const candidates = [];
  if (process.env.LOOTLANE_PROJECT_ROOT) candidates.push(process.env.LOOTLANE_PROJECT_ROOT);
  if (process.env.PORTABLE_EXECUTABLE_DIR) {
    const hit = findRootUpwards(process.env.PORTABLE_EXECUTABLE_DIR);
    if (hit) candidates.push(hit);
  }
  try {
    const hit = findRootUpwards(path.dirname(app.getPath('exe')));
    if (hit) candidates.push(hit);
  } catch {
    // ignore
  }
  try {
    const hit = findRootUpwards(process.cwd());
    if (hit) candidates.push(hit);
  } catch {
    // ignore
  }
  // Development layout: <repo>/lootlane-studio/electron/main.cjs
  candidates.push(path.resolve(__dirname, '..', '..'));

  for (const candidate of candidates) {
    if (isValidLootlaneRoot(candidate)) return path.resolve(candidate);
  }
  return null;
}

function requireProjectRoot() {
  if (!currentProjectRoot || !isValidLootlaneRoot(currentProjectRoot)) {
    throw new Error('Open a valid Lootlane project folder first.');
  }
  return currentProjectRoot;
}

function ensureInside(baseDir, targetPath) {
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(targetPath);
  if (resolvedTarget !== resolvedBase && !resolvedTarget.startsWith(resolvedBase + path.sep)) {
    throw new Error('Path traversal blocked.');
  }
  return resolvedTarget;
}

function sanitizeFilename(originalName) {
  const ext = path.extname(originalName).toLowerCase();
  const base = path
    .basename(originalName, ext)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return `${base || 'image'}${ext}`;
}

function listProjectAssets(projectRoot) {
  const result = {};
  for (const folder of LISTABLE_ASSET_FOLDERS) {
    const dir = path.join(projectRoot, 'public', 'assets', folder);
    if (!fs.existsSync(dir)) {
      result[folder] = [];
      continue;
    }
    const entries = fs
      .readdirSync(dir, { withFileTypes: true })
      .filter((d) => d.isFile() && ALLOWED_IMAGE_EXTS.has(path.extname(d.name).toLowerCase()))
      .map((d) => `/assets/${folder}/${d.name}`)
      .sort();
    result[folder] = entries;
  }
  return result;
}

function readAllContent(projectRoot) {
  const contentDir = path.join(projectRoot, 'content');
  const files = {};
  for (const filename of ALLOWED_JSON_FILES) {
    const fullPath = ensureInside(contentDir, path.join(contentDir, filename));
    if (!fs.existsSync(fullPath)) {
      throw new Error(`Missing required file: content/${filename}`);
    }
    files[filename] = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
  }
  return {
    projectRoot,
    files,
    assets: listProjectAssets(projectRoot),
  };
}

function scanForbiddenKeys(value, loc = 'root', allowCredentialKeys = false) {
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      const hit = scanForbiddenKeys(value[i], `${loc}[${i}]`, allowCredentialKeys);
      if (hit) return hit;
    }
    return null;
  }
  if (value && typeof value === 'object') {
    for (const [key, entry] of Object.entries(value)) {
      if (
        !(allowCredentialKeys && ALLOWED_CREDENTIAL_KEYS.has(key)) &&
        FORBIDDEN_KEY_RE.test(key)
      ) {
        return `Forbidden sensitive field "${key}" at ${loc}.${key}.`;
      }
      const hit = scanForbiddenKeys(entry, `${loc}.${key}`, allowCredentialKeys);
      if (hit) return hit;
    }
  }
  return null;
}

function writeJsonAtomic(filePath, data) {
  const prev = writeQueues.get(filePath) ?? Promise.resolve();
  const next = prev
    .catch(() => undefined)
    .then(async () => {
      const serialized = JSON.stringify(data, null, 2) + '\n';
      JSON.parse(serialized);
      const unique = `${process.pid}.${Date.now()}.${Math.random().toString(16).slice(2)}`;
      const tmpPath = `${filePath}.${unique}.tmp`;
      await fs.promises.writeFile(tmpPath, serialized, 'utf8');
      await fs.promises.rename(tmpPath, filePath);
    });
  writeQueues.set(filePath, next);
  return next;
}

function runNpmScript(projectRoot, scriptArgs) {
  return new Promise((resolve) => {
    const isWin = process.platform === 'win32';
    const cmd = isWin ? 'npm.cmd' : 'npm';
    let child;
    try {
      child = spawn(cmd, scriptArgs, {
        cwd: projectRoot,
        shell: isWin,
        windowsHide: true,
      });
    } catch (err) {
      resolve({ code: 1, stdout: '', stderr: err && err.message ? err.message : 'Failed to start npm.' });
      return;
    }
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString();
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });
    child.on('error', (err) => {
      resolve({
        code: 1,
        stdout,
        stderr: `${stderr}\n${err.message}`.trim() +
          '\nCould not run npm. Install Node.js 20+ (with npm) to build the website.',
      });
    });
    child.on('close', (code) => {
      resolve({ code: code ?? 1, stdout, stderr });
    });
  });
}

function stopPreviewServer() {
  if (previewServer) {
    previewServer.close();
    previewServer = null;
    previewPort = null;
  }
}

// Built website shell shipped inside Studio (works for any project folder/drive).
function getBundledWebsiteDir() {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'website-preview');
  }
  const candidates = [
    path.resolve(__dirname, '..', '..', 'dist'),
    path.resolve(__dirname, '..', 'preview-dist'),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(path.join(candidate, 'index.html'))) return candidate;
  }
  return candidates[0];
}

async function startPreviewServer(projectRoot) {
  if (previewServer && previewPort) {
    return `http://127.0.0.1:${previewPort}`;
  }
  const started = await createPreviewServer(projectRoot, getBundledWebsiteDir());
  previewServer = started.server;
  previewPort = started.port;
  return started.url;
}

async function notifyLiveUpdate() {
  const payload = {
    ok: true,
    output: '',
    at: Date.now(),
    building: false,
    live: true,
  };
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) {
      win.webContents.send('studio:site-updated', payload);
    }
  }
  if (previewWindow && !previewWindow.isDestroyed() && previewPort) {
    previewWindow.loadURL(`http://127.0.0.1:${previewPort}/?t=${Date.now()}`);
  }
}

function notifySiteUpdated(payload) {
  lastBuild = payload;
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) {
      win.webContents.send('studio:site-updated', payload);
    }
  }
  if (previewWindow && !previewWindow.isDestroyed() && payload.ok && previewPort) {
    previewWindow.loadURL(`http://127.0.0.1:${previewPort}/?t=${Date.now()}`);
  }
}

async function runBuild(projectRoot) {
  if (buildRunning) {
    buildQueued = true;
    return null;
  }
  buildRunning = true;
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('studio:site-updated', { ok: lastBuild ? lastBuild.ok : true, output: '', at: Date.now(), building: true });
  }
  let result = { ok: false, output: '' };
  try {
    const res = await runNpmScript(projectRoot, ['run', 'build']);
    result = {
      ok: res.code === 0,
      output: `${res.stdout}\n${res.stderr}`.trim().slice(-4000),
      at: Date.now(),
      building: false,
    };
  } catch (err) {
    result = {
      ok: false,
      output: err && err.message ? err.message : 'Build failed.',
      at: Date.now(),
      building: false,
    };
  } finally {
    buildRunning = false;
  }
  notifySiteUpdated(result);
  if (buildQueued) {
    buildQueued = false;
    scheduleAutoBuild(projectRoot, 300);
  }
  return result;
}

function scheduleAutoBuild(projectRoot, delay = 900) {
  if (autoBuildTimer) clearTimeout(autoBuildTimer);
  autoBuildTimer = setTimeout(() => {
    autoBuildTimer = null;
    if (currentProjectRoot === projectRoot) {
      void runBuild(projectRoot);
    }
  }, delay);
}

function getWindowIconPath() {
  const iconPath = path.join(__dirname, '..', 'build', 'icon.ico');
  return fs.existsSync(iconPath) ? iconPath : undefined;
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1380,
    height: 860,
    minWidth: 1024,
    minHeight: 680,
    backgroundColor: '#141214',
    title: 'Lootlane Studio',
    icon: getWindowIconPath(),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://127.0.0.1')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

ipcMain.handle('studio:get-initial', async () => {
  const saved = loadSavedProjectRoot();
  const root = saved || detectProjectRoot();
  if (root) {
    currentProjectRoot = root;
    persistProjectRoot(root);
    try {
      return readAllContent(root);
    } catch {
      return { projectRoot: null, files: null, assets: {} };
    }
  }
  return { projectRoot: null, files: null, assets: {} };
});

ipcMain.handle('studio:pick-project', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Select your Lootlane project folder',
    defaultPath: currentProjectRoot || detectProjectRoot() || app.getPath('documents'),
    properties: ['openDirectory'],
  });
  if (result.canceled || result.filePaths.length === 0) {
    return null;
  }
  const chosen = path.resolve(result.filePaths[0]);
  if (!isValidLootlaneRoot(chosen)) {
    throw new Error('Selected folder does not look like a Lootlane website (missing content/ folder).');
  }
  stopPreviewServer();
  if (previewWindow && !previewWindow.isDestroyed()) previewWindow.close();
  currentProjectRoot = chosen;
  lastBuild = null;
  persistProjectRoot(chosen);
  return readAllContent(chosen);
});

ipcMain.handle('studio:reload', async () => {
  const root = requireProjectRoot();
  return readAllContent(root);
});

ipcMain.handle('studio:save-file', async (_event, filename, payload) => {
  const root = requireProjectRoot();
  if (!ALLOWED_JSON_FILES.has(filename)) {
    throw new Error(`File "${filename}" is not writable by Lootlane Studio.`);
  }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('Content payload must be a JSON object.');
  }
  const forbidden = scanForbiddenKeys(payload, 'root', filename === 'rewards.json');
  if (forbidden) {
    throw new Error(forbidden);
  }
  const fullPath = ensureInside(path.join(root, 'content'), path.join(root, 'content', filename));
  await writeJsonAtomic(fullPath, payload);
  // Refresh the live preview immediately, then rebuild dist/ in the background.
  void notifyLiveUpdate();
  scheduleAutoBuild(root, 900);
  return { ok: true, filename };
});

ipcMain.handle('studio:import-image', async (_event, folder) => {
  const root = requireProjectRoot();
  if (!ALLOWED_ASSET_FOLDERS.has(folder)) {
    throw new Error(`Invalid asset folder "${folder}".`);
  }
  const picked = await dialog.showOpenDialog(mainWindow, {
    title: `Choose an image for ${folder}`,
    properties: ['openFile'],
    filters: [
      { name: 'Web Images', extensions: ['jpg', 'jpeg', 'png', 'webp', 'avif', 'svg'] },
    ],
  });
  if (picked.canceled || picked.filePaths.length === 0) {
    return null;
  }
  const sourcePath = picked.filePaths[0];
  const ext = path.extname(sourcePath).toLowerCase();
  if (!ALLOWED_IMAGE_EXTS.has(ext)) {
    throw new Error(`Unsupported image type "${ext}".`);
  }
  const targetDir = ensureInside(
    path.join(root, 'public', 'assets'),
    path.join(root, 'public', 'assets', folder),
  );
  fs.mkdirSync(targetDir, { recursive: true });
  const safeName = sanitizeFilename(path.basename(sourcePath));
  const destPath = ensureInside(targetDir, path.join(targetDir, safeName));
  fs.copyFileSync(sourcePath, destPath);
  void notifyLiveUpdate();
  scheduleAutoBuild(root, 600);
  return {
    imagePath: `/assets/${folder}/${safeName}`,
    assets: listProjectAssets(root),
  };
});

ipcMain.handle('studio:validate', async () => {
  const root = requireProjectRoot();
  try {
    const report = validateProject(root);
    return { ok: report.ok, report, rawOutput: JSON.stringify(report, null, 2) };
  } catch (err) {
    return {
      ok: false,
      report: null,
      rawOutput: err && err.message ? err.message : 'Validation failed.',
    };
  }
});

ipcMain.handle('studio:build', async () => {
  const root = requireProjectRoot();
  if (autoBuildTimer) {
    clearTimeout(autoBuildTimer);
    autoBuildTimer = null;
  }
  const res = await runBuild(root);
  return { ok: Boolean(res && res.ok), output: res ? res.output : 'Build failed.' };
});

ipcMain.handle('studio:get-site-status', async () => ({
  building: buildRunning,
  lastBuild,
}));

ipcMain.handle('studio:open-preview', async () => {
  const root = requireProjectRoot();
  const url = await startPreviewServer(root);
  await shell.openExternal(`${url}/?t=${Date.now()}`);
  return { url };
});

ipcMain.handle('studio:preview-url', async () => {
  const root = requireProjectRoot();
  const url = await startPreviewServer(root);
  return { url: `${url}/?t=${Date.now()}` };
});

ipcMain.handle('studio:open-preview-window', async () => {
  const root = requireProjectRoot();
  const url = await startPreviewServer(root);
  if (previewWindow && !previewWindow.isDestroyed()) {
    previewWindow.loadURL(`${url}/?t=${Date.now()}`);
    previewWindow.focus();
    return { url };
  }
  previewWindow = new BrowserWindow({
    width: 1280,
    height: 860,
    backgroundColor: '#141214',
    title: 'Lootlane Website Preview',
    icon: getWindowIconPath(),
  });
  previewWindow.setMenuBarVisibility(false);
  previewWindow.loadURL(`${url}/?t=${Date.now()}`);
  previewWindow.on('closed', () => {
    previewWindow = null;
  });
  return { url };
});

ipcMain.handle('studio:open-dist', async () => {
  const root = requireProjectRoot();
  const distDir = path.join(root, 'dist');
  const target = fs.existsSync(distDir) ? distDir : root;
  await shell.openPath(target);
  return { path: target };
});

app.whenReady().then(() => {
  protocol.handle('lootlane-asset', (request) => {
    try {
      if (!currentProjectRoot) return new Response('No project open', { status: 404 });
      const parsed = new URL(request.url);
      const rel = decodeURIComponent(parsed.pathname).replace(/^\/+/, '');
      if (!rel.startsWith('assets/')) return new Response('Forbidden', { status: 403 });
      const assetsBase = path.join(currentProjectRoot, 'public', 'assets');
      const fullPath = ensureInside(assetsBase, path.join(currentProjectRoot, 'public', rel));
      const ext = path.extname(fullPath).toLowerCase();
      if (!ALLOWED_IMAGE_EXTS.has(ext) || !fs.existsSync(fullPath)) {
        return new Response('Not found', { status: 404 });
      }
      const data = fs.readFileSync(fullPath);
      return new Response(data, {
        headers: { 'Content-Type': MIME_BY_EXT[ext] || 'application/octet-stream' },
      });
    } catch {
      return new Response('Bad request', { status: 400 });
    }
  });
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('before-quit', () => {
  if (autoBuildTimer) clearTimeout(autoBuildTimer);
  stopPreviewServer();
});

app.on('window-all-closed', () => {
  if (autoBuildTimer) clearTimeout(autoBuildTimer);
  stopPreviewServer();
  if (process.platform !== 'darwin') app.quit();
});
