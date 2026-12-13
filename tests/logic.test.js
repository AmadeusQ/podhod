import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { DAYS, EX, GROUPS } from '../js/plan.js';
import { clean, empty, merge, mondayOf, options, shift, sid, status, suggest, summary, today, tonnage, weekType, workout } from '../js/logic.js';

const V = '2026-12-14', S = '2026-12-21', V2 = '2026-12-28';
const at = s => new Date(`${s}T18:00`);
/** Записывает упражнение: sets вида '80x5 80x5'. */
const log = (data, week, day, slot, sets, id) => {
  const s = (data.sessions[sid(week, day)] ??= { slots: {} });
  s.slots[slot] = { id: id || workout(data, week, day).find(x => x.slot === slot).id, sets: sets.split(' ').map(x => x.split('x').map(Number)) };
  return data;
};
/** Делает всю обязательную тренировку. */
const full = (data, week, day) => {
  for (const x of workout(data, week, day)) if (!x.extra) log(data, week, day, x.slot, Array(x.sets).fill(`20x${x.lo}`).join(' '));
  return data;
};
const item = (data, week, day, slot) => workout(data, week, day).find(x => x.slot === slot);
const hint = (data, week, day, slot) => suggest(data, week, day, item(data, week, day, slot));

test('недели чередуются от 14 декабря, в том числе назад и через Новый год', () => {
  assert.equal(weekType(V), 'V');
  assert.equal(weekType(S), 'S');
  assert.equal(weekType(V2), 'V');
  assert.equal(weekType('2027-01-04'), 'S');
  assert.equal(weekType('2026-12-07'), 'S');
});

test('неделя начинается в понедельник, воскресенье ещё старая неделя', () => {
  assert.equal(mondayOf(at('2026-12-14')), V);
  assert.equal(mondayOf(at('2026-12-20')), V);
  assert.equal(mondayOf(new Date('2026-12-21T00:05')), S);
  assert.equal(mondayOf(at('2027-01-01')), V2);
});

test('план: 6 обязательных и 1 по желанию, все 11 групп за три основных дня, ничего не повторяется', () => {
  for (const type of ['S', 'V']) {
    const groups = new Set();
    for (const day of ['mon', 'wed', 'fri']) {
      const rows = DAYS[day][type];
      assert.equal(rows.length, 7);
      assert.equal(new Set(rows.map(r => r.id)).size, 7);
      rows.slice(0, 6).forEach(r => groups.add(EX[r.id].group));
      assert.ok(rows.every(r => r.lo < r.hi && r.sets >= 3));
    }
    assert.deepEqual([...groups].sort(), Object.keys(GROUPS).sort());
  }
});

test('у каждого упражнения есть обе картинки и нет лишних', () => {
  for (const id of Object.keys(EX)) for (const f of ['start', 'end']) assert.ok(existsSync(`img/exercises/${id}-${f}.webp`), `${id}-${f}`);
  assert.equal(readdirSync('img/exercises').length, Object.keys(EX).length * 2);
});

test('в тренировочный день открывается его тренировка', () => {
  assert.deepEqual(today(empty(), at('2026-12-14')), { week: V, day: 'mon', why: 'today' });
  assert.deepEqual(today(empty(), at('2026-12-18')), { week: V, day: 'fri', why: 'today' });
});

test('накануне старта показан первый понедельник, а не пропуски', () => {
  assert.deepEqual(today(empty(), at('2026-12-13')), { week: V, day: 'mon', why: 'rest' });
});

test('пропущенная тренировка предлагается в свободный день', () => {
  const d = full(empty(), V, 'mon');
  assert.deepEqual(today(d, at('2026-12-15')), { week: V, day: 'wed', why: 'rest' });
  assert.deepEqual(today(d, at('2026-12-17')), { week: V, day: 'wed', why: 'missed' });
  full(d, V, 'fri');
  assert.deepEqual(today(d, at('2026-12-19')), { week: V, day: 'wed', why: 'missed' });
});

test('если пропусков нет, в выходные лёгкий день, после него следующий понедельник', () => {
  const d = full(full(full(empty(), V, 'mon'), V, 'wed'), V, 'fri');
  assert.deepEqual(today(d, at('2026-12-19')), { week: V, day: 'extra', why: 'extra' });
  full(d, V, 'extra');
  assert.deepEqual(today(d, at('2026-12-20')), { week: S, day: 'mon', why: 'rest' });
});

