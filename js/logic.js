// Правила: какая сегодня неделя и тренировка, какой вес предложить. Без экрана и без памяти телефона.
import { DAYS, DAY_IDS, EX, GROUPS, START, THINGS } from './plan.js';

// --- даты. Неделя задаётся своим понедельником, строкой ГГГГ-ММ-ДД по местному времени ---

const pad = n => String(n).padStart(2, '0');
export const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const utc = k => Date.UTC(...k.split('-').map((v, i) => (i === 1 ? v - 1 : +v)));
export const shift = (k, days) => new Date(utc(k) + days * 864e5).toISOString().slice(0, 10);
export const weekday = d => (d.getDay() + 6) % 7; // понедельник 0
export const mondayOf = d => shift(key(d), -weekday(d));
export const weekType = week => (((utc(week) - utc(START)) / 6048e5) % 2 === 0 ? 'V' : 'S');
export const planType = (week, day) => (day === 'extra' ? 'X' : weekType(week));

// --- записи. sessions: { 'неделя/день': { order?, swaps?, end?, from?, to?, slots: { номер: { id, sets: [[вес, повторы] | 0 | null] } } } }
// подход 0 пропущен: его не делали, но и ждать его не надо
// order порядок, swaps замены только на этот раз, end закончена вручную, from и to время первого и последнего подхода ---

export const sid = (week, day) => `${week}/${day}`;
const filled = slot => (slot?.sets || []).filter(Boolean);
const skipped = slot => (slot?.sets || []).filter(v => v === 0).length;
const begun = s => Object.values(s?.slots || {}).some(x => filled(x).length);
/** Самая ранняя тренировка с записями: 'неделя/день'. */
export const first = data => Object.keys(data.sessions).filter(k => begun(data.sessions[k])).sort()[0];

/** Упражнения тренировки в порядке показа, с учётом замен и уже сделанного. */
export function workout(data, week, day) {
  const type = planType(week, day);
  const rows = DAYS[day][type];
  const s = data.sessions[sid(week, day)];
  const order = s?.order || rows.map((_, i) => i);
  return order.map(slot => {
    const rec = s?.slots?.[slot];
    const done = filled(rec).length, skip = skipped(rec);
    const id = done || skip ? rec.id : s?.swaps?.[slot] || data.swaps[`${day}.${type}.${slot}`] || rows[slot].id;
    const sets = Math.max(rows[slot].sets, rec?.sets?.length || 0);
    return { ...rows[slot], id, sets, slot, type, done, skip, list: Array.from({ length: sets }, (_, i) => (done || skip ? rec.sets[i] ?? null : null)), full: done + skip >= rows[slot].sets, extra: slot === rows.length - 1 };
  });
}

/** none не начата, part начата, done все обязательные упражнения сделаны или тренировка закончена вручную. */
export function status(data, week, day) {
  const list = workout(data, week, day);
  if (!list.some(x => x.done)) return 'none';
  return data.sessions[sid(week, day)].end || list.every(x => x.full || x.extra) ? 'done' : 'part';
}

/** Что показать при открытии: тренировка дня, пропущенная, лёгкий день или следующая по плану. */
export function today(data, now) {
  const week = mondayOf(now);
  const wd = weekday(now);
  const main = DAY_IDS.filter(d => DAYS[d].at !== null);
  const own = main.find(d => DAYS[d].at === wd);
  if (own) return { week, day: own, why: 'today' };
  if (status(data, week, 'extra') === 'part') return { week, day: 'extra', why: 'extra' };
  const open = main.find(d => status(data, week, d) === 'part' && DAYS[d].at < wd);
  if (open) return { week, day: open, why: 'begun' };
  // до первой записи в приложении пропусков быть не может
  const start = first(data);
  const missed = start && main.find(d => DAYS[d].at < wd && status(data, week, d) === 'none' && sid(week, d) > start.slice(0, 10));
  if (missed) return { week, day: missed, why: 'missed' };
  const next = main.find(d => DAYS[d].at > wd);
  if (next) return { week, day: next, why: 'rest' };
  if (status(data, week, 'extra') === 'none' && main.every(d => status(data, week, d) !== 'none')) return { week, day: 'extra', why: 'extra' };
  return { week: shift(week, 7), day: 'mon', why: 'rest' };
}

// --- веса ---

