// Экраны: главный, упражнение, итог, прокачка и шторки. Данные и правила лежат в plan.js и logic.js.
import { DAYS, DAY_IDS, EX, FIND, GROUPS, TYPES, counted } from './plan.js';
import { TICK, first, gain, game, grown, key, mondayOf, options, planType, shift, sid, stars, status, step, suggest, summary, today, weekType, weekday, workout } from './logic.js';
import { copyFile, data, loadCopy, save } from './store.js';

const $ = s => document.querySelector(s);
const app = $('#app'), sheet = $('#sheet');
const still = matchMedia('(prefers-reduced-motion: reduce)');
const local = ['localhost', '127.0.0.1'].includes(location.hostname);
const param = new URLSearchParams(location.search);
const now = () => new Date((local && param.get('now')) || Date.now()); // ?now=2026-12-14T19:00 для проверки на компьютере

// --- мелочи ---

const kg = v => String(v).replace('.', ',');
const big = v => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, ' ');
const plural = (n, one, few, many) => (n % 100 > 4 && n % 100 < 21 ? many : n % 10 === 1 ? one : n % 10 > 1 && n % 10 < 5 ? few : many);
const times = n => plural(n, 'раз', 'раза', 'раз');
const lower = s => (s[0] === '«' ? s : s[0].toLowerCase() + s.slice(1));
const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const SHORT = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
const dm = (k, names = MONTHS) => `${+k.slice(8)} ${names[k.slice(5, 7) - 1]}`;
const span = (a, b = shift(a, 6)) => (a.slice(5, 7) === b.slice(5, 7) ? `${+a.slice(8)}–${dm(b)}` : `${dm(a, SHORT)} – ${dm(b, SHORT)}`);
// предлог не остаётся в конце строки
const name = id => EX[id].name.replace(/(^| )(в|на|с|к|из|за) /gi, '$1$2\u00a0');
/** Подходы строкой: 62,5 × 10, 10, 9; вес повторяется, только если он сменился. */
function said(id, sets) {
  let last = null;
  return sets.map(([w, r]) => {
    const t = EX[id].kind === 'body' || w === last ? r : `${kg(w)} × ${r}`;
    last = w;
    return t;
  }).join(', ');
}
const img = (id, f = 'start') => `img/exercises/${id}-${f}.webp`;

const ICON = {
  back: '<path d="M12.5 4 6.5 10l6 6"/>',
  fwd: '<path d="m7.5 4 6 6-6 6"/>',
  minus: '<path d="M4 10h12"/>',
  plus: '<path d="M4 10h12M10 4v12"/>',
  more: '<path d="M4 10h.01M10 10h.01M16 10h.01" stroke-width="3.4"/>',
  play: '<path d="M6 4v12l9.5-6z"/>',
  swap: '<path d="M4 7h11l-3-3M16 13H5l3 3"/>',
  video: '<rect x="2.5" y="4" width="15" height="12" rx="3.5"/><path d="m8.7 7.7 3.8 2.3-3.8 2.3z"/>',
  later: '<path d="M10 3v10M5.500 9 10 13.500 14.500 9M4 17h12"/>',
  up: '<path d="M10 16V5M5.500 9.500 10 5l4.500 4.500"/>',
  rank: '<path d="m4.500 9.500 5.500-5 5.500 5M4.500 15.500l5.500-5 5.500 5"/>',
  stop: '<path d="m4 10.500 4 4 8-9"/>',
  save: '<path d="M10 3v10M6 9.500l4 4 4-4M3.500 13v3.500h13V13"/>',
  load: '<path d="M10 13.500v-10M6 7l4-4 4 4M3.500 13v3.500h13V13"/>',
  home: '<path d="M3.500 9 10 3.500 16.500 9v7.500h-13z"/>',
};
const icon = (n, size = 20) => `<svg width="${size}" height="${size}" viewBox="0 0 20 20" aria-hidden="true">${ICON[n]}</svg>`;

const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, k) => `rgb(${rgb(a).map((v, i) => Math.round(v * (1 - k) + rgb(b)[i] * k)).join(' ')})`;
/** Переменные цвета для стилей: сам цвет, его тёмные и светлый оттенки. */
function shades({ color: c, ink }) {
  const bg = '#0b0b0e';
  return { '--c': c, '--c2': mix(c, bg, 0.16), '--c3': mix(c, bg, 0.6), '--dim': mix(c, bg, 0.78), '--soft': mix(c, '#ffffff', 0.42), '--ink': ink };
}
const css = look => Object.entries(shades(look)).map(([k, v]) => `${k}:${v}`).join(';');
/** Красит весь экран, обычно в цвет группы мышц. */
function paint(look) {
  for (const [k, v] of Object.entries(shades(look))) document.documentElement.style.setProperty(k, v);
}

let toastTimer;
/** Короткое сообщение снизу. undo: с кнопкой «Отменить», тогда оно встаёт над подходами и ничего не закрывает. */
function toast(text, undo = false) {
  const t = $('#toast');
  t.textContent = text;
  if (undo) t.insertAdjacentHTML('beforeend', '<button data-do="unall">Отменить</button>');
  t.style.bottom = undo ? `${innerHeight - $('#sets').getBoundingClientRect().top + 6}px` : '';
  t.classList.toggle('undo', undo);
  t.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hush, undo ? 7000 : 3400);
}
const hush = () => $('#toast').classList.remove('on', 'undo');

// --- где мы. Под упражнением и итогом в истории всегда лежит главный, туда и ведёт «назад» ---

const ui = { view: 'home', week: '', day: '', slot: 0, set: 0, pick: false, once: true, draft: {} };
const items = () => workout(data, ui.week, ui.day);
const item = () => items().find(x => x.slot === ui.slot);