test('начатую вчера тренировку можно продолжить', () => {
  const d = log(empty(), V, 'mon', 0, '60x10');
  assert.equal(status(d, V, 'mon'), 'part');
  assert.deepEqual(today(d, at('2026-12-15')), { week: V, day: 'mon', why: 'begun' });
  d.sessions[sid(V, 'mon')].end = true;
  assert.equal(status(d, V, 'mon'), 'done');
});

test('первый раз: стартовый вес, без прошлого', () => {
  assert.deepEqual(hint(empty(), V, 'mon', 0), { w: 40, reps: [10, 10, 10, 10], why: 'first', prev: null });
});

test('вес для другой недели пересчитывается: 80 на 5 это 70 на 10 и обратно', () => {
  assert.equal(hint(log(empty(), S, 'mon', 0, '80x5 80x5 80x5 80x5'), V2, 'mon', 0).w, 70);
  const h = hint(log(empty(), V, 'mon', 0, '70x10 70x10 70x10 70x10'), S, 'mon', 0);
  assert.deepEqual([h.w, h.reps, h.why], [80, [5, 5, 5, 5], 'calc']);
});

test('все повторы сделаны: верх +2,5, ноги +5, лёгкие гантели +1', () => {
  assert.equal(hint(log(empty(), V, 'mon', 0, '70x10 70x10 70x10 70x10'), V2, 'mon', 0).w, 72.5);
  assert.equal(hint(log(empty(), V, 'fri', 0, '120x12 120x12 120x12 120x12'), V2, 'fri', 0).w, 125);
  assert.equal(hint(log(empty(), V, 'wed', 5, '8x20 8x20 8x20'), V2, 'wed', 5).w, 9);
});

test('не дотянул: тот же вес, в каждом подходе цель на повтор выше, но не выше плана', () => {
  const h = hint(log(empty(), V, 'mon', 0, '70x10 70x10 70x9 70x8'), V2, 'mon', 0);
  assert.deepEqual([h.w, h.reps, h.why], [70, [10, 10, 10, 9], 'goal']);
  assert.deepEqual(hint(log(empty(), V, 'mon', 0, '70x12 70x12 70x9 70x11'), V2, 'mon', 0).reps, [10, 10, 10, 10]);
  assert.deepEqual(hint(log(empty(), V, 'mon', 5, '0x12 0x10 0x9'), V2, 'mon', 5).reps, [13, 11, 10]);
  assert.equal(hint(log(empty(), V, 'mon', 0, '70x10 70x10'), V2, 'mon', 0).why, 'same');
});

test('кто просто жмёт «Сделал», на месте не застревает', () => {
  const d = log(empty(), V, 'mon', 0, '60x10 60x9 60x8 60x8');
  const w = [];
  for (let i = 1; i <= 4; i++) {
    const week = shift(V, 14 * i), h = hint(d, week, 'mon', 0);
    w.push(h.w);
    log(d, week, 'mon', 0, h.reps.map(r => `${h.w}x${r}`).join(' '));
    full(d, shift(week, -7), 'wed'); // в зал ходит каждую неделю, перерыва нет
  }
  assert.deepEqual(w, [60, 60, 62.5, 62.5]);
});

test('после перерыва вес меньше: три недели, восемь недель, с другой недели; потом снова обычный', () => {
  const d = log(empty(), V, 'mon', 0, '60x10 60x10 60x10 60x10');
  assert.deepEqual([hint(d, shift(V, 28), 'mon', 0).w, hint(d, shift(V, 28), 'mon', 0).why], [52.5, 'rest']);
  assert.equal(hint(d, shift(V, 84), 'mon', 0).w, 47.5);
  assert.equal(hint(d, shift(V, 35), 'mon', 0).why, 'rest');
  assert.equal(hint(d, shift(V, 35), 'mon', 0).w, 60); // силовая: расчёт дал бы 67,5
  full(d, S, 'wed');
  full(d, V2, 'wed');
  assert.deepEqual([hint(d, shift(V, 28), 'mon', 0).w, hint(d, shift(V, 28), 'mon', 0).why], [62.5, 'up']); // ходил, просто не в понедельник
  const b = log(empty(), V, 'mon', 5, '0x15 0x15 0x10');
  assert.deepEqual(hint(b, shift(V, 28), 'mon', 5).reps, [13, 13, 9]);
});

