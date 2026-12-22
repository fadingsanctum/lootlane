// Copy the editable content/*.json files into dist/content so the built
// website can load them at runtime.
import fs from 'node:fs';
import path from 'node:path';

const FILES = [
  'rewards.json',
  'tasks.json',
  'offers.json',
  'events.json',
  'homepage.json',
  'settings.json',
];

const rootDir = process.cwd();
const srcDir = path.join(rootDir, 'content');
const destDir = path.join(rootDir, 'dist', 'content');

fs.mkdirSync(destDir, { recursive: true });

for (const filename of FILES) {
  const src = path.join(srcDir, filename);
  if (!fs.existsSync(src)) {
    console.error(`Missing content file: content/${filename}`);
    process.exit(1);
  }
  fs.copyFileSync(src, path.join(destDir, filename));
}

console.log(`Copied ${FILES.length} content files into dist/content/`);