function show(view, change = {}, how = 'push') {
  const state = { view, week: change.week ?? ui.week, day: change.day ?? ui.day, slot: change.slot ?? ui.slot };
  const draw = () => {
    Object.assign(ui, { view, pick: false }, change);
    ({ home, ex, fin, me, lifted })[view]();
    if (how !== 'keep') scrollTo(0, 0);
  };
  if (how === 'push') history.pushState(state, '');
  if (how === 'replace') history.replaceState(state, '');
  if (document.startViewTransition && !still.matches && how !== 'keep' && app.firstChild) {
    const t = document.startViewTransition(draw);
    t.ready.catch(() => {});
    t.finished.catch(() => {});
  } else draw();
}
const firstOpen = (week, day, slot) => Math.max(0, workout(data, week, day).find(x => x.slot === slot)?.list.indexOf(null) ?? 0);
const open = (slot, how) => show('ex', { slot, set: firstOpen(ui.week, ui.day, slot) }, how);
const goHome = ({ week, day }) => show('home', { week, day }, 'replace');

addEventListener('popstate', e => {
  if ($('#toast').matches('.undo')) hush();
  if (sheet.open) sheet.close();
  const { view = 'home', week = ui.week, day = ui.day, slot = 0 } = e.state || {};
  show(view, { week, day, slot, set: firstOpen(week, day, slot) }, 'none');
});

// --- запись ---

const session = () => (data.sessions[sid(ui.week, ui.day)] ??= { slots: {} });
const draftKey = x => `${sid(ui.week, ui.day)}.${x.slot}.${x.id}`;

let asked = false;
function keep() {
  const k = sid(ui.week, ui.day), s = data.sessions[k];
  if (s) {
    for (const [i, slot] of Object.entries(s.slots)) if (!slot.sets.some(Boolean)) delete s.slots[i];
    if (s.swaps && !Object.keys(s.swaps).length) delete s.swaps;
    if (!Object.keys(s.slots).length) {
      delete s.from;
      delete s.to;
      if (!s.order && !s.swaps) delete data.sessions[k];
    }
  }
  if (!save()) toast('Телефон не даёт сохранить запись. Проверь, не открыта ли страница в режиме инкогнито');
  if (!asked) {
    asked = true;
    navigator.storage?.persist?.().catch(() => {});
  }
}
function put(x, i, value) {
  const s = session(), slot = (s.slots[x.slot] ??= { id: x.id, sets: Array(x.sets).fill(null) });
  if (value && !slot.sets[i]) clock(s);
  while (slot.sets.length < x.sets) slot.sets.push(null);
  slot.sets[i] = value;
  // следующий подход берёт вес из последнего сделанного, а не из старой правки
  if (value && ui.draft[draftKey(x)]) delete ui.draft[draftKey(x)].w;
}

/** Время первого и последнего подхода. Если продолжили в другой день, длительность уже ни о чём не говорит. */
function clock(s) {
  const t = now();
  s.from ??= +t;
  if (key(new Date(s.from)) === key(t)) s.to = +t;
  else delete s.to;
}

/** Вес и повторы подхода: записанные, исправленные сейчас или предложенные. */
function values(x, i, hint) {
  if (x.list[i]) return { w: x.list[i][0], r: x.list[i][1] };
  const d = ui.draft[draftKey(x)] || {};
  return { w: d.w ?? x.list.filter(Boolean).at(-1)?.[0] ?? hint.w, r: d.r?.[i] ?? hint.reps[i] ?? hint.reps.at(-1) };
}
function change(x, i, hint, next) {
  const v = { ...values(x, i, hint), ...next };
  if (x.list[i]) {
    put(x, i, [v.w, v.r]);
    keep();
    return;
  }
  const d = (ui.draft[draftKey(x)] ??= {});
  if ('w' in next) d.w = next.w;
  if ('r' in next) (d.r ??= {})[i] = next.r;
}

// --- главный ---

const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
let install = null;
addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  install = e;
  if (ui.view === 'home') home();
});
function flag(k, v) {
  try {
    return v === undefined ? localStorage.getItem(`podhod.${k}`) : localStorage.setItem(`podhod.${k}`, v);
  } catch {
    return null;
  }
}

function note() {
  if (!standalone && !flag('hint') && (ios || install)) {
    return ios
      ? '<div class="note"><b>Сначала добавь на экран «Домой»</b>Нажми «Поделиться», потом «На экран Домой», и открывай «Подход» оттуда. Записи из браузера туда не перейдут.<div><button class="pill" data-do="hint">Понятно</button></div></div>'
      : '<div class="note"><b>Установи на телефон</b>Будет открываться как приложение и работать без интернета.<div><button class="pill" data-do="install">Установить</button><button class="pill" data-do="hint">Не сейчас</button></div></div>';
  }
  const start = first(data)?.slice(0, 10), month = shift(key(now()), -30);
  if (start && start < month && (flag('copy') || '') < month) {
    return '<div class="note"><b>Сохрани копию записей</b>Они лежат только в этом телефоне. Копия пригодится, если потеряешь или сменишь его.<div><button class="pill" data-do="copy">Сохранить копию</button></div></div>';
  }
  return '';
}

