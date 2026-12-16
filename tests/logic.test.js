import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { DAYS, EX, GROUPS, THINGS } from '../js/plan.js';
import { beats, clean, empty, gain, game, grew, growth, history, levelOf, merge, mondayOf, need, options, shift, sid, stars, status, suggest, summary, today, tonnage, weekType, workout } from '../js/logic.js';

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

test('план: 6 обязательных и 1 по желанию, все группы за три основных дня, поясница только в лёгкий', () => {
  for (const type of ['S', 'V']) {
    const groups = new Set();
    for (const day of ['mon', 'wed', 'fri']) {
      const rows = DAYS[day][type];
      assert.equal(rows.length, 7);
      assert.equal(new Set(rows.map(r => r.id)).size, 7);
      rows.slice(0, 6).forEach(r => groups.add(EX[r.id].group));
      assert.ok(rows.every(r => r.lo < r.hi && r.sets >= 3));
    }
    assert.deepEqual([...groups].sort(), Object.keys(GROUPS).filter(g => g !== 'lowback').sort());
  }
  const light = DAYS.extra.X.map(r => EX[r.id]), low = light.findIndex(e => e.group === 'lowback');
  assert.ok(low >= 0 && low < light.length - 1); // обязательная, а не «если есть время»
  for (const e of Object.values(EX)) if (e.group === 'lowback') assert.equal(e.kind, 'body');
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

test('уровни мышц: за подходы, а не за килограммы, и каждый следующий дороже', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6, 10].map(need), [1, 2, 6, 14, 24, 38, 122]);
  for (let l = 1; l < 40; l++) {
    assert.equal(levelOf(need(l)), l);
    assert.equal(levelOf(need(l) - 1), l - 1);
  }
  const light = log(empty(), V, 'mon', 0, '20x10 20x10 20x10'), heavy = log(empty(), V, 'mon', 0, '120x10 120x10 120x10');
  const a = game(light, new Date(2026, 11, 14)), b = game(heavy, new Date(2026, 11, 14));
  assert.equal(a.total, 2);
  assert.deepEqual(a.muscles, b.muscles);
  assert.deepEqual([a.muscles[0].group, a.muscles[0].level, a.muscles[0].left], ['chest', 2, 3]);
  assert.equal(a.muscles.length, Object.keys(GROUPS).length);
});

test('прокачка за тренировку: прибавка, новый уровень и перевешенный предмет', () => {
  const d = full(empty(), V, 'mon'), g = gain(d, V, 'mon'), chest = g.muscles.find(m => m.group === 'chest');
  assert.deepEqual([chest.add, chest.was, chest.level, chest.before], [10, 0, 3, 0]);
  full(d, V, 'wed');
  assert.deepEqual(gain(d, V, 'mon'), g); // следующая тренировка итог прошлой не меняет
  assert.equal(gain(d, V, 'fri').muscles.length, 0);
  const all = game(d, new Date(2026, 11, 16));
  assert.equal(Math.round(all.kg), Math.round(gain(d, V, 'wed').kg));
  for (const m of gain(d, V, 'wed').muscles) assert.equal(all.muscles.find(x => x.group === m.group).level, m.level);
});

test('поднятое сравнивается с вещами по порядку, цель всегда впереди', () => {
  THINGS.forEach(([t], i) => assert.ok(!i || t > THINGS[i - 1][0]));
  assert.equal(game(empty(), new Date(2026, 11, 14)).next.name, THINGS[0][1]);
  const d = log(empty(), V, 'mon', 0, '100x10 100x10'); // 2 т
  const g = game(d, new Date(2026, 11, 14));
  assert.deepEqual(g.things, [{ t: 1.5, name: THINGS[0][1], day: V }]);
  assert.equal(g.next.left, 4000);
  assert.equal(g.next.trips, 2);
  assert.equal(gain(d, V, 'mon').thing.t, 1.5);
  assert.ok(Math.abs(g.next.part - 0.5 / 4.5) < 1e-9);
  const huge = log(empty(), V, 'mon', 0, Array(12).fill('900x900').join(' '));
  assert.equal(game(huge, new Date(2026, 11, 14)).next, null);
});