test('вес снижен в последних подходах: остаётся рабочий вес, без прибавки', () => {
  const d = log(empty(), V, 'mon', 0, '45x10 45x10 40x10 40x10');
  const h = hint(d, V2, 'mon', 0);
  assert.deepEqual([h.w, h.reps, h.why], [45, [10, 10, 8, 8], 'even']);
  assert.equal(summary(d, V, 'mon').rows[0].next, null);
});

test('после прибавки повторов ждём меньше, но не меньше нижней границы', () => {
  const h = hint(log(empty(), S, 'mon', 0, '80x5 80x5 80x5 80x5'), '2027-01-04', 'mon', 0);
  assert.deepEqual([h.w, h.reps], [82.5, [3, 3, 3, 3]]);
});

test('сравнение идёт с прошлой неделей того же типа, а не с последней', () => {
  const d = log(log(empty(), V, 'mon', 0, '70x9 70x9 70x9 70x9'), S, 'mon', 0, '80x5 80x5 80x5 80x5');
  assert.deepEqual(hint(d, V2, 'mon', 0).prev[0], [70, 9]);
});

test('запись задним числом не подсматривает в будущее', () => {
  const d = log(empty(), V2, 'mon', 0, '90x10 90x10 90x10 90x10');
  assert.equal(hint(d, V, 'mon', 0).why, 'first');
});

test('упражнение без веса прибавляет повтор', () => {
  const h = hint(log(empty(), V, 'mon', 5, '0x15 0x15 0x15'), V2, 'mon', 5);
  assert.deepEqual([h.w, h.reps], [0, [16, 16, 16]]);
});

test('лёгкий день не портит историю недель', () => {
  const d = log(empty(), V, 'extra', 0, '5x15 5x15 5x15');
  assert.equal(suggest(d, S, 'mon', item(d, S, 'mon', 4)).why, 'calc');
  assert.equal(hint(d, S, 'extra', 0).w, 6);
});

test('замена: та же группа, похожее первым, без повторов; каждому упражнению есть чем заменить', () => {
  const list = workout(empty(), S, 'mon');
  const o = options(list, list[0]);
  assert.ok(o.length && o.every(id => EX[id].group === 'chest' && !list.some(x => x.id === id)));
  assert.equal(EX[o[0]].tag, 'press');
  for (const [day, d] of Object.entries(DAYS)) for (const type of ['S', 'V', 'X']) {
    if (!d[type]) continue;
    const l = d[type];
    for (const x of l) assert.ok(options(l, x).length, `${day} ${type} ${x.id}`);
  }
});

test('замена запоминается, но сделанное не переписывает', () => {
  const d = empty();
  d.swaps['mon.V.0'] = 'dumbbell-chest-press';
  assert.equal(item(d, V, 'mon', 0).id, 'dumbbell-chest-press');
  log(d, V, 'mon', 0, '20x10', 'bench-press');
  assert.equal(item(d, V, 'mon', 0).id, 'bench-press');
  assert.equal(item(d, V2, 'mon', 0).id, 'dumbbell-chest-press');
});

test('замена на один раз действует только на эту тренировку и сильнее постоянной', () => {
  const d = empty();
  d.swaps['mon.V.0'] = 'dumbbell-chest-press';
  d.sessions[sid(V, 'mon')] = { slots: {}, swaps: { 0: 'bench-press' } };
  assert.equal(item(d, V, 'mon', 0).id, 'bench-press');
  assert.equal(item(d, V2, 'mon', 0).id, 'dumbbell-chest-press');
  assert.equal(status(d, V, 'mon'), 'none');
  assert.equal(today(d, at('2026-12-15')).why, 'rest'); // одна замена ещё не тренировка, пропуска нет
});

test('итог: гантели считаются за обе, сравнение через две недели', () => {
  const d = log(empty(), S, 'mon', 1, '20x8 20x8 20x8');
  assert.equal(tonnage(workout(d, S, 'mon')), 960);
  const later = shift(S, 14);
  log(d, later, 'mon', 1, '22.5x8 22.5x8 22.5x8');
  const s = summary(d, later, 'mon');
  assert.deepEqual([s.kg, s.more, s.sets], [1080, 120, 3]);
  assert.deepEqual(s.rows, [{ id: 'incline-dumbbell-press', sets: [[22.5, 8], [22.5, 8], [22.5, 8]], next: 25, record: { set: [22.5, 8], gain: 1.125 } }]);
});