const ON = { mon: 'в понедельник', wed: 'в среду', fri: 'в пятницу' };
const trains = wd => Object.values(DAYS).some(d => d.at === wd);
/** Строка над названием: когда эта тренировка и что с ней. */
function when(list) {
  const { week, day } = ui, t = now(), here = mondayOf(t), st = status(data, week, day);
  const must = list.filter(x => !x.extra);
  if (st === 'done') return 'Сделано';
  const full = must.filter(x => x.full).length;
  if (st === 'part') return full ? `Сделано ${full} из ${must.length}` : 'Начата';
  if (day === 'extra') return 'По желанию, если ничего не пропущено';
  const date = shift(week, DAYS[day].at), diff = Math.round((new Date(date) - new Date(key(t))) / 864e5);
  if (diff === 0) return 'Сегодня';
  if (diff < 0) {
    if (week !== here || !first(data)) return 'Не записана';
    return trains(weekday(t)) ? 'Пропущена' : 'Пропущена, можно сделать сегодня';
  }
  const word = diff === 1 ? 'завтра' : diff < 7 ? ON[day] : `${ON[day]}, ${dm(date)}`;
  const next = today(data, t);
  return !trains(weekday(t)) && next.day === day && next.week === week ? `Сегодня отдых, следующая ${word}` : word[0].toUpperCase() + word.slice(1);
}

function home() {
  const { week, day } = ui, list = items(), type = planType(week, day), hero = DAYS[day].hero[type];
  const t = now(), any = first(data), play = game(data, t), done = play.quests.filter(q => q.done).length;
  paint(GROUPS[EX[hero].group]);
  // полная точка: сделана, пустая: начата или пропущена
  const mark = d => {
    const s = status(data, week, d);
    if (s === 'done') return '<i></i>';
    const past = any && week === mondayOf(t) && DAYS[d].at !== null && DAYS[d].at < weekday(t);
    return s === 'part' || past ? '<i class="hollow"></i>' : '';
  };
  const right = x => {
    const body = EX[x.id].kind === 'body';
    if (x.done && !x.full) return `${x.done} из ${x.sets}`;
    if (x.full) return icon('stop', 18);
    return body ? '' : `${kg(suggest(data, week, day, x).w)} кг`;
  };
  const plan = x => (x.done ? said(x.id, x.list.filter(Boolean)) : `${x.sets} по ${x.lo}–${x.hi}${x.extra ? ', если есть время' : ''}`);
  // полоска: по отрезку на каждое обязательное упражнение, цвет мышцы, закрашен по сделанным подходам
  const bar = list.filter(x => !x.extra).map(x => `<i style="--g:${GROUPS[EX[x.id].group].color};--d:${mix(GROUPS[EX[x.id].group].color, '#1a1a1f', 0.72)};--p:${Math.min(100, Math.round(x.done / x.sets * 100))}%"></i>`).join('');
  app.innerHTML = `<div class="home">
    <div class="glow"></div>
    <div class="bar">
      <div class="tabs" role="group" aria-label="Тренировка">${DAY_IDS.map(d => `<button data-day="${d}" aria-pressed="${d === day}" aria-label="${DAYS[d].name}: ${lower(DAYS[d].title)}">${DAYS[d].tab}${mark(d)}</button>`).join('')}</div>
      <button class="round" data-do="menu" aria-label="Записи и копия">${icon('more')}</button>
    </div>
    <button class="rank" data-do="me" aria-label="Прокачка: уровень ${play.total}, заданий выполнено ${done} из 3">${icon('rank')}<b>${play.total}</b><span>${play.quests.map(q => `<i${q.done ? ' class="on"' : ''}></i>`).join('')}</span></button>
    <div class="hero"><img src="${img(hero)}" alt=""></div>
    <div class="head">
      <p class="when">${when(list)}</p>
      <h1>${DAYS[day].title.replace(" и ", " и\u00a0")}</h1>
      <div class="week"><button data-week="-7" aria-label="Прошлая неделя">${icon('back')}</button><span>${span(week)}${day === 'extra' ? '' : `, ${TYPES[weekType(week)].name} неделя`}</span><button data-week="7" aria-label="Следующая неделя">${icon('fwd')}</button></div>
      <div class="seg" aria-hidden="true">${bar}</div>
    </div>
    ${note()}
    <ul class="list">${list.map(x => `<li><button class="item${x.full ? ' full' : ''}" data-open="${x.slot}">
      <span class="thumb" style="background:${GROUPS[EX[x.id].group].color}"><img src="${img(x.id)}" alt=""></span>
      <span><b>${name(x.id)}</b><small>${plan(x)}</small></span>
      <span class="w">${right(x)}</span></button></li>`).join('')}</ul>
  </div>
  <div class="foot"><button class="go" data-do="start">${{ none: 'Начать', part: 'Продолжить', done: 'Итог тренировки' }[status(data, week, day)]}</button></div>`;
}

// --- упражнение ---

// px на деление, рисовать каждое line-е деление, подписывать каждое mark-е
const DIAL = { bar: { px: 15, line: 1, mark: 4 }, machine: { px: 8, line: 2, mark: 10 }, db: { px: 10, line: 2, mark: 10 } };
function dialHtml(kind, max) {
  const { px, line, mark } = DIAL[kind], n = Math.round(max / TICK[kind]);
  let s = '';
  for (let i = 0; i <= n; i += line) {
    const left = `left:${i * px}px`;
    s += i % mark ? `<span class="s" style="${left}"></span>` : `<span style="${left}"></span><em style="${left}">${kg(i * TICK[kind])}</em>`;
  }
  return `<div style="width:${n * px}px"><b>${s}</b></div>`;
}