test('недели подряд: две тренировки из трёх, текущая неделя серию не рвёт, пропуск недели рвёт', () => {
  const d = empty(), on = (week, ...days) => days.forEach(x => full(d, week, x)), at = (k, n = 0) => new Date(`${shift(k, n)}T12:00`);
  const w = i => shift(V, i * 7), count = t => { const { weeks, best } = game(d, t); return [weeks, best]; };
  on(w(0), 'mon', 'wed', 'fri');
  on(w(1), 'mon', 'fri');
  assert.deepEqual(count(at(w(1), 5)), [2, 2]);
  on(w(2), 'mon');
  assert.deepEqual(count(at(w(2), 1)), [2, 2]);
  assert.deepEqual(count(at(w(3), 0)), [0, 2]);
  on(w(2), 'extra');
  assert.deepEqual(count(at(w(3), 0)), [3, 3]);
  log(d, w(3), 'mon', 0, '50x5');
  log(d, w(3), 'wed', 0, '50x5');
  assert.deepEqual(count(at(w(4), 0)), [0, 3]); // по одному упражнению за раз это ещё не тренировки
});

test('задания недели: всегда три, выполнимые по плану и одинаковые всю неделю', () => {
  const d = empty();
  const ask = (week, n = 0) => game(d, new Date(`${shift(week, n)}T12:00`)).quests;
  const what = q => q.map(({ kind, group, of }) => [kind, group, of]);
  const muscles = new Set();
  for (let i = 0; i < 12; i++) {
    const week = shift(V, i * 7), before = what(ask(week));
    assert.equal(before.length, 3);
    assert.ok(ask(week).every(q => !q.done && q.n === 0));
    const m = ask(week)[1];
    muscles.add(m.group);
    // всё обязательное и всё по желанию: задание на мышцу обязано закрыться
    for (const day of ['mon', 'wed', 'fri', 'extra']) {
      for (const x of workout(d, week, day)) log(d, week, day, x.slot, Array(x.sets).fill(`${20 + i}x${x.hi}`).join(' '));
      assert.deepEqual(what(ask(week, 6)), before);
    }
    assert.ok(ask(week, 6).every(q => q.done), JSON.stringify(ask(week, 6)));
  }
  assert.ok(muscles.size >= 3, [...muscles].join());
  assert.equal(stars(d), 36);
});

test('задания недели: одних обязательных упражнений на мышцу мало, нужно ещё одно', () => {
  const d = empty();
  for (const day of ['mon', 'wed', 'fri']) full(d, V, day);
  const [days, muscle] = game(d, at(V)).quests;
  assert.ok(days.done);
  assert.equal(muscle.n, muscle.must);
  assert.ok(!muscle.done && muscle.of > muscle.must);
  const row = DAYS[muscle.more.day][muscle.more.day === 'extra' ? 'X' : 'V'].findIndex(r => EX[r.id].group === muscle.group);
  assert.ok(row >= 0);
});

test('задание засчитывается той тренировке, которая его закрыла', () => {
  const d = empty();
  for (const day of ['mon', 'wed', 'fri']) full(d, V, day);
  const kinds = day => gain(d, V, day).quests.map(q => q.kind);
  assert.deepEqual(kinds('wed').includes('days'), false);
  assert.ok(kinds('fri').includes('days'));
  assert.equal(gain(d, V, 'fri').all, false);
});

test('прибавки и рекорды в заданиях считаются так же, как в итоге тренировки', () => {
  const d = empty();
  for (const [week, w] of [[V, 40], [S, 45], [V2, 42.5], ['2027-01-04', 47.5]]) for (const day of ['mon', 'wed', 'fri']) for (const x of workout(d, week, day)) if (!x.extra) log(d, week, day, x.slot, Array(x.sets).fill(`${w}x${x.slot % 2 ? x.hi : x.lo}`).join(' '));
  const week = '2027-01-04', rows = ['mon', 'wed', 'fri'].flatMap(day => summary(d, week, day).rows);
  const q = game(d, at(week)).quests[2];
  assert.equal(weekType(week), 'S');
  const want = { up: rows.filter(r => r.next !== null).length, records: rows.filter(r => r.record).length }[q.kind];
  assert.equal(q.n, Math.min(q.of, want), q.kind);
  assert.ok(want > 0);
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
  for (const f of [...readdirSync('img/exercises').map(x => `img/exercises/${x}`), ...readdirSync('img/body').map(x => `img/body/${x}`), ...readdirSync('js').map(x => `js/${x}`)]) assert.ok(listed.includes(f), f);
});

