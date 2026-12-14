// Записывает в sw.js список файлов и их отпечаток, по нему телефоны понимают, что вышла новая версия.
// Запускать перед каждым коммитом: npm run stamp. Проверка: npm test.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

process.chdir(join(import.meta.dirname, '..'));
const dir = d => readdirSync(d).sort().map(f => `${d}/${f}`);
const app = ['index.html', 'app.css', 'manifest.webmanifest', ...dir('js'), ...dir('icons'), ...dir('img/body')];
const pics = dir('img/exercises');

// переводы строк на Windows и на GitHub разные, на отпечаток это влиять не должно
const body = f => (/\.(png|webp)$/.test(f) ? readFileSync(f) : Buffer.from(readFileSync(f, 'utf8').replaceAll('\r\n', '\n')));
const one = f => createHash('sha256').update(body(f)).digest('hex').slice(0, 12);

function hash(files) {
  // до сверки содержимого в память телефона могли попасть пустые файлы, новая приставка заставляет скачать всё заново
  const h = createHash('sha256').update('сверено');
  for (const f of files) h.update(f).update(body(f));
  return h.digest('hex').slice(0, 10);
}

const old = readFileSync('sw.js', 'utf8').replaceAll('\r\n', '\n');
const next = old
  .replace(/const APP = '.*?';/, `const APP = 'podhod-app-${hash(app)}';`)
  .replace(/const PICS = '.*?';/, `const PICS = 'podhod-pics-${hash(pics)}';`)
  .replace(/const FILES = \{[\s\S]*?\};/, `const FILES = ${JSON.stringify(Object.fromEntries([['./', one('index.html')], ...[...app.slice(1), ...pics].map(f => [f, one(f)])]), null, 1)};`);

if (process.argv.includes('--check')) {
  if (next !== old) {
    console.error('sw.js устарел, запусти npm run stamp');
    process.exit(1);
  }
} else {
  writeFileSync('sw.js', next);
  console.log(next === old ? 'без изменений' : 'sw.js обновлён');
}