const STEP = { bar: 2.5, machine: 2.5, db: 1, body: 0 };
export const step = id => STEP[EX[id].kind];

// расчётный максимум на один раз по формуле Эпли
const max1 = ([w, r]) => w * (1 + r / 30);
const floorTo = (v, s) => Math.max(s, Math.floor(v / s + 1e-6) * s);
const at = k => utc(k.slice(0, 10)) + (DAYS[k.slice(11)].at ?? 6) * 864e5;

/** Последняя запись упражнения до этой тренировки: того же типа недели (same) или любого другого. */
function last(data, id, type, before, same) {
  let best = null;
  for (const [k, s] of Object.entries(data.sessions)) {
    if (k === before || at(k) >= at(before)) continue;
    if ((planType(k.slice(0, 10), k.slice(11)) === type) !== same) continue;
    for (const slot of Object.values(s.slots)) {
      if (slot.id === id && filled(slot).length && (!best || at(k) > at(best.k))) best = { k, sets: filled(slot) };
    }
  }
  return best;
}

/** Рабочий вес: самый большой из сделанных. */
const top = sets => Math.max(...sets.map(([w]) => w));
/** Вес следующей тренировки, если пора прибавить: все подходы с рабочим весом и на верхней границе повторов. Иначе null. */
export function grown({ id, sets, hi, list }) {
  const done = list.filter(Boolean);
  const w = done.length >= sets && top(done);
  return done.length >= sets && done.every(([kg, r]) => kg === w && r >= hi) ? w + EX[id].inc : null;
}

/** Какую долю веса оставить, если между двумя тренировками был перерыв: от трёх недель 90 %, от восьми 80 %. */
function rested(data, from, to) {
  const days = Object.keys(data.sessions).filter(k => begun(data.sessions[k]) && at(k) > at(from) && at(k) < at(to)).map(at).sort((a, b) => a - b);
  let was = at(from), gap = 0;
  for (const t of [...days, at(to)]) {
    gap = Math.max(gap, (t - was) / 864e5);
    was = t;
  }
  return gap >= 56 ? 0.8 : gap >= 21 ? 0.9 : 1;
}

/**
 * Что предложить на тренировке.
 * why: up прибавить вес, goal тот же вес и по повтору сверху, even довести все подходы до рабочего веса,
 * same повторить, rest после перерыва полегче, calc пересчитано с другой недели, first записей ещё нет.
 */
export function suggest(data, week, day, { id, sets, lo, hi, type }) {
  const e = EX[id];
  const k = sid(week, day);
  const fill = r => Array(sets).fill(r);
  const prev = last(data, id, type, k, true);
  if (prev) {
    const up = grown({ id, sets, hi, list: prev.sets });
    const w = top(prev.sets);
    const was = Array.from({ length: sets }, (_, i) => prev.sets[i] || prev.sets.at(-1));
    const left = rested(data, prev.k, k);
    if (left < 1) {
      if (e.kind === 'body') return { w: 0, reps: was.map(([, r]) => Math.max(1, Math.floor(r * left))), why: 'rest', prev: prev.sets };
      return { w: floorTo(w * left, step(id)), reps: fill(hi), why: 'rest', prev: prev.sets };
    }
    if (up === null) {
      // не дотянул: в каждом подходе цель на повтор выше, иначе человек, который просто жмёт «Сделал», стоит на месте
      const reps = was.map(([kg, r]) => Math.min(hi, kg === w ? r + 1 : Math.max(lo, Math.floor(30 * (max1([kg, r]) / w - 1)))));
      const why = was.some(([kg]) => kg !== w) ? 'even' : was.some(([, r]) => r < hi) ? 'goal' : 'same';
      return { w, reps, why, prev: prev.sets };
    }
    if (e.kind === 'body') return { w: 0, reps: was.map(([, r]) => r + 1), why: 'up', prev: prev.sets };
    const r = Math.floor(30 * (max1(prev.sets.at(-1)) / up - 1));
    return { w: up, reps: fill(Math.min(hi, Math.max(lo, r))), why: 'up', prev: prev.sets };
  }
  if (e.kind === 'body') return { w: 0, reps: fill(lo), why: 'first', prev: null };
  const other = last(data, id, type, k, false);
  if (other) {
    const max = Math.max(...other.sets.map(max1)), left = rested(data, other.k, k);
    return { w: floorTo((max / (1 + hi / 30)) * (type === 'X' ? 0.85 : 1) * left, step(id)), reps: fill(hi), why: left < 1 ? 'rest' : 'calc', prev: null };
  }
  return { w: e.from, reps: fill(hi), why: 'first', prev: null };
}

