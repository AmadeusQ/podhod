// Правила: какая сегодня неделя и тренировка, какой вес предложить. Без экрана и без памяти телефона.
import { DAYS, DAY_IDS, EX, START } from './plan.js';

// --- даты. Неделя задаётся своим понедельником, строкой ГГГГ-ММ-ДД по местному времени ---

const pad = n => String(n).padStart(2, '0');
export const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const utc = k => Date.UTC(...k.split('-').map((v, i) => (i === 1 ? v - 1 : +v)));
export const shift = (k, days) => new Date(utc(k) + days * 864e5).toISOString().slice(0, 10);
export const weekday = d => (d.getDay() + 6) % 7; // понедельник 0
export const mondayOf = d => shift(key(d), -weekday(d));
export const weekType = week => (((utc(week) - utc(START)) / 6048e5) % 2 === 0 ? 'V' : 'S');
export const planType = (week, day) => (day === 'extra' ? 'X' : weekType(week));

// --- записи. sessions: { 'неделя/день': { order?, end?, slots: { номер: { id, sets: [[вес, повторы] | null] } } } } ---

export const sid = (week, day) => `${week}/${day}`;
const filled = slot => (slot?.sets || []).filter(Boolean);

/** Упражнения тренировки в порядке показа, с учётом замен и уже сделанного. */
export function workout(data, week, day) {
  const type = planType(week, day);
  const rows = DAYS[day][type];
  const s = data.sessions[sid(week, day)];
  const order = s?.order || rows.map((_, i) => i);
  return order.map(slot => {
    const rec = s?.slots?.[slot];
    const done = filled(rec).length;
    const id = done ? rec.id : data.swaps[`${day}.${type}.${slot}`] || rows[slot].id;
    const sets = Math.max(rows[slot].sets, rec?.sets?.length || 0);
    return { ...rows[slot], id, sets, slot, type, done, list: Array.from({ length: sets }, (_, i) => (done && rec.sets[i]) || null), full: done >= rows[slot].sets, extra: slot === rows.length - 1 };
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
  const begun = main.find(d => status(data, week, d) === 'part' && DAYS[d].at < wd);
  if (begun) return { week, day: begun, why: 'begun' };
  // до первой записи в приложении пропусков быть не может
  const first = Object.keys(data.sessions).sort()[0];
  const missed = first && main.find(d => DAYS[d].at < wd && status(data, week, d) === 'none' && sid(week, d) > first.slice(0, 10));
  if (missed) return { week, day: missed, why: 'missed' };
  const next = main.find(d => DAYS[d].at > wd);
  if (next) return { week, day: next, why: 'rest' };
  if (status(data, week, 'extra') === 'none' && main.every(d => status(data, week, d) !== 'none')) return { week, day: 'extra', why: 'extra' };
  return { week: shift(week, 7), day: 'mon', why: 'rest' };
}

// --- веса ---

const STEP = { bar: 2.5, machine: 2.5, db: 1, body: 0 };
/** Деление шкалы: диски только по 2,5, гантели и плиты тренажёров бывают любые. */
export const TICK = { bar: 2.5, machine: 0.5, db: 0.5 };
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

/**
 * Что предложить на тренировке.
 * why: up прибавить, same повторить, calc пересчитано с другой недели, first записей ещё нет.
 */
export function suggest(data, week, day, { id, sets, lo, hi, type }) {
  const e = EX[id];
  const k = sid(week, day);
  const fill = r => Array(sets).fill(r);
  const prev = last(data, id, type, k, true);
  if (prev) {
    const up = grown({ id, sets, hi, list: prev.sets });
    const w = top(prev.sets);
    const same = Array.from({ length: sets }, (_, i) => (prev.sets[i] || prev.sets.at(-1))[1]);
    if (up === null) return { w, reps: same, why: 'same', prev: prev.sets };
    if (e.kind === 'body') return { w: 0, reps: same.map(r => r + 1), why: 'up', prev: prev.sets };
    const r = Math.floor(30 * (max1(prev.sets.at(-1)) / up - 1));
    return { w: up, reps: fill(Math.min(hi, Math.max(lo, r))), why: 'up', prev: prev.sets };
  }
  if (e.kind === 'body') return { w: 0, reps: fill(lo), why: 'first', prev: null };
  const other = last(data, id, type, k, false);
  if (other) {
    const max = Math.max(...other.sets.map(max1));
    return { w: floorTo((max / (1 + hi / 30)) * (type === 'X' ? 0.85 : 1), step(id)), reps: fill(hi), why: 'calc', prev: null };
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

/** Итог: поднято, сколько было на такой же тренировке раньше, где в следующий раз прибавится вес. */
export function summary(data, week, day) {
  const list = workout(data, week, day);
  const before = shift(week, day === 'extra' ? -7 : -14);
  const then = tonnage(workout(data, before, day));
  const up = list.filter(x => EX[x.id].kind !== 'body' && grown(x) !== null).map(x => ({ id: x.id, w: grown(x) }));
  return { sets: list.reduce((n, x) => n + x.done, 0), kg: tonnage(list), then, up };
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
      const sets = slot.sets.slice(0, 12).map(x => (Array.isArray(x) && x.length === 2 && x.every(v => Number.isFinite(v) && v >= 0 && v < 1000) ? [+x[0], +x[1]] : null));
      if (sets.some(Boolean)) slots[i] = { id: slot.id, sets };
    }
    if (Object.keys(slots).length) out.sessions[k] = { slots, ...(s.end && { end: true }) };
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