/** Строка под весом: что было в прошлый раз и какая цель сегодня. Когда всё сделано, что будет в следующий раз. */
function hintText(x, hint) {
  const body = EX[x.id].kind === 'body', up = grown(x), note = counted(x.id) && `${counted(x.id)}. `;
  if (up !== null) return body ? 'Все повторы сделаны, в следующий раз на один больше' : `Все повторы сделаны, в следующий раз <b>${kg(up)}\u00a0кг</b>`;
  if (hint.why === 'first') return body ? 'Первый раз: делай, пока останется сил ещё на 1–2 повтора' : `${note}Первый раз: выбери вес, с которым останется сил ещё на 1–2 повтора`;
  if (hint.why === 'calc') return `${note}Вес посчитан по прошлым записям, поправь, если не подходит`;
  const was = hint.prev && `В прошлый раз ${said(x.id, hint.prev)}`;
  if (hint.why === 'rest') return `${was || ''}<b class="aim">Был перерыв, начни полегче</b>`;
  const raise = hint.prev.filter(([, r]) => r < x.hi).length;
  const goal = {
    up: body ? 'Теперь на один повтор больше' : `Теперь +${kg(EX[x.id].inc)}\u00a0кг`,
    goal: raise > 1 ? 'Сегодня добавь по повтору' : 'Сегодня добавь повтор',
    even: `Сегодня все подходы с ${kg(hint.w)}\u00a0кг`,
  }[hint.why];
  return goal ? `${was}<b class="aim">${goal}</b>` : was;
}

let x, hint; // открытое упражнение и что для него предложено
const LEGS = ['quads', 'glutes', 'hamstrings', 'calves'];
const limit = e => (LEGS.includes(e.group) ? 400 : e.kind === 'db' ? 80 : 250);

function ex() {
  x = item();
  hint = suggest(data, ui.week, ui.day, x);
  const e = EX[x.id], list = items(), body = e.kind === 'body';
  paint(GROUPS[e.group]);
  app.innerHTML = `<div class="ex">
    <div class="glow"></div>
    <header><button class="round" data-do="back" aria-label="К списку">${icon('back')}</button>
      <div><h1>${name(x.id)}</h1><small>${x.extra ? 'Если есть время' : `${list.findIndex(i => i.slot === x.slot) + 1} из ${list.length - 1}`}, по ${x.lo}–${x.hi} раз</small></div>
      <button class="round" data-do="more" aria-label="Заменить, видео и другое">${icon('more')}</button></header>
    <button class="fig" data-do="move" aria-label="Показать движение"><img class="a" src="${img(x.id)}" alt=""><img class="b" src="${img(x.id, 'end')}" alt=""><span class="round play">${icon('play', 18)}</span></button>
    <div class="num"><button class="round" data-add="-1" aria-label="${body ? 'Меньше повторов' : 'Меньше вес'}">${icon('minus')}</button><p id="num" aria-live="polite"></p><button class="round" data-add="1" aria-label="${body ? 'Больше повторов' : 'Больше вес'}">${icon('plus')}</button></div>
    ${body ? '' : `<div class="scale"><i class="pin"></i><div class="dial" id="dial" tabindex="-1" aria-hidden="true">${dialHtml(e.kind, limit(e))}</div></div>`}
    <p class="prev" id="prev"></p>
    <div class="sets${x.sets > 3 ? ' many' : ''}${body ? ' body' : ''}" id="sets"></div>
    <button class="quiet" id="quiet"></button>
    <button class="go" id="go"></button>
  </div>`;
  if (!body) dial($('#dial'), e.kind);
  refresh();
  if (!still.matches) {
    const fig = $('.fig');
    Promise.all([...fig.querySelectorAll('img')].map(i => i.decode())).then(() => fig.isConnected && run(fig)).catch(() => {});
  }
  const then = next(list);
  if (then) for (const f of ['start', 'end']) new Image().src = img(then.id, f);
}

function run(fig) {
  fig.classList.remove('run');
  void fig.offsetWidth;
  fig.classList.add('run');
}

/** Следующее незаконченное: дальше по списку, потом пропущенные, в конце то, что по желанию. */
function next(list) {
  const i = list.findIndex(a => a.slot === ui.slot);
  const rest = [...list.slice(i + 1), ...list.slice(0, i)].filter(a => !a.full);
  return rest.find(a => !a.extra) || rest[0];
}

let moving = false; // шкалу двигает приложение, а не палец
function dial(el, kind) {
  const { px } = DIAL[kind], max = limit(EX[x.id]);
  let timer;
  const stop = () => { moving = false; };
  el.addEventListener('pointerdown', stop, { passive: true });
  el.addEventListener('touchstart', stop, { passive: true });
  el.addEventListener('wheel', stop, { passive: true });
  el.addEventListener('scroll', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (moving) return stop();
      const to = Math.round(el.scrollLeft / px) * px;
      if (Math.abs(el.scrollLeft - to) > 0.6) el.scrollTo({ left: to, behavior: still.matches ? 'auto' : 'smooth' });
    }, 130);
    if (moving) return;
    const w = Math.min(max, Math.max(0, Math.round(el.scrollLeft / px) * TICK[kind]));
    if (w === values(x, ui.set, hint).w) return;
    change(x, ui.set, hint, { w });
    x = item();
    refresh(false);
  }, { passive: true });
}
function aim(w) {
  const el = $('#dial'), kind = EX[x.id].kind;
  if (!el) return;
  const to = (w / TICK[kind]) * DIAL[kind].px;
  if (Math.abs(el.scrollLeft - to) < 0.6) return;
  moving = true;
  el.scrollLeft = to;
}

/** Обновляет цифры, подходы и кнопки. turn: повернуть шкалу на новый вес. */
function refresh(turn = true) {
  const body = EX[x.id].kind === 'body', v = values(x, ui.set, hint), n = $('#num');
  n.innerHTML = body ? `${v.r}<i>${times(v.r)}</i>` : `${kg(v.w)}<i>кг</i>`;
  n.classList.toggle('long', !body && kg(v.w).length > 4);
  if (turn) aim(v.w);
  $('#prev').innerHTML = hintText(x, hint);
  $('#sets').innerHTML = x.list.map((s, i) => {
    const { r } = values(x, i, hint), cls = s ? ' ok' : '', label = `Подход ${i + 1}${s ? ', сделан' : ''}`;
    const low = s && !body ? kg(s[0]) : times(r);
    if (i !== ui.set) return `<button class="tile${cls}" data-set="${i}" aria-label="${label}">${r}<small>${low}</small></button>`;
    if (body) return `<div class="tile now${cls}" role="group" aria-label="${label}">${r}<small>${low}</small></div>`;
    return `<div class="tile now${cls}" role="group" aria-label="${label}"><button data-rep="-1" aria-label="Меньше повторов">${icon('minus', 18)}</button><span>${r}<small>${low}</small></span><button data-rep="1" aria-label="Больше повторов">${icon('plus', 18)}</button></div>`;
  }).join('');
  buttons();
}