test('рост: записи по порядку, объёмные и силовые недели сравниваются отдельно', () => {
  const data = log(log(log(log(empty(), V, 'mon', 0, '40x10 40x10 40x10 40x10'), S, 'mon', 0, '47.5x5 47.5x5 47.5x4 45x5'), V2, 'mon', 0, '42.5x9 42.5x8'), '2027-01-04', 'mon', 0, '50x4');
  const g = growth(data, 'bench-press');
  assert.deepEqual(g.list.map(x => x.v), [40, 47.5, 42.5, 50]);
  assert.deepEqual(g.list.map(x => x.day), [V, S, V2, '2027-01-04']);
  assert.deepEqual(g.lines.map(l => [l.lo, l.hi, l.list.length, l.up]), [[3, 5, 2, 2.5], [8, 10, 2, 2.5]]);
  assert.equal(g.main.lo, 3);
  assert.equal(g.up, 2.5);
});

test('рост: пока сравнить не с чем, его нет, а первая же пара записей его даёт', () => {
  const data = log(log(empty(), V, 'mon', 0, '40x10'), S, 'mon', 0, '47.5x5');
  assert.equal(growth(data, 'bench-press').up, null);
  log(data, V2, 'mon', 0, '37.5x10');
  const g = growth(data, 'bench-press');
  assert.equal(g.main.lo, 8);
  assert.equal(g.up, -2.5);
  assert.deepEqual(growth(empty(), 'bench-press'), { id: 'bench-press', list: [], lines: [], main: undefined, up: null });
});

test('рост: без веса считаются повторы, лёгкий день попадает к тем же повторам, день берётся по времени записи', () => {
  const data = log(log(empty(), V, 'mon', 5, '0x10 0x12 0x9', 'hanging-leg-raise'), V2, 'mon', 5, '0x13 0x11', 'hanging-leg-raise');
  assert.equal(growth(data, 'hanging-leg-raise').up, 1);
  const slot = (week, day) => workout(empty(), week, day).find(x => x.id === 'lateral-raises').slot;
  log(log(data, S, 'fri', slot(S, 'fri'), '8x15'), S, 'extra', slot(S, 'extra'), '9x15');
  data.sessions[sid(S, 'extra')].from = +new Date('2026-12-27T12:00');
  const g = growth(data, 'lateral-raises');
  assert.equal(g.lines.length, 1);
  assert.deepEqual(g.list.map(x => x.day), ['2026-12-25', '2026-12-27']);
});

test('рост: рекорды те же, что в итоге тренировки, а в общем списке только записанное', () => {
  const data = empty(), weeks = [V, S, V2, '2027-01-04', '2027-01-11'];
  weeks.forEach((week, i) => ['mon', 'wed', 'fri'].forEach(day => {
    for (const x of workout(data, week, day)) log(data, week, day, x.slot, `${20 + (i * 7 + x.slot * 3) % 11}x${x.lo} 20x${x.hi}`);
  }));
  for (const week of weeks) for (const day of ['mon', 'wed', 'fri']) for (const r of summary(data, week, day).rows) {
    assert.equal(history(data, r.id).find(x => x.k === sid(week, day)).record, !!r.record, `${week} ${day} ${r.id}`);
  }
  const list = grew(data);
  assert.ok(list.length > 20 && list.every(g => g.list.length));
  assert.equal(new Set(list.map(g => g.id)).size, list.length);
  assert.deepEqual(grew(empty()), []);
});

test('рекорд сразу: только подход лучше всех прежних и всех сегодняшних, первый раз не считается', () => {
  const data = log(empty(), V, 'mon', 0, '40x10 40x9');
  const won = i => beats(data, V2, 'mon', item(data, V2, 'mon', 0), i);
  assert.equal(beats(data, V, 'mon', item(data, V, 'mon', 0), 0), false);
  log(data, V2, 'mon', 0, '42.5x10 42.5x10 45x10 40x10');
  assert.deepEqual([0, 1, 2, 3].map(won), [false, false, true, false]);
  log(data, V2, 'mon', 0, '42.5x10');
  assert.equal(won(0), true);
  log(data, V2, 'mon', 0, '40x10');
  assert.equal(won(0), false);
  log(data, V, 'mon', 5, '0x10', 'hanging-leg-raise');
  log(data, V2, 'mon', 5, '0x11', 'hanging-leg-raise');
  assert.equal(beats(data, V2, 'mon', item(data, V2, 'mon', 5), 0), true);
});