/** Чем заменить: та же группа мышц, сначала похожее движение, без того, что уже есть в тренировке. */
export function options(list, item) {
  const used = new Set(list.map(x => x.id));
  const { group, tag } = EX[item.id];
  return Object.keys(EX)
    .filter(id => EX[id].group === group && !used.has(id))
    .sort((a, b) => (EX[b].tag === tag) - (EX[a].tag === tag));
}

/** Поднято за тренировку, кг. Гантели считаются за обе. */
export function tonnage(list) {
  return list.reduce((sum, x) => sum + x.list.filter(Boolean).reduce((s, [w, r]) => s + w * r * (EX[x.id].kind === 'db' ? 2 : 1), 0), 0);
}

/** Лучший подход упражнения: по расчётному максимуму, а без веса по повторам. */
const best = (id, sets) => {
  const score = s => (EX[id].kind === 'body' ? s[1] : max1(s));
  return sets.map(s => ({ s, score: score(s) })).sort((a, b) => b.score - a.score)[0];
};
/** Новый рекорд: лучший подход этой тренировки, если он лучше всех прежних, и во сколько раз (gain). Первый раз рекордом не считается. */
function record(data, k, { id, list }) {
  const { t } = dated(k, data.sessions[k]); // раньше по времени, а не по плану: лёгкий день бывает и до пятницы
  const old = Object.entries(data.sessions).filter(([key, s]) => key !== k && dated(key, s).t < t).flatMap(([, s]) => Object.values(s.slots)).filter(x => x.id === id).flatMap(filled);
  const now = best(id, list.filter(Boolean)), gain = old.length ? now.score / Math.max(best(id, old).score, 1) : 0;
  return gain > 1 + 1e-6 ? { set: now.s, gain } : null;
}

/** Подход i сам по себе рекорд: лучше всех прежних тренировок и всех других подходов сегодня. */
export function beats(data, week, day, x, i) {
  const set = x.list[i], rest = x.list.filter((s, n) => s && n !== i);
  return !!record(data, sid(week, day), { id: x.id, list: [set] }) && (!rest.length || best(x.id, [set]).score > best(x.id, rest).score + 1e-6);
}

/** Когда была тренировка: t для порядка и day для показа. Если время не записано, берётся день по плану. */
function dated(k, s = {}) {
  const plan = shift(k.slice(0, 10), DAYS[k.slice(11)].at ?? 6);
  return { t: s.from ?? utc(plan), day: s.from ? key(new Date(s.from)) : plan };
}

/**
 * Все записи упражнения по порядку. v: рабочий вес, а без веса лучшие повторы. lo и hi: сколько раз было по плану.
 * record: подход лучше всех прежних, по тому же правилу, что и в итоге.
 */
export function history(data, id) {
  let high = null;
  return Object.entries(data.sessions).map(([k, s]) => ({ k, s, ...dated(k, s) })).sort((a, b) => a.t - b.t).flatMap(({ k, s, t, day }) => Object.entries(s.slots).filter(([, x]) => x.id === id && filled(x).length).map(([slot, x]) => {
    const sets = filled(x), { score } = best(id, sets), reps = sets.map(([, r]) => r);
    // строку могли убрать из плана, тогда вместо неё то, что было сделано
    const { lo, hi } = DAYS[k.slice(11)][planType(k.slice(0, 10), k.slice(11))][slot] || { lo: Math.min(...reps), hi: Math.max(...reps) };
    const record = high !== null && score / Math.max(high, 1) > 1 + 1e-6;
    high = Math.max(high ?? 0, score);
    return { k, t, day, sets, lo, hi, v: EX[id].kind === 'body' ? Math.max(...reps) : top(sets), record };
  }));
}

/**
 * Рост упражнения. Вес на 3 раза и на 10 раз сравнивать нельзя, поэтому записи разложены по числу повторов из плана (lines).
 * main: линия, по которой судим о росте: самая тяжёлая из тех, где уже есть что сравнить. up: на сколько она выросла, иначе null.
 * reps у линии: вес тот же, но повторов за тренировку стало больше на столько.
 */
