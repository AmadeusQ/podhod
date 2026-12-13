// Работа без интернета: всё приложение и картинки лежат в телефоне.
// APP, PICS и FILES заполняет tools/stamp.js, руками не править.
const APP = 'podhod-app-1f7a5f88cd';
const PICS = 'podhod-pics-160318ddae';
const FILES = [
 "./",
 "app.css",
 "manifest.webmanifest",
 "js/app.js",
 "js/logic.js",
 "js/plan.js",
 "js/store.js",
 "icons/icon-180.png",
 "icons/icon-192.png",
 "icons/icon-512.png",
 "icons/icon.svg",
 "img/exercises/bench-press-end.webp",
 "img/exercises/bench-press-start.webp",
 "img/exercises/cable-crossover-end.webp",
 "img/exercises/cable-crossover-start.webp",
 "img/exercises/cable-crunch-end.webp",
 "img/exercises/cable-crunch-start.webp",
 "img/exercises/cable-curl-end.webp",
 "img/exercises/cable-curl-start.webp",
 "img/exercises/cable-overhead-triceps-extension-end.webp",
 "img/exercises/cable-overhead-triceps-extension-start.webp",
 "img/exercises/close-grip-bench-press-end.webp",
 "img/exercises/close-grip-bench-press-start.webp",
 "img/exercises/close-grip-lat-pulldown-end.webp",
 "img/exercises/close-grip-lat-pulldown-start.webp",
 "img/exercises/dumbbell-chest-press-end.webp",
 "img/exercises/dumbbell-chest-press-start.webp",
 "img/exercises/dumbbell-shoulder-press-end.webp",
 "img/exercises/dumbbell-shoulder-press-start.webp",
 "img/exercises/dumbbell-wrist-curl-end.webp",
 "img/exercises/dumbbell-wrist-curl-start.webp",
 "img/exercises/face-pulls-end.webp",
 "img/exercises/face-pulls-start.webp",
 "img/exercises/hammer-curls-end.webp",
 "img/exercises/hammer-curls-start.webp",
 "img/exercises/hanging-leg-raise-end.webp",
 "img/exercises/hanging-leg-raise-start.webp",
 "img/exercises/hip-abduction-machine-end.webp",
 "img/exercises/hip-abduction-machine-start.webp",
 "img/exercises/hip-thrust-machine-end.webp",
 "img/exercises/hip-thrust-machine-start.webp",
 "img/exercises/hip-thrusts-end.webp",
 "img/exercises/hip-thrusts-start.webp",
 "img/exercises/incline-dumbbell-curl-end.webp",
 "img/exercises/incline-dumbbell-curl-start.webp",
 "img/exercises/incline-dumbbell-press-end.webp",
 "img/exercises/incline-dumbbell-press-start.webp",
 "img/exercises/lat-pulldown-end.webp",
 "img/exercises/lat-pulldown-start.webp",
 "img/exercises/lateral-raises-end.webp",
 "img/exercises/lateral-raises-start.webp",
 "img/exercises/leg-curl-end.webp",
 "img/exercises/leg-curl-start.webp",
 "img/exercises/leg-extension-end.webp",
 "img/exercises/leg-extension-start.webp",
 "img/exercises/leg-press-calf-raise-end.webp",
 "img/exercises/leg-press-calf-raise-start.webp",
 "img/exercises/leg-press-end.webp",
 "img/exercises/leg-press-start.webp",
 "img/exercises/machine-abdominal-crunch-end.webp",
 "img/exercises/machine-abdominal-crunch-start.webp",
 "img/exercises/machine-high-row-end.webp",
 "img/exercises/machine-high-row-start.webp",
 "img/exercises/machine-lateral-raise-end.webp",
 "img/exercises/machine-lateral-raise-start.webp",
 "img/exercises/machine-preacher-curl-end.webp",
 "img/exercises/machine-preacher-curl-start.webp",
 "img/exercises/machine-row-end.webp",
 "img/exercises/machine-row-start.webp",
 "img/exercises/machine-triceps-extension-end.webp",
 "img/exercises/machine-triceps-extension-start.webp",
 "img/exercises/pec-deck-end.webp",
 "img/exercises/pec-deck-start.webp",
 "img/exercises/plate-loaded-incline-chest-press-end.webp",
 "img/exercises/plate-loaded-incline-chest-press-start.webp",
 "img/exercises/preacher-curl-end.webp",
 "img/exercises/preacher-curl-start.webp",
 "img/exercises/pull-up-end.webp",
 "img/exercises/pull-up-start.webp",
 "img/exercises/reverse-pec-deck-end.webp",
 "img/exercises/reverse-pec-deck-start.webp",
 "img/exercises/seated-calf-raise-machine-end.webp",
 "img/exercises/seated-calf-raise-machine-start.webp",
 "img/exercises/seated-leg-curl-end.webp",
 "img/exercises/seated-leg-curl-start.webp",
 "img/exercises/seated-leg-press-end.webp",
 "img/exercises/seated-leg-press-start.webp",
 "img/exercises/shoulder-press-machine-end.webp",
 "img/exercises/shoulder-press-machine-start.webp",
 "img/exercises/straight-arm-pulldown-end.webp",
 "img/exercises/straight-arm-pulldown-start.webp",
 "img/exercises/tricep-pushdowns-end.webp",
 "img/exercises/tricep-pushdowns-start.webp",
 "img/exercises/wrist-curl-end.webp",
 "img/exercises/wrist-curl-start.webp"
];
const FONT = 'podhod-font';
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=TikTok+Sans:wght@400..700&display=swap';
const isPic = f => f.includes('img/exercises/');

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const app = await caches.open(APP);
    await app.addAll(FILES.filter(f => !isPic(f)).map(f => new Request(f, { cache: 'reload' })));
    // картинки меняются редко: если отпечаток прежний, заново не качаются
    if (!(await (await caches.open(PICS)).match('done'))) {
      const pics = await caches.open(PICS);
      await pics.addAll(FILES.filter(isPic).map(f => new Request(f, { cache: 'reload' })));
      await pics.put('done', new Response('ok'));
    }
    await fonts().catch(() => {}); // без шрифта приложение работает, покажет системный
    await self.skipWaiting();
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

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('podhod-') && ![APP, PICS, FONT].includes(k)) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const { request } = e, url = new URL(request.url);
  if (request.method !== 'GET') return;
  const font = /(^|\.)(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!font && url.origin !== location.origin) return;
  e.respondWith((async () => {
    const hit = request.mode === 'navigate'
      ? await caches.match(new URL('./', self.registration.scope).href)
      : await caches.match(request, { ignoreSearch: !font, ignoreVary: true });
    return hit || fetch(request);
  })());
});