function buttons() {
  const list = items(), then = next(list), ready = list.every(a => a.full || a.extra), left = x.list.filter(s => !s).length;
  const set = (id, what, text) => {
    const b = $(id);
    b.dataset.do = what;
    b.textContent = text;
    b.style.visibility = text ? '' : 'hidden';
  };
  if (!x.list[ui.set]) {
    set('#go', 'done', 'Сделал');
    set('#quiet', 'all', left > 1 ? 'Всё по плану' : '');
    return;
  }
  if (left) set('#go', 'resume', `К подходу ${x.list.indexOf(null) + 1}`);
  else if (ready || !then) set('#go', 'fin', 'Закончить тренировку');
  else set('#go', 'next', `Дальше: ${lower(name(then.id))}`);
  if (!left && ready && then && !ui.pick) set('#quiet', 'next', `Есть время: ${lower(name(then.id))}`);
  else set('#quiet', 'undo', 'Отменить подход');
}

// --- итог ---

function fin() {
  const { week, day } = ui, s = summary(data, week, day), type = planType(week, day), hero = DAYS[day].hero[type];
  paint(GROUPS[EX[hero].group]);
  const nb = t => t.replace(/ /g, '\u00a0');
  const facts = [sets(s.sets), s.kg && (s.kg >= 1000 ? `${kg((s.kg / 1000).toFixed(1).replace('.0', ''))} т` : `${big(s.kg)} кг`), s.minutes && `${s.minutes} мин`].filter(Boolean).map(nb).join(', ');
  // на виду самый большой рекорд, остальные отмечены в списке
  const best = s.rows.filter(r => r.record).sort((a, b) => b.record.gain - a.record.gain)[0], rest = s.rows.filter(r => r !== best);
  const won = gain(data, week, day), top = won.muscles.filter(m => m.level > m.was)[0];
  const thumb = id => `<span class="thumb" style="background:${GROUPS[EX[id].group].color}"><img src="${img(id)}" alt=""></span>`;
  app.innerHTML = `<div class="home fin"><div class="glow"></div>
    <div class="hero"><img src="${img(hero)}" alt=""></div>
    <div class="head"><h1>Готово,<br>отдыхай</h1>
      <p class="sub">${DAYS[day].title.replace(' и ', ' и\u00a0')}: ${facts}${s.more ? `<br>На ${nb(big(s.more))}\u00a0кг больше, чем в прошлый раз` : ''}</p></div>
    ${top ? `<button class="lvl" data-do="me" style="${css(GROUPS[top.group])}"><span class="n">${top.level}</span><span><small>Новый уровень</small><b>${GROUPS[top.group].name}</b><small>До ${top.level + 1}-го ещё ${sets(top.left)}</small></span></button>` : ''}
    ${won.quests.length ? `<button class="lvl green" data-do="me"><span class="n">${icon('stop', 30)}</span><span><small>${won.all ? 'Все задания недели выполнены' : won.quests.length > 1 ? 'Задания недели выполнены' : 'Задание недели выполнено'}</small><b>${won.quests.map((q, i) => (i ? lower : String)(task(q).title.replace(/(\d) /, '$1\u00a0'))).join(', ')}</b></span></button>` : ''}
    ${won.thing ? `<button class="lvl grey" data-do="lifted"><span class="n">${tons(won.kg)[0]}</span><span><small>Поднято за всё время, ${tons(won.kg)[1]}</small><b>Больше, чем весит ${won.thing.name}</b></span></button>` : ''}
    <section class="mus">${won.muscles.filter(m => m !== top).map(m => muscle(m, `+${sets(m.add)}`)).join('')}</section>
    ${best ? `<section class="best"><h2>Новый рекорд</h2><div class="item">${thumb(best.id)}<span><b>${name(best.id)}</b>${best.next ? `<small>В следующий раз ${kg(best.next)}\u00a0кг</small>` : ''}</span><span class="w">${said(best.id, [best.record.set])}${EX[best.id].kind === 'body' ? ` ${times(best.record.set[1])}` : ''}</span></div></section>` : ''}
    ${rest.length ? `<section class="list"><h2><span>Сделано</span>${rest.some(r => r.next) ? '<span>В следующий раз</span>' : ''}</h2>${rest.map(r => `<div class="item">${thumb(r.id)}<span><b>${name(r.id)}</b><small>${said(r.id, r.sets)}${r.record ? '<em>рекорд</em>' : ''}</small></span><span class="w">${r.next ? `${icon('up', 17)}${kg(r.next)} кг` : ''}</span></div>`).join('')}</section>` : ''}
  </div>
  <div class="foot"><button class="go" data-do="back">На главный</button></div>`;
}

// --- прокачка ---