export function growth(data, id) {
  const list = history(data, id), by = {};
  for (const x of list) (by[`${x.lo}–${x.hi}`] ??= { lo: x.lo, hi: x.hi, list: [] }).list.push(x);
  const lines = Object.values(by).sort((a, b) => b.list.length - a.list.length).slice(0, 3).sort((a, b) => a.lo - b.lo || a.hi - b.hi);
  const reps = p => p.sets.reduce((n, [, r]) => n + r, 0);
  for (const l of lines) {
    const a = l.list[0], b = l.list.at(-1);
    l.up = l.list.length > 1 ? b.v - a.v : null;
    l.reps = l.up === 0 && a.sets.length === b.sets.length ? Math.max(0, reps(b) - reps(a)) : 0;
  }
  const main = lines.find(l => l.up !== null) || lines[0];
  return { id, list, lines, main, up: main?.up ?? null };
}
/** Все упражнения, которые хоть раз записаны, по группам мышц. */
export const grew = data => Object.keys(GROUPS).flatMap(g => Object.keys(EX).filter(id => EX[id].group === g)).map(id => growth(data, id)).filter(g => g.list.length);

/**
 * Итог тренировки. rows: сделанные упражнения, у каждого подходы, вес на следующий раз (next) и рекорд.
 * more: на сколько кг больше прошлого раза. Сравниваются только упражнения, которые были оба раза.
 */
export function summary(data, week, day) {
  const k = sid(week, day), s = data.sessions[k];
  const list = workout(data, week, day).filter(x => x.done);
  const before = workout(data, shift(week, day === 'extra' ? -7 : -14), day).filter(x => x.done);
  const both = (a, b) => tonnage(a.filter(x => b.some(y => y.id === x.id)));
  const then = both(before, list), minutes = Math.round((s?.to - s?.from) / 6e4);
  return {
    sets: list.reduce((n, x) => n + x.done, 0),
    kg: tonnage(list),
    more: then ? Math.max(0, Math.round(both(list, before) - then)) : 0,
    minutes: minutes >= 10 && minutes <= 240 ? minutes : null,
    rows: list.map(x => ({ id: x.id, sets: x.list.filter(Boolean), next: EX[x.id].kind === 'body' ? null : grown(x), record: record(data, k, x) })),
  };
}

// --- прокачка: уровни мышц, недели подряд и всё поднятое. Считается из записей, отдельно ничего не хранится ---

/** Сколько подходов нужно на уровень: 1, 2, 6, 14, 24, 38, 54... Каждый следующий дороже. */
export const need = level => (level > 0 ? Math.max(1, Math.ceil(1.5 * (level - 1) ** 2)) : 0);
export function levelOf(sets) {
  let level = 0;
  while (sets >= need(level + 1)) level++;
  return level;
}
/** Уровень мышцы, какая часть пути до следующего пройдена и сколько подходов осталось. */
function muscle(group, sets) {
  const level = levelOf(sets), from = need(level), to = need(level + 1);
  return { group, sets, level, part: (sets - from) / (to - from), left: to - sets };
}

/**
 * Тренировки по порядку: когда была, подходы по мышцам и кг. Если время не записано, берётся день по плану.
 * up: в скольких упражнениях заработана прибавка веса, records: сколько рекордов, spare: сделано ли упражнение «если есть время».
 */
function diary(data) {
  const top = {}; // лучший подход каждого упражнения до этой тренировки, в том же порядке, что и в record
  return Object.entries(data.sessions).filter(([, s]) => begun(s)).sort(([a, s], [b, z]) => dated(a, s).t - dated(b, z).t).map(([k, s]) => {
    const rows = workout(data, k.slice(0, 10), k.slice(11)).filter(x => x.done);
    let records = 0;
    for (const x of rows) {
      const { score } = best(x.id, x.list.filter(Boolean));
      if (x.id in top && score / Math.max(top[x.id], 1) > 1 + 1e-6) records++;
      top[x.id] = Math.max(top[x.id] || 0, score);
    }
    const sets = {}, slots = Object.values(s.slots).filter(x => EX[x.id] && filled(x).length);
    for (const x of slots) sets[EX[x.id].group] = (sets[EX[x.id].group] || 0) + filled(x).length;
    return { k, ...dated(k, s), sets, kg: tonnage(slots.map(x => ({ id: x.id, list: x.sets }))), real: !!s.end || slots.length >= 3, up: rows.filter(x => grown(x) !== null).length, records, spare: rows.filter(x => x.extra && x.done >= x.sets).length };
  }).sort((a, b) => a.t - b.t || (a.k < b.k ? -1 : 1));
}
const total = (list, group) => list.reduce((n, x) => n + (x.sets[group] || 0), 0);

