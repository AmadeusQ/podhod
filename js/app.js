// Экраны: главный, упражнение, итог, прокачка, рост веса и шторки. Данные и правила лежат в plan.js и logic.js.
import { DAYS, DAY_IDS, EX, FIND, GROUPS, TIPS, TYPES, counted } from './plan.js';
import { beats, first, gain, game, grew, grown, growth, key, mondayOf, options, planType, shift, sid, stars, status, step, suggest, summary, today, weekType, weekday, workout } from './logic.js';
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
/** Подходы строкой: 62,5 кг × 10, 10, 9; вес повторяется, только если он сменился. */
function said(id, sets) {
  let last = null;
  return sets.map(([w, r]) => {
    const t = EX[id].kind === 'body' || w === last ? r : `${kg(w)}\u00a0кг × ${r}`;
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
  later: '<circle cx="10" cy="10" r="7.2"/><path d="M10 5.8V10l2.6 1.9"/>',
  week: '<rect x="3" y="4.5" width="14" height="12.5" rx="3"/><path d="M3 9h14M7 2.8v3M13 2.8v3"/>',
  close: '<path d="m5 5 10 10M15 5 5 15"/>',
  flag: '<path d="M5 17V3.500M5 4h10l-2.500 3.500L15 11H5"/>',
  up: '<path d="M10 16V5M5.500 9.500 10 5l4.500 4.500"/>',
  rank: '<path d="m4.500 9.500 5.500-5 5.500 5M4.500 15.500l5.500-5 5.500 5"/>',
  stop: '<path d="m4 10.500 4 4 8-9"/>',
  save: '<path d="M10 3v10M6 9.500l4 4 4-4M3.500 13v3.500h13V13"/>',
  load: '<path d="M10 13.500v-10M6 7l4-4 4 4M3.500 13v3.500h13V13"/>',
  chart: '<path d="M3 16.500h14M4 12l4-4 3 2.500 5.500-6M12.500 4.500h4v4"/>',
  home: '<path d="M3.500 9 10 3.500 16.500 9v7.500h-13z"/>',
  turn: '<path d="M6.500 12C4.400 11.400 3 10.300 3 9c0-2.200 3.100-4 7-4s7 1.800 7 4-3.100 4-7 4H9.500M12 10.500 9.500 13l2.500 2.500"/>',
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
/** Короткое сообщение снизу. undo: с кнопкой «Отменить», тогда оно встаёт на фигуру и ничего не закрывает. */
function toast(text, undo = false) {
  const t = $('#toast');
  t.textContent = text;
  if (undo) t.insertAdjacentHTML('beforeend', '<button data-do="unall">Отменить</button>');
  t.style.bottom = undo ? `${innerHeight - $('#now').getBoundingClientRect().top + 10}px` : '';
  t.classList.toggle('undo', undo);
  t.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hush, undo ? 7000 : 3400);
}
const hush = () => $('#toast').classList.remove('on', 'undo');

// --- где мы. Под упражнением и итогом в истории всегда лежит главный, туда и ведёт «назад» ---

// pick: открыт уже записанный подход, weeks: на главном видно листание недель
const ui = { view: 'home', week: '', day: '', slot: 0, set: 0, id: '', pick: false, rear: false, weeks: false, once: true, draft: {} };
const items = () => workout(data, ui.week, ui.day);
const item = () => items().find(x => x.slot === ui.slot);

function show(view, change = {}, how = 'push') {
  const state = { view, week: change.week ?? ui.week, day: change.day ?? ui.day, slot: change.slot ?? ui.slot, id: change.id ?? ui.id };
  const draw = () => {
    Object.assign(ui, { view, pick: false }, change);
    ({ home, ex, fin, me, lifted, grows, grow })[view]();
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
const goHome = ({ week, day }) => show('home', { week, day, weeks: false }, 'replace');

addEventListener('popstate', e => {
  if ($('#toast').matches('.undo')) hush();
  if (sheet.open) sheet.close();
  const { view = 'home', week = ui.week, day = ui.day, slot = 0, id = ui.id } = e.state || {};
  show(view, { week, day, slot, id, set: firstOpen(week, day, slot) }, 'none');
});

// --- запись ---

const session = () => (data.sessions[sid(ui.week, ui.day)] ??= { slots: {} });
const draftKey = x => `${sid(ui.week, ui.day)}.${x.slot}.${x.id}`;

let asked = false;
function keep() {
  const k = sid(ui.week, ui.day), s = data.sessions[k];
  if (s) {
    for (const [i, slot] of Object.entries(s.slots)) if (!slot.sets.some(v => v !== null)) delete s.slots[i];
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
      : `<div class="note slim"><button data-do="install">${icon('home', 21)}<span><b>Установить на телефон</b>Будет работать без интернета</span></button><button class="x" data-do="hint" aria-label="Не сейчас">${icon('close', 18)}</button></div>`;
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
    if (x.done && !x.full) return `${x.done} из ${x.sets}`;
    if (x.full) return icon('stop', 18);
    return EX[x.id].kind === 'body' ? '' : `<b>${kg(suggest(data, week, day, x).w)}</b> кг`;
  };
  const plan = x => (x.done ? said(x.id, x.list.filter(Boolean)) : x.skip ? 'Пропущено' : `${sets(x.sets)} по ${x.lo}–${x.hi} раз${x.extra ? ', если\u00a0есть время' : ''}`);
  const kind = weekType(week);
  const line = ui.weeks
    ? `<div class="week"><button data-week="-7" aria-label="Прошлая неделя">${icon('back')}</button><span>${span(week)}${day === 'extra' ? '' : `, ${TYPES[kind].name} неделя`}</span><button data-week="7" aria-label="Следующая неделя">${icon('fwd')}</button></div>`
    : `<p class="why">${day === 'extra' ? 'Одинаковый каждую неделю' : `${TYPES[kind].full}: ${TYPES[kind].tip}`}</p>`;
  app.innerHTML = `<div class="home main">
    <div class="glow"></div>
    <div class="bar">
      <div class="tabs" role="group" aria-label="Тренировка">${DAY_IDS.map(d => `<button data-day="${d}" aria-pressed="${d === day}" aria-label="${DAYS[d].name}: ${lower(DAYS[d].title)}">${DAYS[d].tab}${mark(d)}</button>`).join('')}</div>
      <button class="round" data-do="menu" aria-label="Другие недели и копия записей">${icon('more')}</button>
    </div>
    <div class="top"><img src="${img(hero)}" alt=""><div><p class="when">${when(list)}</p><h1>${DAYS[day].title.replace(' и ', ' <br>и\u00a0').replace(/^(\S+) (\S+)$/, '$1 <br>$2')}</h1></div></div>
    ${line}
    <button class="rank" data-do="me">${icon('rank')}<b>Уровень ${play.total}</b><span>Задания ${done} из 3</span>${icon('fwd', 18)}</button>
    ${note()}
    <ul class="list">${list.map(x => `<li><button class="item${x.full ? ' full' : ''}" data-open="${x.slot}">
      <span class="thumb" style="background:${GROUPS[EX[x.id].group].color}"><img src="${img(x.id)}" alt=""></span>
      <span><b>${name(x.id)}</b><small>${plan(x)}</small></span>
      <span class="w">${right(x)}</span></button></li>`).join('')}</ul>
  </div>
  <div class="foot"><button class="go" data-do="start">${{ none: 'Начать тренировку', part: 'Продолжить', done: 'Итог тренировки' }[status(data, week, day)]}</button></div>`;
}

// --- упражнение ---

/** Что сделать в этом подходе: сколько раз, сколько было в прошлый раз и какая цель сегодня. */
function hintText(i) {
  if (x.list[i] === 0) return 'Подход пропущен. Если всё-таки сделал, запиши его';
  if (x.list[i]) return 'Подход записан, можно исправить';
  const body = EX[x.id].kind === 'body', { w } = values(x, i, hint), need = `Нужно ${x.lo}–${x.hi} раз`;
  if (hint.why === 'first') return `${need}. ${body ? 'Делай, пока останется' : 'Возьми вес, с которым останется'} сил ещё на 1–2 повтора`;
  if (hint.why === 'calc') return `${need}. Вес примерный, поправь, если не подходит`;
  const was = hint.prev?.[i] || hint.prev?.at(-1), more = was && hint.reps[i] > was[1] && was[0] === hint.w;
  const line = was ? `${need}, ${body || was[0] === w ? `в прошлый раз было ${was[1]}` : `было ${said(x.id, [was]).replace(/ /g, '\u00a0')}`}` : need;
  const goal = {
    rest: 'Был перерыв, начни полегче',
    up: body ? 'Сегодня на повтор больше' : `Сегодня вес больше на ${kg(EX[x.id].inc)}\u00a0кг`,
    goal: more && 'Сегодня добавь повтор',
    even: `Сегодня все подходы с ${kg(hint.w)}\u00a0кг`,
  }[hint.why];
  return goal ? `${line}<b>${goal}</b>` : line;
}
/** Что именно считать весом, коротко: подпись над числом. */
const weight = id => ({ db: 'Вес гантели', bar: counted(id)?.includes('гриф') ? 'Вес с грифом' : 'Вес блинов' })[EX[id].kind] || 'Вес';

let x, hint; // открытое упражнение и что для него предложено
const LEGS = ['quads', 'glutes', 'hamstrings', 'calves'];
const limit = e => (LEGS.includes(e.group) ? 400 : e.kind === 'db' ? 80 : 250);

function ex() {
  x = item();
  hint = suggest(data, ui.week, ui.day, x);
  const e = EX[x.id], list = items(), body = e.kind === 'body', then = next(list);
  paint(GROUPS[e.group]);
  // число можно вписать: ширину поля держит такой же невидимый текст под ним
  const card = (id, what, label, unit) => `<div><small>${label}</small><p><span class="n"><b></b><input id="${id}" inputmode="${id === 'kg' ? 'decimal' : 'numeric'}" enterkeyhint="done" autocomplete="off" maxlength="6" aria-label="${label}"></span><i>${unit}</i></p>
    <span><button data-${what}="-1" aria-label="${label}: меньше">${icon('minus', 22)}</button><button data-${what}="1" aria-label="${label}: больше">${icon('plus', 22)}</button></span></div>`;
  app.innerHTML = `<div class="ex">
    <div class="glow"></div>
    <header><button class="round" data-do="back" aria-label="К списку">${icon('back')}</button>
      <div><h1>${name(x.id)}</h1><small>${x.extra ? 'Если есть время' : `Упражнение ${list.findIndex(i => i.slot === x.slot) + 1} из ${list.length - 1}`}</small></div>
      <button class="round" data-do="more" aria-label="Записать всё сразу или закончить тренировку">${icon('more')}</button></header>
    <button class="fig" data-do="move" aria-label="Показать движение"><img class="a" src="${img(x.id)}" alt=""><img class="b" src="${img(x.id, 'end')}" alt=""></button>
    <div class="tools"><button data-do="tech">${icon('play', 17)}Техника</button><button data-do="swap">${icon('swap', 19)}Заменить</button>${x.extra || !then || then.extra ? '' : `<button data-do="later">${icon('later', 18)}Занято</button>`}</div>
    <div class="now"><h2 id="now" aria-live="polite"></h2><div class="chips" id="sets"></div></div>
    <p class="hint" id="prev"></p>
    <div class="two">${body ? '' : card('kg', 'add', weight(x.id), 'кг')}${card('reps', 'rep', 'Повторы', '')}</div>
    <div class="rows" id="rows"></div>
    <p class="won" id="won"></p>
    <button class="quiet" id="quiet"></button>
    <button class="go" id="go"></button>
  </div>`;
  refresh();
  if (!still.matches) {
    const fig = $('.fig');
    Promise.all([...fig.querySelectorAll('img')].map(i => i.decode())).then(() => fig.isConnected && run(fig)).catch(() => {});
  }
  if (then) for (const f of ['start', 'end']) new Image().src = img(then.id, f);
}

function run(fig) {
  fig.classList.remove('run');
  void fig.offsetWidth;
  fig.classList.add('run');
}

/** Рекорд: фон вспыхивает, на фигуре появляется подход. Сама исчезает и ничего не закрывает. */
function cheer(set) {
  const fig = $('.fig'), glow = $('.ex .glow');
  $('.rec')?.remove();
  fig.insertAdjacentHTML('afterend', `<p class="rec" role="status"><small>Новый рекорд</small>${said(x.id, [set])}${EX[x.id].kind === 'body' ? ` ${times(set[1])}` : ''}</p>`);
  const box = fig.getBoundingClientRect(), rec = $('.rec');
  rec.style.top = `${box.bottom - $('.ex').getBoundingClientRect().top - rec.offsetHeight - 6}px`;
  rec.addEventListener('animationend', () => rec.remove());
  glow.classList.remove('flash');
  void glow.offsetWidth;
  glow.classList.add('flash');
}

/** Следующее незаконченное: дальше по списку, потом пропущенные, в конце то, что по желанию. */
function next(list) {
  const i = list.findIndex(a => a.slot === ui.slot);
  const rest = [...list.slice(i + 1), ...list.slice(0, i)].filter(a => !a.full);
  return rest.find(a => !a.extra) || rest[0];
}

/** Показывает нужный подход, а когда записаны все, их список. */
function refresh() {
  const body = EX[x.id].kind === 'body', all = x.list.every(s => s !== null) && !ui.pick, v = values(x, ui.set, hint);
  $('.ex').classList.toggle('all', all);
  $('#now').textContent = all ? 'Всё сделано' : `Подход ${ui.set + 1} из ${x.list.length}`;
  $('#sets').innerHTML = x.list.map((s, i) => `<button data-set="${i}" class="${s ? 'ok' : s === 0 ? 'skip' : ''}${i === ui.set && !all ? ' on' : ''}" aria-label="Подход ${i + 1}${s ? `, записан: ${said(x.id, [s])}` : s === 0 ? ', пропущен' : ''}">${s ? icon('stop', 17) : i + 1}</button>`).join('');
  $('#prev').innerHTML = hintText(ui.set);
  for (const [id, n] of [['#kg', v.w], ['#reps', v.r]]) {
    const field = $(id);
    if (!field) continue;
    if (field !== document.activeElement) field.value = kg(n);
    fit(field);
  }
  $('#reps').closest('p').querySelector('i').textContent = times(v.r);
  const up = grown(x);
  $('#rows').innerHTML = all ? x.list.map((s, i) => `<button data-set="${i}"><span>Подход ${i + 1}</span><b${s ? '' : ' class="off"'}>${s ? `${said(x.id, [s])}${body ? ` ${times(s[1])}` : ''}` : 'Пропущен'}</b><small>Изменить</small></button>`).join('') : '';
  $('#won').innerHTML = !all || up === null ? '' : body ? 'Все повторы сделаны, в\u00a0следующий раз на\u00a0один больше' : `Все повторы сделаны, в\u00a0следующий раз <b>${kg(up)}\u00a0кг</b>`;
  buttons(all);
}
function fit(field) {
  field.previousElementSibling.textContent = field.value || '0';
  field.closest('p').classList.toggle('long', field.value.length > 4);
}

function buttons(all) {
  const list = items(), then = next(list), ready = list.every(a => a.full || a.extra);
  const set = (id, what, text) => {
    const b = $(id);
    b.dataset.do = what;
    b.textContent = text;
    b.hidden = !text;
  };
  if (!all) {
    const s = x.list[ui.set];
    set('#go', s ? 'ok' : 'done', s ? 'Готово' : `Записать подход ${ui.set + 1}`);
    if (s === 0) set('#quiet', 'undo', 'Не пропускать');
    else set('#quiet', s ? 'undo' : 'skip', s ? 'Стереть этот подход' : 'Пропустить подход');
    return;
  }
  if (ready || !then) set('#go', 'fin', 'Закончить тренировку');
  else set('#go', 'next', `Дальше: ${lower(name(then.id))}`);
  set('#quiet', 'next', ready && then ? `Есть время: ${lower(name(then.id))}` : '');
}

// --- итог ---

function fin() {
  const { week, day } = ui, s = summary(data, week, day), type = planType(week, day), hero = DAYS[day].hero[type];
  paint(GROUPS[EX[hero].group]);
  const nb = t => t.replace(/ /g, '\u00a0');
  // тонны вниз, как и в «Поднято»: после первой тренировки это одно и то же число
  const facts = [sets(s.sets), s.kg && (s.kg >= 1000 ? `${kg(Math.floor(s.kg / 100) / 10)} т` : `${big(s.kg)} кг`), s.minutes && `${s.minutes} мин`].filter(Boolean).map(nb).join(', ');
  // на виду самый большой рекорд, остальные отмечены в списке
  const best = s.rows.filter(r => r.record).sort((a, b) => b.record.gain - a.record.gain)[0], rest = s.rows.filter(r => r !== best);
  const won = gain(data, week, day), top = won.muscles.filter(m => m.level > m.was)[0];
  const thumb = id => `<span class="thumb" style="background:${GROUPS[EX[id].group].color}"><img src="${img(id)}" alt=""></span>`;
  app.innerHTML = `<div class="home fin"><div class="glow"></div>
    ${trained(won.muscles) || `<div class="hero"><img src="${img(hero)}" alt=""></div>`}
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

// какие мышцы видно на фигуре спереди и сзади; широчайшую спереди видно только с краю
const FRONT = ['back', 'chest', 'shoulders', 'biceps', 'forearms', 'abs', 'quads', 'calves'];
const REAR = ['back', 'lowback', 'shoulders', 'triceps', 'forearms', 'glutes', 'hamstrings', 'calves'];
/** Фигура: тело и слои мышц. style: вид слоя по группе и её номеру, null слой не нужен. */
const man = (rear, style) => `<div class="man"><img src="img/body/${rear ? 'rear-' : ''}base.webp" alt="">${(rear ? REAR : FRONT).map((f, i) => [f, style(f, i)]).filter(([, s]) => s).map(([f, s]) => `<img class="on" src="img/body/${rear ? 'rear-' : ''}${f}.webp" alt="" style="${s}">`).join('')}</div>`;

/**
 * Фигура, на которой горят мышцы этой тренировки. Если работали ноги, видна целиком с двух сторон,
 * иначе крупно по пояс с той стороны, где видно больше сделанных подходов.
 */
function trained(muscles) {
  if (!muscles.length) return '';
  const side = rear => man(rear, (f, i) => muscles.some(m => m.group === f) && `--i:${i}`);
  if (muscles.some(m => LEGS.includes(m.group))) return `<div class="hero lit legs">${side(false)}${side(true)}</div>`;
  const seen = list => muscles.reduce((n, m) => n + (list.includes(m.group) ? m.add : 0), 0);
  return `<div class="hero lit">${side(seen(REAR) > seen(FRONT.slice(1)))}</div>`;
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

const GREY = { color: '#5d5d6c', ink: '#fff' };
function me() {
  const g = game(data, now());
  paint(GREY);
  // мышца разгорается постепенно и горит в полную силу с 11-го уровня
  const glow = ({ level, part }) => (level ? Math.min(1, 0.3 + 0.07 * (level - 1 + part)) : 0).toFixed(2);
  const run = g.weeks || g.best;
  app.innerHTML = `<div class="home me"><div class="glow"></div>
    <div class="body${ui.rear ? ' rear' : ''}" data-do="turn">${[false, true].map(rear => man(rear, f => `opacity:${glow(g.muscles.find(m => m.group === f))}`)).join('')}</div>
    <header><button class="round" data-do="back" aria-label="Назад">${icon('back')}</button><h1>Прокачка</h1><button class="turn" data-do="turn">${icon('turn')}<span>${ui.rear ? 'Спереди' : 'Сзади'}</span></button></header>
    <div class="top"><p><b>${g.total}</b>общий уровень</p>${run ? `<p><b>${run}</b>${plural(run, 'неделя', 'недели', 'недель')} подряд${g.weeks ? '' : ', рекорд'}</p>` : ''}</div>
    ${tasks(g.quests, stars(data))}
    ${risen()}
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

// --- рост веса ---

const dmy = k => `${dm(k)}${k.slice(0, 4) === key(now()).slice(0, 4) ? '' : ` ${k.slice(0, 4)}`}`;
const minus = v => `${v < 0 ? '−' : ''}${kg(Math.abs(v))}`;
const plus = v => `${v > 0 ? '+' : ''}${minus(v)}`;
const unit = (id, v) => (EX[id].kind === 'body' ? times(v) : 'кг');
/** Вес не изменился: сколько прибавилось повторов за тренировку. */
const same = l => (l.reps ? `+${l.reps} ${plural(l.reps, 'повтор', 'повтора', 'повторов')}` : 'без изменений');
/** В скольких упражнениях есть прибавка, в весе или в повторах с тем же весом, и сколько из них уже можно сравнить. */
function score(list) {
  const pairs = list.filter(g => g.up !== null);
  return { up: pairs.filter(g => g.up > 0 || g.main.reps).length, of: pairs.length };
}
/** Карточка на экране «Прокачка», ведёт к списку упражнений. */
function risen() {
  const list = grew(data), { up, of } = score(list);
  if (!list.length) return '';
  return `<button class="rise" data-do="grows">${icon('chart', 24)}<span><b>Рост веса</b><small>${of ? `Прибавка в ${up} из ${of} ${plural(of, 'упражнения', 'упражнений', 'упражнений')}` : 'По каждому упражнению'}</small></span>${icon('fwd', 18)}</button>`;
}

/** Точки линии на поле w × h: по ширине время, по высоте вес. */
function place(list, w, h, [t0, t1], [lo, hi]) {
  return list.map(p => [t1 > t0 ? (p.t - t0) / (t1 - t0) * w : w, h - (p.v - lo) / (hi - lo || 1) * h]);
}
const ends = (list, of) => [Math.min(...list.map(of)), Math.max(...list.map(of))];
const path = at => at.map(([a, b], i) => `${i ? 'L' : 'M'}${a.toFixed(1)} ${b.toFixed(1)}`).join('');

function grows() {
  const list = grew(data), { up, of } = score(list);
  paint(GREY);
  const mini = ({ main: { list: all }, id, up }) => {
    const [a, b] = ends(all, p => p.v), at = place(all, 58, 18, ends(all, p => p.t), a === b ? [a - 1, b + 1] : [a, b]);
    return `<svg class="mini" width="66" height="26" viewBox="-4 -4 66 26" aria-hidden="true" style="color:${up > 0 ? GROUPS[EX[id].group].color : '#85858f'}"><path d="${path(at)}"/><circle cx="${at.at(-1)[0].toFixed(1)}" cy="${at.at(-1)[1].toFixed(1)}" r="3.500"/></svg>`;
  };
  const row = g => {
    const all = g.main.list, was = all[0].v, is = all.at(-1).v;
    const line = g.up ? `${kg(was)} → ${kg(is)} ${unit(g.id, is)}` : `${kg(is)} ${unit(g.id, is)}${g.up === 0 ? `, ${same(g.main)}` : ''}`;
    return `<button class="item" data-grow="${g.id}"><span class="thumb" style="background:${GROUPS[EX[g.id].group].color}"><img src="${img(g.id)}" alt=""></span><span><b>${name(g.id)}</b><small>${line}</small></span><span class="w">${g.up === null ? icon('fwd', 18) : `${mini(g)}${g.up ? `<b class="${g.up > 0 ? 'up' : ''}">${plus(g.up)}</b>` : ''}`}</span></button>`;
  };
  app.innerHTML = `<div class="home grows"><div class="glow"></div>
    <header><button class="round" data-do="back" aria-label="Назад">${icon('back')}</button><h1>Рост веса</h1></header>
    ${of ? `<p class="sum"><b>${up}</b>из ${of} ${plural(of, 'упражнения', 'упражнений', 'упражнений')} с\u00a0прибавкой</p>` : `<p class="sum text">${list.length ? 'Сравнение появится, когда упражнение повторится. Объёмные и силовые недели сравниваются отдельно.' : 'Здесь появится каждое упражнение, которое ты запишешь'}</p>`}
    ${list.length ? `<section class="list">${list.map(row).join('')}</section>` : ''}
  </div>`;
}

/** Ровные деления для оси: не больше пяти линий. */
function scale(all) {
  const [lo, hi] = ends(all, v => v), s = (all.every(Number.isInteger) ? [1, 2, 5, 10, 20, 50, 100] : [2.5, 5, 10, 25, 50, 100]).find(v => Math.ceil(hi / v) - Math.floor(lo / v) <= 4) || 200;
  let a = Math.floor(lo / s), b = Math.ceil(hi / s);
  if (b - a < 2) [a, b] = [Math.max(0, a - 1), b + 1];
  return Array.from({ length: b - a + 1 }, (_, i) => +((a + i) * s).toFixed(2));
}
// первая линия цвета мышцы, остальные спокойные и с пустыми точками, чтобы отличались не только цветом
const tone = i => ['var(--c)', '#a3a3ad', '#f5f5f7'][i];
let dots = []; // точки открытого графика: где стоят и какая это запись

function chart(g) {
  const all = g.lines.flatMap(l => l.list), time = ends(all, p => p.t), marks = scale(all.map(p => p.v)), body = EX[g.id].kind === 'body';
  const W = Math.min(app.clientWidth, 480) - 24 - 32, H = 150, L = Math.max(...marks.map(v => kg(v).length)) > 4 ? 48 : 36, R = 16 + 10 * Math.max(...g.lines.map(l => kg(l.list.at(-1).v).length)), T = 10;
  const y = v => T + H - (v - marks[0]) / (marks.at(-1) - marks[0]) * H;
  dots = [];
  // подписи у концов линий не должны наезжать друг на друга
  const tags = g.lines.map((l, i) => ({ i, v: l.list.at(-1).v, y: y(l.list.at(-1).v), x: place(l.list, W - L - R, H, time, [0, 1]).at(-1)[0] + L + 11 })).sort((a, b) => a.y - b.y);
  tags.forEach((t, i) => { if (i) t.y = Math.max(t.y, tags[i - 1].y + 18); });
  const over = Math.max(0, tags.at(-1).y - (T + H));
  const lines = g.lines.map((l, i) => {
    const at = place(l.list, W - L - R, H, time, [marks[0], marks.at(-1)]).map(([a, b]) => [a + L, b + T]), many = l.list.length > 16;
    dots.push(...at.map(([a, b], n) => ({ x: a, y: b, p: l.list[n], i })));
    return `<path d="${path(at)}" stroke="${tone(i)}"/>${at.map(([a, b], n) => many && n < at.length - 1 ? '' : `<circle cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="4.5" ${i ? `fill="#1a1a1f" stroke="${tone(i)}"` : `fill="${tone(i)}" stroke="#1a1a1f"`}/>`).join('')}`;
  }).reverse().join('');
  const days = [...new Set([all.find(p => p.t === time[0]).day, all.find(p => p.t === time[1]).day])];
  return `<svg id="chart" width="${W}" height="${T + H + 30}" viewBox="0 0 ${W} ${T + H + 30}" role="img" aria-label="График: ${g.lines.map(l => `по ${l.lo}–${l.hi} раз от ${kg(l.list[0].v)} до ${kg(l.list.at(-1).v)} ${body ? plural(l.list.at(-1).v, 'повтора', 'повторов', 'повторов') : 'кг'}`).join(', ')}">
    ${marks.map(v => `<path class="grid" d="M${L} ${y(v).toFixed(1)}H${W - R}"/><text x="0" y="${(y(v) + 5).toFixed(1)}">${kg(v)}</text>`).join('')}
    <path class="pin" id="pin" d=""/>${lines}<circle id="spot" r="0"/>
    ${tags.map(t => `<text class="${t.i ? 'b' : 'a'}" x="${t.x.toFixed(1)}" y="${(t.y - over + 6).toFixed(1)}">${kg(t.v)}</text>`).join('')}
    <text x="${L}" y="${T + H + 26}">${dm(days[0], SHORT)}${time[1] - time[0] > 330 * 864e5 ? ` ${days[0].slice(0, 4)}` : ''}</text>${days[1] ? `<text x="${W - R}" y="${T + H + 26}" text-anchor="end">${dm(days[1], SHORT)}</text>` : ''}</svg>`;
}

function grow() {
  const g = growth(data, ui.id), e = EX[ui.id], body = e.kind === 'body';
  paint(GROUPS[e.group]);
  const top = g.list.flatMap(p => p.sets).sort((a, b) => (body ? 0 : b[0] - a[0]) || b[1] - a[1])[0];
  const weeks = g.list.length > 1 ? Math.round((g.list.at(-1).t - g.list[0].t) / 6048e5) : 0;
  const tint = p => g.lines.findIndex(l => l.lo === p.lo && l.hi === p.hi);
  const dot = i => `<i class="dot${i ? ' ring' : ''}" style="color:${i < 0 ? '#85858f' : tone(i)}"></i>`;
  const legend = l => `<div>${dot(g.lines.indexOf(l))}<span>По ${l.lo}–${l.hi} раз</span>${l.up === null ? '<em>пока одна запись</em>' : `<em>${l.up ? `${kg(l.list[0].v)} → ` : ''}${kg(l.list.at(-1).v)}${l.up ? '' : ` ${unit(g.id, l.list.at(-1).v)}`}</em><b class="${l.up > 0 || l.reps ? 'up' : ''}">${l.up ? `${plus(l.up)} ${body ? '' : 'кг'}` : same(l)}</b>`}</div>`;
  app.innerHTML = `<div class="home grow"><div class="glow"></div>
    <header><button class="round" data-do="back" aria-label="Назад">${icon('back')}</button><h1>${body ? 'Рост повторов' : 'Рост веса'}</h1></header>
    <div class="top"><img src="${img(ui.id)}" alt=""><div><h2>${name(ui.id)}</h2>${top ? `<p class="max"><b>${body ? top[1] : kg(top[0])}</b>${body ? times(top[1]) : 'кг'}</p><p class="when">${body ? 'Лучший подход' : `Лучший вес, на ${top[1]} ${times(top[1])}`}</p>` : ''}</div></div>
    ${g.list.length > 1 ? `<section class="card"><h2 id="read"><span>${body ? 'Лучший подход' : 'Рабочий вес'}</span><span>${weeks ? `за ${weeks} ${plural(weeks, 'неделю', 'недели', 'недель')}` : ''}</span></h2>${chart(g)}<div class="keys">${g.lines.map(legend).join('')}</div></section>` : `<div class="note">${g.list.length ? 'График появится, когда запишешь это упражнение ещё раз.' : 'Записей пока нет. График появится, когда сделаешь это упражнение.'}</div>`}
    ${g.list.length ? `<section class="list">${[...g.list].reverse().map(p => `<div class="row"><b>${said(g.id, p.sets)}<small>${g.lines.length > 1 ? dot(tint(p)) : ''}${dmy(p.day)}</small></b>${p.record ? '<em>рекорд</em>' : ''}</div>`).join('')}</section>` : ''}
  </div>`;
}
/** Палец на графике: показывает ближайшую запись в строке над ним. */
function point(e) {
  const svg = e.target.closest('#chart');
  if (!svg || (e.type === 'pointermove' && !e.buttons)) return;
  const box = svg.getBoundingClientRect(), px = e.clientX - box.left, py = e.clientY - box.top;
  const d = dots.reduce((a, b) => (Math.hypot(b.x - px, (b.y - py) / 2) < Math.hypot(a.x - px, (a.y - py) / 2) ? b : a));
  $('#pin').setAttribute('d', `M${d.x} 10V160`);
  for (const [k, v] of [['cx', d.x], ['cy', d.y], ['r', 9], ['stroke', tone(d.i)]]) $('#spot').setAttribute(k, v);
  $('#read').innerHTML = `<span>${dmy(d.p.day)}</span><span class="v">${said(ui.id, d.p.sets)}</span>`;
}
for (const type of ['pointerdown', 'pointermove']) document.addEventListener(type, point);
let wide = innerWidth; // высота на iPhone меняется при каждой прокрутке, график от неё не зависит
addEventListener('resize', () => {
  if (ui.view === 'grow' && innerWidth !== wide) grow();
  wide = innerWidth;
});

// --- шторки ---

function drawer(html) {
  sheet.innerHTML = `<div class="in">${html}<button class="go" data-do="close">Закрыть</button></div>`;
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
}
const act = (what, ic, title, sub, off = false) => `<button class="act" data-do="${what}"${off ? ' disabled' : ''}>${icon(ic, 22)}<span>${title}<small>${sub}</small></span></button>`;

function more() {
  const left = x.list.filter(s => s === null).length, seen = growth(data, x.id).list.length;
  drawer(`<h2 id="sheet-title">${name(x.id)}</h2>
    ${act('all', 'stop', left < x.list.length ? 'Записать оставшиеся подходы' : 'Записать все подходы сразу', 'С весом и повторами, которые предложены', !left)}
    ${act('grow', 'chart', EX[x.id].kind === 'body' ? 'Рост повторов' : 'Рост веса', seen ? 'График и все прошлые записи' : 'Появится после первой записи', !seen)}
    ${act('stop', 'flag', 'Закончить тренировку', 'Несделанное останется пустым', !items().some(i => i.done))}`);
}
function tech() {
  const q = encodeURIComponent(`${FIND[x.id] || EX[x.id].name} техника`), shot = (f, t) => `<figure><img src="${img(x.id, f)}" alt=""><figcaption>${t}</figcaption></figure>`;
  drawer(`<h2 id="sheet-title">${name(x.id)}</h2>
    <div class="steps">${shot('start', 'Начало')}${shot('end', 'Конец')}</div>
    ${counted(x.id) ? `<p>Как записывать: ${lower(counted(x.id))}.</p>` : ''}${TIPS[x.id] ? `<p>${TIPS[x.id]}</p>` : ''}
    <a class="act" href="https://www.youtube.com/results?search_query=${q}" target="_blank" rel="noopener noreferrer">${icon('video', 22)}<span>Видео с техникой<small>Откроется поиск на YouTube, нужен интернет</small></span></a>`);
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
  const away = ui.weeks && ui.week !== mondayOf(now());
  drawer(`<h2 id="sheet-title">Недели и записи</h2>
    ${away ? act('today', 'week', 'Вернуться к этой неделе', `Сейчас открыта ${span(ui.week)}`) : act('weeks', 'week', 'Другие недели', 'Прошлые тренировки и что будет дальше')}
    <p>${n ? `В этом телефоне ${n} ${plural(n, 'тренировка', 'тренировки', 'тренировок')}. ` : 'Пока пусто. '}Записи хранятся только здесь и никуда не отправляются.</p>
    ${act('grows', 'chart', 'Рост веса', 'По каждому упражнению', !n)}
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
let bulk; // что записало последнее «Записать все подходы»
let wrote = 0; // когда нажали «Записать»: второе случайное касание не должно записать ещё один подход
const DO = {
  start() {
    const list = items();
    if (status(data, ui.week, ui.day) === 'done') return show('fin');
    open((list.find(a => !a.full && !a.extra) || list[0]).slot);
  },
  menu, more, howto, tech,
  swap() {
    if (x.done || x.skip) return toast('Чтобы заменить упражнение, сначала сотри записанные подходы');
    ui.once = true;
    swap();
  },
  weeks() {
    sheet.close();
    ui.weeks = true;
    home();
  },
  today() {
    sheet.close();
    goHome(today(data, now()));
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
  me: () => { ui.rear = false; show('me'); },
  turn: () => {
    ui.rear = !ui.rear;
    $('.me .body').classList.toggle('rear', ui.rear);
    $('.turn span').textContent = ui.rear ? 'Спереди' : 'Сзади';
  },
  lifted: () => show('lifted'),
  grows() {
    if (sheet.open) sheet.close();
    show('grows');
  },
  grow() {
    sheet.close();
    show('grow', { id: x.id });
  },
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
    wrote = performance.now();
    const i = ui.set;
    DO.ok();
    if (beats(data, ui.week, ui.day, x, i)) cheer(x.list[i]);
  },
  /** К следующему незаписанному подходу, а если таких нет, к списку. */
  ok() {
    x = item();
    const i = x.list.indexOf(null);
    if (i >= 0) ui.set = i;
    ui.pick = false;
    refresh();
  },
  all() {
    sheet.close();
    const todo = x.list.map((s, i) => [i, values(x, i, hint)]).filter(([i]) => x.list[i] === null), { from, to } = session();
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
  /** Отменяет последнее «Записать все подходы» целиком: подходы, выбранный вес и время остаются как до нажатия. */
  unall() {
    for (const i of bulk.sets) put(x, i, null);
    const s = session();
    for (const k of ['from', 'to']) if (bulk[k]) s[k] = bulk[k]; else delete s[k];
    if (bulk.draft) ui.draft[draftKey(x)] = bulk.draft;
    keep();
    x = item();
    ui.set = bulk.set;
    ui.pick = false;
    refresh();
    hush();
  },
  /** Подход не делали: он больше не ждёт, а прибавки веса в следующий раз не будет. */
  skip() {
    put(x, ui.set, 0);
    keep();
    tick();
    wrote = performance.now();
    DO.ok();
  },
  undo() {
    $('.rec')?.remove();
    if (x.list[ui.set] === 0) {
      put(x, ui.set, null);
      keep();
      x = item();
      ui.pick = false;
      return refresh();
    }
    const [w, r] = x.list[ui.set];
    put(x, ui.set, null);
    delete session().end;
    keep();
    x = item();
    change(x, ui.set, hint, { w, r });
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
    toast(`Вернёмся в конце: ${lower(name(x.id))}`);
    open(then.slot, 'replace');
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

// «плюс» и «минус» можно держать
let timer, held = false;
const press = d => add(+(d.add || d.rep), !!d.rep);
document.addEventListener('pointerdown', e => {
  const b = e.target.closest('[data-add], [data-rep]');
  held = false;
  clearTimeout(timer);
  if (!b || e.button) return;
  const again = pause => {
    held = true;
    press(b.dataset);
    timer = setTimeout(again, pause, Math.max(60, pause * 0.9));
  };
  timer = setTimeout(again, 420, 170);
});
for (const type of ['pointerup', 'pointercancel', 'contextmenu']) document.addEventListener(type, () => clearTimeout(timer));
addEventListener('blur', () => clearTimeout(timer));

// вес и повторы можно вписать
const field = e => ['kg', 'reps'].includes(e.target.id);
document.addEventListener('focusin', e => field(e) && setTimeout(() => e.target.setSelectionRange(0, 9)));
document.addEventListener('input', e => {
  if (!field(e)) return;
  const n = parseFloat(e.target.value.replace(',', '.')), weight = e.target.id === 'kg';
  fit(e.target);
  if (Number.isNaN(n) || n < (weight ? 0 : 1)) return;
  change(x, ui.set, hint, weight ? { w: Math.min(limit(EX[x.id]), Math.round(n * 4) / 4) } : { r: Math.min(99, Math.round(n)) });
  x = item();
});
document.addEventListener('focusout', e => field(e) && e.target.isConnected && setTimeout(() => e.target.isConnected && refresh()));
document.addEventListener('keydown', e => field(e) && e.key === 'Enter' && e.target.blur());

document.addEventListener('click', e => {
  if (e.target === sheet) return sheet.close(); // мимо шторки
  const b = e.target.closest('button, .body'), d = b?.dataset; // фигура в «Прокачке» поворачивается и по нажатию на неё
  if (!d) return;
  if (document.activeElement.matches?.('#kg, #reps')) document.activeElement.blur(); // на iPhone кнопка сама не убирает клавиатуру
  if (b.id === 'go' && performance.now() - wrote < 450) return;
  if ($('#toast').matches('.undo') && d.do !== 'unall') hush(); // дальше отменять уже нечего
  if (d.do) DO[d.do]();
  else if (d.day) show('home', { day: d.day }, 'replace');
  else if (d.week) show('home', { week: shift(ui.week, +d.week) }, 'replace');
  else if (d.open) open(+d.open);
  else if (d.grow) show('grow', { id: d.grow });
  else if (d.swap) setSwap(d.swap);
  else if (d.add || d.rep) held ? (held = false) : press(d);
  else if (d.set) {
    ui.set = +d.set;
    ui.pick = x.list[ui.set] !== null;
    refresh();
  }
});
addEventListener('podhod:data', () => show(ui.view, {}, 'keep'));

// приложение висит в памяти днями: если вернулись уже в другой день, показать его тренировку
let opened = key(now());
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || key(now()) === opened) return;
  opened = key(now());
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