const sets = n => `${n} ${plural(n, 'подход', 'подхода', 'подходов')}`;
/** Поднятое: число и слово к нему. До тонны в килограммах, до десяти тонн с десятыми. */
function tons(v) {
  if (v < 1000) return [big(v), 'кг'];
  const t = Math.floor(v / 100) / 10, n = t < 10 ? t : Math.floor(t);
  return [t < 10 ? kg(n) : big(n), Number.isInteger(n) ? plural(n, 'тонна', 'тонны', 'тонн') : 'тонны'];
}
const heavy = t => `${t < 1000 ? kg(t) : big(t)}\u00a0т`;
/** Строка мышцы: название, уровень и полоска до следующего. Белый кусок полоски: прибавка за тренировку. */
function muscle(m, text = '') {
  const c = GROUPS[m.group].color, pc = v => `${Math.round(v * 1000) / 10}%`, from = m.before ?? m.part;
  return `<div class="m" style="--g:${c};--d:${mix(c, '#1a1a1f', 0.76)}"><b>${GROUPS[m.group].name}${text && `<small>${text}</small>`}${m.level > m.was ? '<em>новый уровень</em>' : ''}</b><span>${m.level}</span><i style="--p:${pc(from)}">${m.part > from ? `<u style="left:${pc(from)};width:${pc(m.part - from)}"></u>` : ''}</i></div>`;
}

/** Задание недели словами: название, как его выполнить и цвет полоски. */
function task(q) {
  const { of } = q, color = '#f5f5f7';
  if (q.kind === 'days') return { title: 'Три тренировки', how: 'В любые дни недели', color };
  if (q.kind === 'muscle') {
    const part = q.group === 'back' ? 'спину' : lower(GROUPS[q.group].name);
    const where = q.more.day === 'extra' ? 'в лёгком дне' : `${ON[q.more.day]}, если есть время`;
    return { title: `${sets(of)} на ${part}`, how: `${q.must} есть в плане, ещё ${q.more.sets} ${where}`, color: GROUPS[q.group].color };
  }
  return {
    up: { title: `${of} ${plural(of, 'прибавка', 'прибавки', 'прибавок')} веса`, how: 'Сделай в упражнении все повторы', color },
    records: { title: `${of} ${plural(of, 'рекорд', 'рекорда', 'рекордов')}`, how: 'Подход лучше всех прежних', color },
    spare: { title: `${of} ${plural(of, 'упражнение', 'упражнения', 'упражнений')} «если есть время»`, how: 'Последние в списке тренировки', color },
  }[q.kind];
}
const tasks = (list, total) => `<section class="mus tasks"><h2><span>Задания недели</span><span>${list.filter(q => q.done).length} из ${list.length}</span></h2>${list.map(q => {
  const { title, how, color } = task(q);
  return `<div class="m${q.done ? ' ok' : ''}" style="--g:${color};--d:${mix(color, '#1a1a1f', 0.8)}"><b>${title}</b><span>${q.done ? icon('stop', 18) : `${q.n} из ${q.of}`}</span><small>${how}</small><i style="--p:${Math.round(q.n / q.of * 100)}%"></i></div>`;
}).join('')}${total ? `<p>Всего выполнено: ${total}</p>` : ''}</section>`;

// какие мышцы видно на фигуре спереди, остальные есть только в списке
const FRONT = ['back', 'chest', 'shoulders', 'biceps', 'forearms', 'abs', 'quads', 'calves'];
const GREY = { color: '#5d5d6c', ink: '#fff' };
function me() {
  const g = game(data, now());
  paint(GREY);
  // мышца разгорается постепенно и горит в полную силу с 11-го уровня
  const glow = ({ level, part }) => (level ? Math.min(1, 0.3 + 0.07 * (level - 1 + part)) : 0).toFixed(2);
  const run = g.weeks || g.best;
  app.innerHTML = `<div class="home me"><div class="glow"></div>
    <div class="body"><img src="img/body/base.webp" alt="">${FRONT.map(f => `<img src="img/body/${f}.webp" alt="" style="opacity:${glow(g.muscles.find(m => m.group === f))}">`).join('')}</div>
    <header><button class="round" data-do="back" aria-label="Назад">${icon('back')}</button><h1>Прокачка</h1></header>
    <div class="top"><p><b>${g.total}</b>общий уровень</p>${run ? `<p><b>${run}</b>${plural(run, 'неделя', 'недели', 'недель')} подряд${g.weeks ? '' : ', рекорд'}</p>` : ''}</div>
    ${tasks(g.quests, stars(data))}
    ${goal(g)}
    <section class="mus">${g.muscles.map(m => muscle(m)).join('')}</section>
    <div class="note"><b>Как это считается</b>Один подход даёт мышце одно очко, вес не важен. Чем выше уровень, тем ярче она на фигуре. Неделя идёт в серию, если было хотя бы две тренировки. Новые задания приходят в понедельник.</div>
  </div>`;
}
/** Карточка с поднятым и следующей целью. На экране «Поднято» это уже не кнопка. */
function goal(g, flat = false) {
  if (!g.next) return flat ? '' : `<button class="goal" data-do="lifted" style="${css(GROUPS.quads)};--p:100%"><small>Поднято ${tons(g.kg).join('\u00a0')}</small><span><b>Все цели позади</b></span><i></i></button>`;
  const tag = flat ? 'div' : 'button', left = g.next.left, trip = g.next.trips;
  const rest = left < 1000 ? `${big(Math.ceil(left))}\u00a0кг` : heavy(left < 1e4 ? Math.ceil(left / 100) / 10 : Math.ceil(left / 1000));
  const pace = trip === 1 ? ', хватит одной тренировки' : trip && trip < 40 ? `, это примерно ${trip} ${plural(trip, 'тренировка', 'тренировки', 'тренировок')}` : '';
  return `<${tag} class="goal"${flat ? '' : ' data-do="lifted"'} style="${css(GROUPS.quads)};--p:${Math.round(g.next.part * 100)}%"><small>${flat ? 'Следующая цель' : `Поднято ${tons(g.kg).join('\u00a0')}, дальше`}</small><span><b>${g.next.name[0].toUpperCase() + g.next.name.slice(1)}</b>${heavy(g.next.t)}</span><i></i>${flat ? `<small>Осталось ${rest}${pace}</small>` : ''}</${tag}>`;
}
function lifted() {
  const g = game(data, now()), [n, word] = tons(g.kg), last = g.things[0];
  paint(GROUPS.quads);
  app.innerHTML = `<div class="home fin lifted"><div class="glow"></div>
    <header><button class="round" data-do="back" aria-label="Назад">${icon('back')}</button><h1>Поднято</h1></header>
    <div class="hero"><img src="${img('leg-press')}" alt=""></div>
    <div class="head"><p class="ton"><b>${n}</b>${word}</p><p class="sub">${last ? `Это больше, чем весит ${last.name}` : 'Здесь складывается всё, что ты поднял'}</p></div>
    ${goal(g, true)}
    ${g.things.length ? `<section class="list">${g.things.map(t => `<div class="row"><b>${t.name[0].toUpperCase() + t.name.slice(1)}<small>${dm(t.day)}</small></b>${heavy(t.t)}</div>`).join('')}</section>` : ''}
  </div>`;
}