/** Недели, где было хотя бы две тренировки: сколько идёт подряд и лучшая серия. Текущая неделя серию не рвёт. */
function streak(list, now) {
  const count = {};
  for (const x of list) if (x.real) count[x.k.slice(0, 10)] = (count[x.k.slice(0, 10)] || 0) + 1;
  const here = mondayOf(now);
  let run = 0, best = 0, prev = '';
  for (const week of Object.keys(count).filter(w => count[w] >= 2 && w <= here).sort()) {
    run = prev && shift(prev, 7) === week ? run + 1 : 1;
    best = Math.max(best, run);
    prev = week;
  }
  return { weeks: prev === here || prev === shift(here, -7) ? run : 0, best };
}

/** Где на этой неделе взять подходы на мышцу: must в обязательных упражнениях, more сверх них (день, первый по порядку). */
function supply(week, group) {
  let must = 0, more = null;
  for (const day of DAY_IDS) {
    const rows = DAYS[day][planType(week, day)];
    rows.forEach((r, i) => {
      if (EX[r.id].group !== group) return;
      if (day !== 'extra' && i < rows.length - 1) must += r.sets;
      else more ??= { day, sets: r.sets };
    });
  }
  return { group, must, more };
}

/**
 * Три задания недели: прийти на все тренировки, подтянуть отстающую мышцу и третье, которое меняется.
 * Зависят только от записей до этой недели, поэтому посреди недели не меняются.
 */
export function quests(list, week) {
  const i = Math.round((utc(week) - utc(START)) / 6048e5), turn = n => ((i % n) + n) % n;
  const old = list.filter(x => x.k < week), own = list.filter(x => x.k.startsWith(week));
  const sum = (a, f) => a.reduce((n, x) => n + x[f], 0);
  // одна из трёх самых отстающих, на которую в эту неделю можно сделать больше обязательного; поясницу заданиями не подгоняем
  const weak = Object.keys(GROUPS).filter(g => g !== 'lowback').map(g => ({ ...supply(week, g), had: total(old, g) })).filter(g => g.more).sort((a, b) => a.had - b.had || a.must - b.must)[turn(3)];
  // сколько просить: столько же, сколько обычно выходило за последние четыре недели с тренировками
  const weeks = [...new Set(old.map(x => x.k.slice(0, 10)))].slice(-4);
  const usual = (f, lo, hi, start) => (weeks.length < 2 ? start : Math.min(hi, Math.max(lo, Math.round(sum(old.filter(x => weeks.includes(x.k.slice(0, 10))), f) / weeks.length))));
  let kind = ['up', 'records', 'spare'][turn(3)];
  if (kind === 'records' && weeks.length < 2) kind = 'up'; // рекорд ещё не с чем сравнить
  return [
    { kind: 'days', n: own.filter(x => x.real).length, of: 3 },
    { kind: 'muscle', group: weak.group, must: weak.must, more: weak.more, n: total(own, weak.group), of: weak.must + weak.more.sets },
    { kind, n: sum(own, kind), of: { up: usual('up', 2, 6, 3), records: usual('records', 1, 5, 2), spare: 2 }[kind] },
  ].map(q => ({ ...q, n: Math.min(q.n, q.of), done: q.n >= q.of }));
}

/** Всё для экрана прокачки. things: что уже перевесил и когда, свежие первыми; next: следующая цель. */
export function game(data, now) {
  const list = diary(data), kg = list.reduce((s, x) => s + x.kg, 0);
  const muscles = Object.keys(GROUPS).map(g => muscle(g, total(list, g))).sort((a, b) => b.level - a.level || b.part - a.part);
  const things = [];
  let sum = 0;
  for (const x of list) {
    sum += x.kg;
    while (things.length < THINGS.length && sum >= THINGS[things.length][0] * 1000) things.push({ t: THINGS[things.length][0], name: THINGS[things.length][1], day: x.day });
  }
  const goal = THINGS[things.length], from = things.at(-1)?.t ?? 0;
  const recent = list.filter(x => x.kg).slice(-6), usual = recent.reduce((s, x) => s + x.kg, 0) / (recent.length || 1);
  return {
    muscles, total: muscles.reduce((n, m) => n + m.level, 0), kg, ...streak(list, now), things: things.reverse(), quests: quests(list, mondayOf(now)),
    next: goal ? { t: goal[0], name: goal[1], left: goal[0] * 1000 - kg, part: (kg / 1000 - from) / (goal[0] - from), trips: usual ? Math.ceil((goal[0] * 1000 - kg) / usual) : null } : null,
  };
}

