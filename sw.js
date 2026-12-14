// Работа без интернета: приложение и картинки лежат в телефоне.
// APP, PICS и FILES (файл и отпечаток его содержимого) заполняет tools/stamp.js, руками не править.
const APP = 'podhod-app-57b6f35e6c';
const PICS = 'podhod-pics-8d9c02d9fa';
const FILES = {
 "./": "f8b6359f9006",
 "app.css": "930704909872",
 "manifest.webmanifest": "8b68a6aae3f4",
 "js/app.js": "bd50c12212ad",
 "js/logic.js": "53ed70e9beab",
 "js/plan.js": "ceca4b4f2070",
 "js/store.js": "773dab97312d",
 "icons/icon-180.png": "f3079709e3d1",
 "icons/icon-192.png": "09d8049c173a",
 "icons/icon-512.png": "4416acd14aed",
 "icons/icon.svg": "9c7726a3099e",
 "img/body/abs.webp": "2970c88ca1e4",
 "img/body/back.webp": "fa370a53179c",
 "img/body/base.webp": "6f074312fc15",
 "img/body/biceps.webp": "b58499b3f0d3",
 "img/body/calves.webp": "eabb22124b43",
 "img/body/chest.webp": "5ded5e86648e",
 "img/body/forearms.webp": "0db4d833e046",
 "img/body/quads.webp": "94505826e820",
 "img/body/rear-back.webp": "02f9bb46d483",
 "img/body/rear-base.webp": "836784a85f86",
 "img/body/rear-calves.webp": "9525ca68554c",
 "img/body/rear-forearms.webp": "68434a9ce3bd",
 "img/body/rear-glutes.webp": "cf0192ef770b",
 "img/body/rear-hamstrings.webp": "c6616f76e43b",
 "img/body/rear-lowback.webp": "67b1725c0ce8",
 "img/body/rear-shoulders.webp": "ce5906ee2fb4",
 "img/body/rear-triceps.webp": "7230f3a04aab",
 "img/body/shoulders.webp": "096e4f8eb1d5",
 "img/exercises/back-extensions-end.webp": "6fe00034bced",
 "img/exercises/back-extensions-start.webp": "cfbb7d97d29e",
 "img/exercises/bench-press-end.webp": "87a1735da429",
 "img/exercises/bench-press-start.webp": "a7af589143a4",
 "img/exercises/bird-dog-end.webp": "8b3b738749f3",
 "img/exercises/bird-dog-start.webp": "b86061c51ae7",
 "img/exercises/cable-crossover-end.webp": "0cf0e150263a",
 "img/exercises/cable-crossover-start.webp": "146d9b95ac08",
 "img/exercises/cable-crunch-end.webp": "138e3164a532",
 "img/exercises/cable-crunch-start.webp": "d72d7a87bced",
 "img/exercises/cable-curl-end.webp": "1748b8010e97",
 "img/exercises/cable-curl-start.webp": "b8e0d34a1836",
 "img/exercises/cable-overhead-triceps-extension-end.webp": "207150660f6f",
 "img/exercises/cable-overhead-triceps-extension-start.webp": "59990268f36d",
 "img/exercises/close-grip-bench-press-end.webp": "71aef4bb4cf7",
 "img/exercises/close-grip-bench-press-start.webp": "b5b0f2658407",
 "img/exercises/close-grip-lat-pulldown-end.webp": "6fe98bc80056",
 "img/exercises/close-grip-lat-pulldown-start.webp": "3db2f6f08061",
 "img/exercises/dumbbell-chest-press-end.webp": "8ddf9f0cf4e2",
 "img/exercises/dumbbell-chest-press-start.webp": "42fc114ebb2d",
 "img/exercises/dumbbell-shoulder-press-end.webp": "5e7915afce52",
 "img/exercises/dumbbell-shoulder-press-start.webp": "352dd4512725",
 "img/exercises/dumbbell-wrist-curl-end.webp": "2cfe771e7f98",
 "img/exercises/dumbbell-wrist-curl-start.webp": "b52726eb8b8a",
 "img/exercises/face-pulls-end.webp": "02b522597a4d",
 "img/exercises/face-pulls-start.webp": "52a7a0c6fdfa",
 "img/exercises/hammer-curls-end.webp": "f8725132a3b3",
 "img/exercises/hammer-curls-start.webp": "d4e8d0b99015",
 "img/exercises/hanging-leg-raise-end.webp": "4744caf51a19",
 "img/exercises/hanging-leg-raise-start.webp": "e8817b2978db",
 "img/exercises/hip-abduction-machine-end.webp": "874d8843087f",
 "img/exercises/hip-abduction-machine-start.webp": "64ea51bbb783",
 "img/exercises/hip-thrust-machine-end.webp": "ccc0fc11afba",
 "img/exercises/hip-thrust-machine-start.webp": "00a138fe66b0",
 "img/exercises/hip-thrusts-end.webp": "2345de2be0ce",
 "img/exercises/hip-thrusts-start.webp": "b4a37c66984a",
 "img/exercises/incline-dumbbell-curl-end.webp": "8073860bf67e",
 "img/exercises/incline-dumbbell-curl-start.webp": "7df875ba3aac",
 "img/exercises/incline-dumbbell-press-end.webp": "64d580bd0682",
 "img/exercises/incline-dumbbell-press-start.webp": "f7baf5c04924",
 "img/exercises/lat-pulldown-end.webp": "727e344fd4bc",
 "img/exercises/lat-pulldown-start.webp": "377cf9460118",
 "img/exercises/lateral-raises-end.webp": "b7ef2cf02d4b",
 "img/exercises/lateral-raises-start.webp": "0996fde9c5bb",
 "img/exercises/leg-curl-end.webp": "69b9186b2369",
 "img/exercises/leg-curl-start.webp": "f869423c10fa",
 "img/exercises/leg-extension-end.webp": "e16cfd181d74",
 "img/exercises/leg-extension-start.webp": "21dd3c666ba3",
 "img/exercises/leg-press-calf-raise-end.webp": "fae12c9b9cc4",
 "img/exercises/leg-press-calf-raise-start.webp": "a89a74e629b8",
 "img/exercises/leg-press-end.webp": "849ae3fe4808",
 "img/exercises/leg-press-start.webp": "c8800204b347",
 "img/exercises/machine-abdominal-crunch-end.webp": "51d52cbabd63",
 "img/exercises/machine-abdominal-crunch-start.webp": "fa151da85465",
 "img/exercises/machine-high-row-end.webp": "719f2bc8a391",
 "img/exercises/machine-high-row-start.webp": "64148f664ac9",
 "img/exercises/machine-lateral-raise-end.webp": "ca3b50f7168f",
 "img/exercises/machine-lateral-raise-start.webp": "24c26837bdef",
 "img/exercises/machine-preacher-curl-end.webp": "85059bbf4879",
 "img/exercises/machine-preacher-curl-start.webp": "d655661203ab",
 "img/exercises/machine-row-end.webp": "7ddc8c294bd1",
 "img/exercises/machine-row-start.webp": "66e144ca4a71",
 "img/exercises/machine-triceps-extension-end.webp": "f885f7d58eea",
 "img/exercises/machine-triceps-extension-start.webp": "2538404bfe70",
 "img/exercises/pec-deck-end.webp": "2e1f290b308d",
 "img/exercises/pec-deck-start.webp": "77242f0de7db",
 "img/exercises/plate-loaded-incline-chest-press-end.webp": "e9c9627c1acf",
 "img/exercises/plate-loaded-incline-chest-press-start.webp": "bc7fc3c0c1a5",
 "img/exercises/preacher-curl-end.webp": "fdcf91307d52",
 "img/exercises/preacher-curl-start.webp": "a286490f35e9",
 "img/exercises/pull-up-end.webp": "097668fb037f",
 "img/exercises/pull-up-start.webp": "aab4fe33aa18",
 "img/exercises/reverse-pec-deck-end.webp": "82164a9acccb",
 "img/exercises/reverse-pec-deck-start.webp": "b900a41f6e63",
 "img/exercises/seated-calf-raise-machine-end.webp": "f6f18d442112",
 "img/exercises/seated-calf-raise-machine-start.webp": "5dcbba5b4992",
 "img/exercises/seated-leg-curl-end.webp": "eb80f99d26b6",
 "img/exercises/seated-leg-curl-start.webp": "4148d914b3a2",
 "img/exercises/seated-leg-press-end.webp": "fe89276d955b",
 "img/exercises/seated-leg-press-start.webp": "09346d79f537",
 "img/exercises/shoulder-press-machine-end.webp": "7e04d98b3539",
 "img/exercises/shoulder-press-machine-start.webp": "a106fbb9f906",
 "img/exercises/straight-arm-pulldown-end.webp": "a2167f22393f",
 "img/exercises/straight-arm-pulldown-start.webp": "c78ccadb8298",
 "img/exercises/tricep-pushdowns-end.webp": "ebead6addb42",
 "img/exercises/tricep-pushdowns-start.webp": "bd0a26c158b1",
 "img/exercises/wrist-curl-end.webp": "2cf34c2b00f8",
 "img/exercises/wrist-curl-start.webp": "4deb3dc4e869"
};
const FONT = 'podhod-font';
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=TikTok+Sans:wght@400..700&display=swap';
const isPic = f => f.includes('img/exercises/');
const full = f => new URL(f, self.registration.scope).href;

