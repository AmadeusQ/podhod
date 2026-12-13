// Записывает в sw.js список файлов и их отпечаток, по нему телефоны понимают, что вышла новая версия.
// Запускать перед каждым коммитом: npm run stamp. Проверка: npm test.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

process.chdir(join(import.meta.dirname, '..'));
const dir = d => readdirSync(d).sort().map(f => `${d}/${f}`);
const app = ['index.html', 'app.css', 'manifest.webmanifest', ...dir('js'), ...dir('icons')];
const pics = dir('img/exercises');

function hash(files) {
  const h = createHash('sha256');
  for (const f of files) {
    const body = readFileSync(f);
    // переводы строк на Windows и на GitHub разные, на отпечаток это влиять не должно
    h.update(f).update(/\.(png|webp)$/.test(f) ? body : body.toString('utf8').replaceAll('\r\n', '\n'));
  }
  return h.digest('hex').slice(0, 10);
}

const old = readFileSync('sw.js', 'utf8').replaceAll('\r\n', '\n');
const next = old
  .replace(/const APP = '.*?';/, `const APP = 'podhod-app-${hash(app)}';`)
  .replace(/const PICS = '.*?';/, `const PICS = 'podhod-pics-${hash(pics)}';`)
  .replace(/const FILES = \[[\s\S]*?\];/, `const FILES = ${JSON.stringify(['./', ...app.slice(1), ...pics], null, 1)};`);

if (process.argv.includes('--check')) {
  if (next !== old) {
    console.error('sw.js устарел, запусти npm run stamp');
    process.exit(1);
  }
} else {
  writeFileSync('sw.js', next);
  console.log(next === old ? 'без изменений' : 'sw.js обновлён');
}