test('каждую мышцу видно на фигуре хотя бы с одной стороны', () => {
  for (const g of Object.keys(GROUPS)) assert.ok(existsSync(`img/body/${g}.webp`) || existsSync(`img/body/rear-${g}.webp`), g);
  const code = readFileSync('js/app.js', 'utf8'), list = n => code.match(new RegExp(`const ${n} = \\[(.+)\\];`))[1].match(/\w+/g);
  const files = readdirSync('img/body').filter(f => !f.includes('base')).map(f => f.replace('.webp', ''));
  assert.deepEqual([...list('FRONT'), ...list('REAR').map(g => `rear-${g}`)].sort(), files.sort());
});

test('рекорд сравнивается с тем, что было раньше по времени, а не по плану', () => {
  const data = empty(), was = (day, h) => +new Date(`${day}T${h}:00`), put = (k, from, slot, id, sets) => (data.sessions[k] = { from, to: from + 36e5, slots: { [slot]: { id, sets } } });
  put('2026-12-21/mon', was('2026-12-21', '19:00'), 4, 'lateral-raises', [[8, 12]]);
  put('2026-12-21/extra', was('2026-12-23', '19:00'), 0, 'lateral-raises', [[12, 12]]);
  put('2026-12-21/fri', was('2026-12-25', '19:00'), 6, 'lateral-raises', [[10, 12]]);
  const row = workout(data, '2026-12-21', 'fri').find(x => x.slot === 6);
  assert.equal(beats(data, '2026-12-21', 'fri', row, 0), false);
  assert.equal(summary(data, '2026-12-21', 'fri').rows[0].record, null);
  assert.deepEqual(history(data, 'lateral-raises').map(p => p.record), [false, true, false]);
});

test('история: нулевой вес и строка, которой больше нет в плане', () => {
  const data = empty();
  data.sessions['2026-12-14/mon'] = { slots: { 0: { id: 'bench-press', sets: [[0, 10]] }, 9: { id: 'pec-deck', sets: [[20, 12], [20, 9]] } } };
  data.sessions['2026-12-28/mon'] = { slots: { 0: { id: 'bench-press', sets: [[40, 10]] } } };
  assert.ok(summary(data, '2026-12-28', 'mon').rows[0].record);
  assert.equal(history(data, 'bench-press').at(-1).record, true);
  assert.deepEqual(history(data, 'pec-deck').map(p => [p.lo, p.hi]), [[9, 12]]);
});

test('поясница копит уровень, но в задания недели не попадает', () => {
  const data = empty();
  for (const week of [V, S, V2]) {
    log(data, week, 'extra', 6, '0x12 0x12 0x12');
    assert.equal(item(data, week, 'extra', 6).id, 'back-extensions');
    for (const now of [week, shift(week, 7), shift(week, 14)]) assert.ok(game(data, at(now)).quests.every(q => q.group !== 'lowback'));
  }
  assert.equal(game(data, at(V2)).muscles.find(m => m.group === 'lowback').sets, 9);
  assert.deepEqual(options(workout(empty(), V, 'extra'), item(empty(), V, 'extra', 6)), ['bird-dog']);
  assert.deepEqual(hint(data, '2027-01-04', 'extra', 6).reps, [13, 13, 13]);
});

test('пропущенный подход: упражнение закрыто, но прибавки нет, в итог и в копию идёт как пропуск', () => {
  const data = log(empty(), V, 'mon', 0, '60x10 60x10 60x10');
  data.sessions[sid(V, 'mon')].slots[0].sets.push(0);
  const x = item(data, V, 'mon', 0);
  assert.deepEqual([x.done, x.skip, x.full, x.list[3]], [3, 1, true, 0]);
  assert.equal(summary(data, V, 'mon').rows[0].next, null);
  assert.equal(summary(data, V, 'mon').rows[0].sets.length, 3);
  assert.equal(hint(data, V2, 'mon', 0).w, 60);
  const back = clean({ app: 'podhod', data: { sessions: data.sessions } });
  assert.deepEqual(back.sessions[sid(V, 'mon')].slots[0].sets, [[60, 10], [60, 10], [60, 10], 0]);
  // упражнение, где все подходы пропущены, тоже закрыто, но тренировку начатой не делает
  const none = empty();
  none.sessions[sid(V, 'mon')] = { slots: { 0: { id: 'bench-press', sets: [0, 0, 0, 0] } } };
  assert.equal(item(none, V, 'mon', 0).full, true);
  assert.equal(status(none, V, 'mon'), 'none');
});