// --- шторки ---

function drawer(html) {
  sheet.innerHTML = `<div class="in">${html}<button class="go" data-do="close">Закрыть</button></div>`;
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
}
const act = (what, ic, title, sub, off = false) => `<button class="act" data-do="${what}"${off ? ' disabled' : ''}>${icon(ic, 22)}<span>${title}<small>${sub}</small></span></button>`;

function more() {
  const q = encodeURIComponent(`${FIND[x.id] || EX[x.id].name} техника`);
  drawer(`<h2 id="sheet-title">${name(x.id)}</h2>${counted(x.id) ? `<p>${counted(x.id)}.</p>` : ''}
    ${act('swap', 'swap', 'Заменить упражнение', x.done ? 'Сначала отмени сделанные подходы' : 'На другое для той же мышцы', x.done > 0)}
    <a class="act" href="https://www.youtube.com/results?search_query=${q}" target="_blank" rel="noopener noreferrer">${icon('video', 22)}<span>Видео с техникой<small>Откроется поиск на YouTube, нужен интернет</small></span></a>
    ${x.extra ? '' : act('later', 'later', 'Сделать позже', 'Если занято: упражнение уйдёт в конец списка', x.full)}
    ${act('stop', 'stop', 'Закончить тренировку', 'Несделанное останется пустым', !items().some(i => i.done))}`);
}
function swap() {
  const plan = DAYS[ui.day][x.type][x.slot].id;
  const pick = (what, text) => `<button data-do="${what}" aria-pressed="${ui.once === (what === 'once')}">${text}</button>`;
  drawer(`<h2 id="sheet-title">Чем заменить</h2>
    <div class="tabs pair" role="group" aria-label="На сколько заменить">${pick('once', 'Только в этот раз')}${pick('always', 'Всегда')}</div>
    ${options(items(), x).map(id => `<button class="item" data-swap="${id}"><span class="thumb" style="background:${GROUPS[EX[id].group].color}"><img src="${img(id)}" alt=""></span><span><b>${name(id)}</b>${id === plan ? '<small>Так в плане</small>' : ''}</span></button>`).join('')}`);
}
function menu() {
  const n = Object.keys(data.sessions).filter(k => status(data, ...k.split('/')) !== 'none').length, copy = flag('copy');
  drawer(`<h2 id="sheet-title">Записи</h2>
    <p>${n ? `В этом телефоне ${n} ${plural(n, 'тренировка', 'тренировки', 'тренировок')}. ` : 'Пока пусто. '}Записи хранятся только здесь и никуда не отправляются.</p>
    ${act('copy', 'save', 'Сохранить копию', copy ? `Последняя от ${dm(copy)}` : 'Файл, из которого всё можно вернуть', !n)}
    ${act('load', 'load', 'Загрузить копию', 'Добавится к тому, что уже есть')}
    ${standalone ? '' : act('howto', 'home', 'Поставить на телефон', 'Чтобы открывалось как приложение')}`);
}
function howto() {
  drawer(`<h2 id="sheet-title">Поставить на телефон</h2>
    <p><b>iPhone.</b> Открой эту страницу в Safari, нажми «Поделиться», потом «На экран Домой». Сделай это до первых записей: из Safari они в приложение не перейдут.</p>
    <p><b>Android.</b> Открой в Chrome, нажми три точки и «Установить приложение» или «Добавить на главный экран».</p>
    <p>После этого «Подход» работает и без интернета.</p>`);
}

async function saveCopy() {
  const day = key(now()), file = copyFile(day);
  let shared = false;
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      shared = true;
    } catch (e) {
      if (e.name === 'AbortError') return;
    }
  }
  if (!shared) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }
  flag('copy', day);
  if (sheet.open) sheet.close();
  if (ui.view === 'home') home();
  toast(shared ? 'Копия сохранена' : `Копия в загрузках: ${file.name}`);
}
function pickCopy() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json,application/json';
  input.hidden = true;
  input.onchange = async () => {
    try {
      const n = await loadCopy(input.files[0]);
      sheet.close();
      goHome(today(data, now()));
      toast(n ? `Добавлено: ${n} ${plural(n, 'тренировка', 'тренировки', 'тренировок')}` : 'Всё из копии уже есть в телефоне');
    } catch {
      sheet.close();
      toast('Это не похоже на копию «Подхода»');
    }
    input.remove();
  };
  document.body.append(input); // без этого iPhone может потерять выбранный файл
  input.click();
}

// --- нажатия ---