/** Сколько заданий выполнено за всё время. Отдельно от game, потому что пересчитывает каждую неделю. */
export function stars(data) {
  const list = diary(data);
  return [...new Set(list.map(x => x.k.slice(0, 10)))].reduce((n, week) => n + quests(list, week).filter(q => q.done).length, 0);
}

/** Что дала одна тренировка. muscles: прибавка и уровень каждой мышцы (was прежний, before доля полоски до тренировки), thing: что перевесил, quests: какие задания недели она закрыла, all: закрыты ли теперь все. */
export function gain(data, week, day) {
  const list = diary(data), i = list.findIndex(x => x.k === sid(week, day));
  if (i < 0) return { muscles: [], thing: null, quests: [], all: false };
  const old = list.slice(0, i), kg = old.reduce((s, x) => s + x.kg, 0), after = kg + list[i].kg;
  const muscles = Object.entries(list[i].sets).map(([g, add]) => {
    const a = muscle(g, total(old, g)), b = muscle(g, a.sets + add);
    return { ...b, add, was: a.level, before: b.level > a.level ? 0 : a.part };
  }).sort((a, b) => b.add - a.add);
  const thing = THINGS.filter(([t]) => kg < t * 1000 && after >= t * 1000).at(-1);
  const then = quests(old, week), tasks = quests(list.slice(0, i + 1), week);
  return { muscles, kg: after, thing: thing ? { t: thing[0], name: thing[1] } : null, quests: tasks.filter((q, n) => q.done && !then[n].done), all: tasks.every(q => q.done) };
}

// --- копия данных ---

export const empty = () => ({ v: 1, sessions: {}, swaps: {} });

/** Проверяет файл копии и оставляет только понятное. Бросает ошибку, если это не копия «Подхода». */
export function clean(raw) {
  if (raw?.app !== 'podhod' || typeof raw.data?.sessions !== 'object') throw new Error('not a copy');
  const out = empty();
  for (const [k, s] of Object.entries(raw.data.sessions)) {
    const [week, day] = k.split('/');
    if (!/^\d{4}-\d\d-\d\d$/.test(week) || !DAYS[day] || typeof s?.slots !== 'object') continue;
    const rows = DAYS[day][planType(week, day)];
    const slots = {};
    for (const [i, slot] of Object.entries(s.slots)) {
      if (!rows[i] || !EX[slot?.id] || !Array.isArray(slot.sets)) continue;
      const sets = slot.sets.slice(0, 12).map(x => (x === 0 ? 0 : Array.isArray(x) && x.length === 2 && x.every(v => Number.isFinite(v) && v >= 0 && v < 1000) ? [+x[0], +x[1]] : null));
      if (sets.some(v => v !== null)) slots[i] = { id: slot.id, sets };
    }
    if (Object.keys(slots).length) out.sessions[k] = { slots, ...(s.end && { end: true }), ...(Number.isFinite(s.from) && Number.isFinite(s.to) && { from: s.from, to: s.to }) };
  }
  for (const [k, id] of Object.entries(raw.data.swaps || {})) if (/^(mon|wed|fri|extra)\.[SVX]\.\d$/.test(k) && EX[id]) out.swaps[k] = id;
  return out;
}

/** Складывает копию с тем, что уже есть. Если тренировка есть и там и там, остаётся та, где подходов больше. */
export function merge(mine, copy) {
  const count = s => Object.values(s?.slots || {}).reduce((n, x) => n + filled(x).length, 0);
  const sessions = { ...mine.sessions };
  for (const [k, s] of Object.entries(copy.sessions)) if (count(s) > count(sessions[k])) sessions[k] = s;
  return { ...mine, sessions, swaps: { ...copy.swaps, ...mine.swaps } };
}