test('итог не ругает: без упражнения по желанию сравнение честное, меньше не пишем', () => {
  const d = full(empty(), V, 'mon');
  log(d, V, 'mon', 6, '20x12 20x12 20x12');
  full(d, V2, 'mon');
  assert.equal(summary(d, V2, 'mon').more, 0);
  assert.equal(summary(d, V, 'mon').more, 0);
  log(d, V2, 'mon', 0, '22.5x8 22.5x8 22.5x8 22.5x8');
  assert.equal(summary(d, V2, 'mon').more, 80);
});

test('рекорд: лучше всех прежних подходов, в первый раз рекорда нет', () => {
  const d = log(empty(), V, 'mon', 0, '60x10 60x10 60x10 60x10');
  assert.equal(summary(d, V, 'mon').rows[0].record, null);
  log(d, V2, 'mon', 0, '60x10 60x10 60x10 60x10');
  assert.equal(summary(d, V2, 'mon').rows[0].record, null);
  log(d, V2, 'mon', 0, '60x10 62.5x10 60x10 60x10');
  assert.deepEqual(summary(d, V2, 'mon').rows[0].record.set, [62.5, 10]);
  assert.equal(summary(d, V, 'mon').rows[0].record, null); // будущее не учитывается
  const b = log(log(empty(), V, 'mon', 5, '0x10'), V2, 'mon', 5, '0x12');
  assert.deepEqual(summary(b, V2, 'mon').rows[0].record.set, [0, 12]);
});

test('время тренировки: от первого подхода до последнего, странное не показываем', () => {
  const d = full(empty(), V, 'mon'), s = d.sessions[sid(V, 'mon')];
  assert.equal(summary(d, V, 'mon').minutes, null);
  Object.assign(s, { from: 1e12, to: 1e12 + 74 * 6e4 });
  assert.equal(summary(d, V, 'mon').minutes, 74);
  assert.equal(clean({ app: 'podhod', data: d }).sessions[sid(V, 'mon')].to, s.to);
  s.to = s.from + 9e7;
  assert.equal(summary(d, V, 'mon').minutes, null);
});

test('копия: мусор отбрасывается, чужой файл не принимается, слияние ничего не теряет', () => {
  assert.throws(() => clean({ hello: 1 }));
  assert.throws(() => clean(null));
  const good = log(empty(), V, 'mon', 0, '70x10 70x10');
  const raw = { app: 'podhod', data: JSON.parse(JSON.stringify(good)) };
  raw.data.sessions['2026-12-14/sun'] = { slots: {} };
  raw.data.sessions['2026-12-14/wed'] = { slots: { 0: { id: '<img>', sets: [[1, 1]] }, 1: { id: 'lat-pulldown', sets: [['a', 1]] } } };
  raw.data.swaps = { 'mon.V.0': 'nope', 'mon.V.1': 'pec-deck' };
  const c = clean(raw);
  assert.deepEqual(c.sessions, good.sessions);
  assert.deepEqual(c.swaps, { 'mon.V.1': 'pec-deck' });
  const mine = log(log(empty(), V, 'mon', 0, '75x10'), V, 'wed', 0, '50x10');
  const m = merge(mine, c);
  assert.equal(m.sessions[sid(V, 'mon')].slots[0].sets.length, 2);
  assert.ok(m.sessions[sid(V, 'wed')]);
});

test('список файлов для работы без интернета совпадает с тем, что лежит на диске', () => {
  const sw = readFileSync('sw.js', 'utf8');
  const files = JSON.parse(sw.match(/const FILES = (\{[\s\S]*?\});/)[1]), listed = Object.keys(files);
  for (const f of listed) {
    assert.ok(f === './' || existsSync(f), f);
    assert.match(files[f], /^[0-9a-f]{12}$/, f);
  }
  for (const f of [...readdirSync('img/exercises').map(x => `img/exercises/${x}`), ...readdirSync('js').map(x => `js/${x}`)]) assert.ok(listed.includes(f), f);
});