const tick = () => navigator.vibrate?.(12);
let bulk; // что записало последнее «Всё по плану»
const DO = {
  start() {
    const list = items();
    if (status(data, ui.week, ui.day) === 'done') return show('fin');
    open((list.find(a => !a.full && !a.extra) || list[0]).slot);
  },
  menu, more, howto,
  swap() {
    ui.once = true;
    swap();
  },
  once() {
    ui.once = true;
    swap();
  },
  always() {
    ui.once = false;
    swap();
  },
  back: () => history.back(),
  me: () => show('me'),
  lifted: () => show('lifted'),
  move() {
    const fig = $('.fig');
    if (still.matches) fig.classList.toggle('show');
    else run(fig);
  },
  done() {
    const v = values(x, ui.set, hint);
    put(x, ui.set, [v.w, v.r]);
    keep();
    tick();
    x = item();
    const i = x.list.indexOf(null);
    if (i >= 0) ui.set = i;
    ui.pick = false;
    refresh();
  },
  all() {
    const todo = x.list.map((s, i) => [i, values(x, i, hint)]).filter(([i]) => !x.list[i]), { from, to } = session();
    bulk = { sets: todo.map(([i]) => i), set: ui.set, draft: structuredClone(ui.draft[draftKey(x)]), from, to };
    for (const [i, v] of todo) put(x, i, [v.w, v.r]);
    keep();
    tick();
    x = item();
    ui.set = x.list.length - 1;
    ui.pick = false;
    refresh();
    toast(`Записано: ${todo.length} ${plural(todo.length, 'подход', 'подхода', 'подходов')}`, true);
  },
  /** Отменяет последнее «Всё по плану» целиком: подходы, выбранный вес и время остаются как до нажатия. */
  unall() {
    for (const i of bulk.sets) put(x, i, null);
    const s = session();
    for (const k of ['from', 'to']) if (bulk[k]) s[k] = bulk[k]; else delete s[k];
    if (bulk.draft) ui.draft[draftKey(x)] = bulk.draft;
    keep();
    x = item();
    ui.set = bulk.set;
    refresh();
    hush();
  },
  undo() {
    const [w, r] = x.list[ui.set];
    put(x, ui.set, null);
    delete session().end;
    keep();
    x = item();
    change(x, ui.set, hint, { w, r });
    refresh();
  },
  resume() {
    ui.set = x.list.indexOf(null);
    ui.pick = false;
    refresh();
  },
  next: () => open(next(items()).slot, 'replace'),
  fin: () => show('fin', {}, 'replace'),
  stop() {
    sheet.close();
    session().end = true;
    keep();
    show('fin', {}, 'replace');
  },
  later() {
    const list = items(), tail = DAYS[ui.day][x.type].length - 1, then = next(list);
    const order = list.map(a => a.slot).filter(a => a !== x.slot);
    order.splice(order.indexOf(tail), 0, x.slot);
    session().order = order;
    keep();
    sheet.close();
    open(then.slot, 'replace');
    toast('Перенесено в конец списка');
  },
  copy: saveCopy,
  load: pickCopy,
  close: () => sheet.close(),
  hint() {
    flag('hint', '1');
    home();
  },
  async install() {
    install.prompt();
    const { outcome } = await install.userChoice;
    install = null;
    if (outcome === 'accepted') flag('hint', '1');
    home();
  },
};

function setSwap(id) {
  const k = `${ui.day}.${x.type}.${x.slot}`, plan = DAYS[ui.day][x.type][x.slot].id, s = session();
  if (ui.once) {
    if (id === (data.swaps[k] || plan)) delete s.swaps?.[x.slot];
    else (s.swaps ??= {})[x.slot] = id;
  } else {
    if (id === plan) delete data.swaps[k];
    else data.swaps[k] = id;
    delete s.swaps?.[x.slot];
  }
  keep();
  sheet.close();
  open(x.slot, 'replace');
}
function add(by, reps) {
  const v = values(x, ui.set, hint), e = EX[x.id];
  if (reps || e.kind === 'body') change(x, ui.set, hint, { r: Math.min(99, Math.max(1, v.r + by)) });
  else {
    // с промежуточного веса шаг ведёт на ровный: 41 → 42,5
    const s = step(x.id), n = v.w / s;
    change(x, ui.set, hint, { w: Math.min(limit(e), Math.max(0, (by > 0 ? Math.floor(n + 1e-6) + 1 : Math.ceil(n - 1e-6) - 1) * s)) });
  }
  x = item();
  refresh();
}

document.addEventListener('click', e => {
  if (e.target === sheet) return sheet.close(); // мимо шторки
  const d = e.target.closest('button')?.dataset;
  if (!d) return;
  if ($('#toast').matches('.undo') && d.do !== 'unall') hush(); // дальше отменять уже нечего
  if (d.do) DO[d.do]();
  else if (d.day) show('home', { day: d.day }, 'replace');
  else if (d.week) show('home', { week: shift(ui.week, +d.week) }, 'replace');
  else if (d.open) open(+d.open);
  else if (d.swap) setSwap(d.swap);
  else if (d.add) add(+d.add, false);
  else if (d.rep) add(+d.rep, true);
  else if (d.set) {
    ui.set = +d.set;
    ui.pick = true;
    refresh();
  }
});
addEventListener('podhod:data', () => show(ui.view, {}, 'keep'));

// приложение висит в памяти днями: если вернулись уже в другой день, показать его тренировку
let seen = key(now());
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || key(now()) === seen) return;
  seen = key(now());
  if (ui.view === 'home') goHome(today(data, now()));
});

goHome(today(data, now()));
if ('serviceWorker' in navigator && (!local || param.has('sw'))) {
  const sw = navigator.serviceWorker, fill = () => sw.controller?.postMessage('fill');
  sw.addEventListener('controllerchange', fill);
  // связь могла оборваться на первом же запросе
  const setup = left => sw.register('sw.js').then(fill).catch(() => left && setTimeout(setup, 5000, left - 1));
  setup(5);
}