const hex = async buf => [...new Uint8Array(await crypto.subtle.digest('SHA-256', buf))].map(b => b.toString(16).padStart(2, '0')).join('');

/**
 * Скачивает файл в память. Отпечаток в адресе не даёт получить старую копию с промежуточного сервера.
 * Содержимое сверяется: пока сайт обновляется, GitHub может ответить «всё хорошо» и отдать пустой или старый файл.
 */
async function grab(cache, f, tag, tries = 3) {
  for (let left = tries; ; left--) {
    try {
      const r = await fetch(full(f) + '?' + tag, { cache: 'no-store', signal: AbortSignal.timeout?.(20000) });
      if (!r.ok) throw new Error(f + ' ' + r.status);
      if (!(await hex(await r.clone().arrayBuffer())).startsWith(FILES[f])) throw new Error(f + ' пришёл не тот');
      return await cache.put(full(f), r);
    } catch (e) {
      if (left <= 1) throw e;
      await new Promise(ok => setTimeout(ok, 600));
    }
  }
}

// Ставится только само приложение, это секунды. Картинки докачиваются потом, см. fill.
// Если связь оборвалась, следующая попытка берёт то, что уже скачано: отпечаток версии в имени памяти тот же.
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(APP);
    const have = new Set((await cache.keys()).map(q => q.url));
    await Promise.all(Object.keys(FILES).filter(f => !isPic(f) && !have.has(full(f))).map(f => grab(cache, f, APP, 6)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('podhod-app-') && k !== APP) await caches.delete(k);
    await self.clients.claim();
  })());
});

async function fonts() {
  const cache = await caches.open(FONT);
  if (await cache.match(FONT_CSS)) return;
  const css = await fetch(FONT_CSS);
  const text = await css.clone().text();
  const urls = [...text.matchAll(/\/\* (cyrillic|latin) \*\/[\s\S]*?url\((https:[^)]+)\)/g)].map(m => m[2]);
  await cache.addAll(urls);
  await cache.put(FONT_CSS, css);
}

/** Докачивает недостающие картинки по шесть сразу. Связь пропала: в следующий раз продолжит с того же места. */
async function fill() {
  await fonts().catch(() => {}); // без шрифта приложение работает, покажет системный
  const cache = await caches.open(PICS);
  const have = new Set((await cache.keys()).map(r => r.url));
  const todo = Object.keys(FILES).filter(f => isPic(f) && !have.has(full(f)));
  let lost = 0;
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let f; (f = todo.shift()); ) await grab(cache, f, PICS).catch(() => lost++);
  }));
  // прошлые картинки нужны, пока не собраны все новые
  if (!lost) for (const k of await caches.keys()) if (k.startsWith('podhod-pics-') && k !== PICS) await caches.delete(k);
}

// страница просит об этом при каждом открытии
let filling;
self.addEventListener('message', e => {
  if (e.data === 'fill') e.waitUntil(filling ??= fill().catch(() => {}).finally(() => { filling = null; }));
});

self.addEventListener('fetch', e => {
  const { request } = e, url = new URL(request.url);
  if (request.method !== 'GET') return;
  const font = /(^|\.)(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!font && url.origin !== location.origin) return;
  const name = request.mode === 'navigate' ? full('./') : font ? url.href : url.origin + url.pathname;
  const home = font ? FONT : isPic(name) ? PICS : APP;
  e.respondWith((async () => {
    const hit = await (await caches.open(home)).match(name, { ignoreVary: true });
    if (hit) return hit;
    try {
      return await fetch(request);
    } catch (err) {
      const old = await caches.match(name, { ignoreVary: true }); // например, картинка прошлой версии
      if (old) return old;
      throw err;
    }
  })());
});
