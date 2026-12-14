// План тренировок и справочник упражнений. Здесь только данные.

// Понедельник, с которого считаются недели: эта неделя объёмная, следующая силовая, дальше через одну.
export const START = '2026-12-14';

export const TYPES = {
  V: { name: 'объёмная', full: 'Объёмная неделя', tip: 'легче вес, больше раз' },
  S: { name: 'силовая', full: 'Силовая неделя', tip: 'больше вес, меньше раз' },
};

// Название и цвет группы мышц. ink: цвет текста на этом фоне.
export const GROUPS = {
  chest: { name: 'Грудь', color: '#ff4a3d', ink: '#fff' },
  back: { name: 'Спина', color: '#2f86ff', ink: '#fff' },
  lowback: { name: 'Поясница', color: '#0e9090', ink: '#fff' },
  shoulders: { name: 'Плечи', color: '#a561ff', ink: '#fff' },
  quads: { name: 'Квадрицепс', color: '#6668ff', ink: '#fff' },
  glutes: { name: 'Ягодицы', color: '#ee48be', ink: '#fff' },
  biceps: { name: 'Бицепс', color: '#ffc01a', ink: '#17120a' },
  triceps: { name: 'Трицепс', color: '#ff8626', ink: '#17120a' },
  forearms: { name: 'Предплечья', color: '#ff6cac', ink: '#17120a' },
  abs: { name: 'Пресс', color: '#1fcde2', ink: '#06181b' },
  hamstrings: { name: 'Бицепс бедра', color: '#a0da2b', ink: '#121a05' },
  calves: { name: 'Икры', color: '#25d798', ink: '#04190f' },
};

// kind: bar штанга или диски, db гантели (вес одной), machine тренажёр или блок, body свой вес.
// inc: прибавка, когда все повторы сделаны. from: с чего начать, если записей ещё нет.
// tag: похожие упражнения, при замене они идут первыми.
const ex = (name, group, tag, kind, inc, from) => ({ name, group, tag, kind, inc, from });
export const EX = {
  'bench-press': ex('Жим штанги лёжа', 'chest', 'press', 'bar', 2.5, 40),
  'incline-dumbbell-press': ex('Жим гантелей на наклонной', 'chest', 'press', 'db', 2.5, 12.5),
  'plate-loaded-incline-chest-press': ex('Жим на наклонной в тренажёре', 'chest', 'press', 'bar', 2.5, 20),
  'dumbbell-chest-press': ex('Жим гантелей лёжа', 'chest', 'press', 'db', 2.5, 12.5),
  'pec-deck': ex('Сведение рук в «бабочке»', 'chest', 'fly', 'machine', 2.5, 25),
  'cable-crossover': ex('Сведение рук в кроссовере', 'chest', 'fly', 'machine', 2.5, 10),

  'machine-row': ex('Тяга к поясу с упором грудью', 'back', 'row', 'machine', 2.5, 35),
  'machine-high-row': ex('Рычажная тяга сверху', 'back', 'down', 'bar', 2.5, 30),
  'lat-pulldown': ex('Тяга верхнего блока', 'back', 'down', 'machine', 2.5, 40),
  'close-grip-lat-pulldown': ex('Тяга сверху узким хватом', 'back', 'down', 'machine', 2.5, 35),
  'straight-arm-pulldown': ex('Тяга прямыми руками', 'back', 'iso', 'machine', 2.5, 20),
  'pull-up': ex('Подтягивания', 'back', 'down', 'body', 0, 0),

  // поясницу качаем только без веса и не тягами: штанга и наклоны нагружают позвоночник
  'back-extensions': ex('Разгибания спины', 'lowback', 'ext', 'body', 0, 0),
  'bird-dog': ex('Птица-собака', 'lowback', 'floor', 'body', 0, 0),

  'lateral-raises': ex('Гантели в стороны', 'shoulders', 'side', 'db', 1, 6),
  'machine-lateral-raise': ex('Руки в стороны в тренажёре', 'shoulders', 'side', 'machine', 2.5, 15),
  'reverse-pec-deck': ex('Обратная «бабочка»', 'shoulders', 'rear', 'machine', 2.5, 15),
  'face-pulls': ex('Тяга каната к лицу', 'shoulders', 'rear', 'machine', 2.5, 15),
  'dumbbell-shoulder-press': ex('Жим гантелей сидя', 'shoulders', 'press', 'db', 2.5, 12.5),
  'shoulder-press-machine': ex('Жим вверх в тренажёре', 'shoulders', 'press', 'bar', 2.5, 20),

  'incline-dumbbell-curl': ex('Сгибания на наклонной скамье', 'biceps', 'curl', 'db', 1, 8),
  'hammer-curls': ex('«Молотки» с гантелями', 'biceps', 'curl', 'db', 1, 10),
  'preacher-curl': ex('Сгибания на скамье Скотта', 'biceps', 'curl', 'bar', 2.5, 15),
  'cable-curl': ex('Сгибания на нижнем блоке', 'biceps', 'curl', 'machine', 2.5, 15),
  'machine-preacher-curl': ex('Бицепс в тренажёре', 'biceps', 'curl', 'machine', 2.5, 15),

  'close-grip-bench-press': ex('Жим лёжа узким хватом', 'triceps', 'press', 'bar', 2.5, 30),
  'tricep-pushdowns': ex('Разгибания рук на блоке', 'triceps', 'ext', 'machine', 2.5, 20),
  'cable-overhead-triceps-extension': ex('Разгибания из-за головы', 'triceps', 'ext', 'machine', 2.5, 15),
  'machine-triceps-extension': ex('Трицепс в тренажёре', 'triceps', 'ext', 'machine', 2.5, 20),

  'wrist-curl': ex('Кисти со штангой', 'forearms', 'wrist', 'bar', 2.5, 15),
  'dumbbell-wrist-curl': ex('Кисти с гантелями', 'forearms', 'wrist', 'db', 1, 8),

  'cable-crunch': ex('Скручивания на блоке', 'abs', 'crunch', 'machine', 2.5, 25),
  'machine-abdominal-crunch': ex('Скручивания в тренажёре', 'abs', 'crunch', 'machine', 2.5, 25),
  'hanging-leg-raise': ex('Подъём ног в висе', 'abs', 'raise', 'body', 0, 0),

  'leg-press': ex('Жим ногами', 'quads', 'press', 'bar', 5, 80),
  'seated-leg-press': ex('Жим ногами сидя', 'quads', 'press', 'machine', 5, 60),
  'leg-extension': ex('Разгибания ног', 'quads', 'iso', 'machine', 5, 30),
  'leg-curl': ex('Сгибания ног лёжа', 'hamstrings', 'curl', 'machine', 5, 25),
  'seated-leg-curl': ex('Сгибания ног сидя', 'hamstrings', 'curl', 'machine', 5, 25),
  'hip-thrust-machine': ex('Ягодичный мостик в тренажёре', 'glutes', 'thrust', 'bar', 5, 40),
  'hip-thrusts': ex('Мостик со штангой', 'glutes', 'thrust', 'bar', 5, 40),
  'hip-abduction-machine': ex('Разведение ног в тренажёре', 'glutes', 'iso', 'machine', 5, 35),
  'leg-press-calf-raise': ex('Носки в жиме ногами', 'calves', 'calf', 'bar', 5, 60),
  'seated-calf-raise-machine': ex('Носки сидя', 'calves', 'calf', 'bar', 5, 20),
};

// Что считать весом: у свободной штанги гриф тоже вес, в рычажных тренажёрах считаются только блины.
const BARBELL = ['bench-press', 'close-grip-bench-press', 'preacher-curl', 'wrist-curl', 'hip-thrusts'];
export const counted = id => ({ db: 'Вес одной гантели', bar: BARBELL.includes(id) ? 'Вес вместе с грифом' : 'Вес всех блинов, без самого тренажёра' })[EX[id].kind];

// Строка плана: упражнение, подходы, повторы от и до. Последняя в списке делается, если есть время.
const row = (id, sets, lo, hi) => ({ id, sets, lo, hi });
export const DAYS = {
  mon: {
    tab: 'Пн', name: 'Понедельник', at: 0, title: 'Грудь и бицепс', hero: { S: 'pec-deck', V: 'cable-crossover' },
    S: [row('bench-press', 4, 3, 5), row('incline-dumbbell-press', 3, 6, 8), row('pec-deck', 3, 10, 12), row('incline-dumbbell-curl', 3, 6, 8), row('lateral-raises', 3, 12, 15), row('cable-crunch', 3, 10, 12), row('hammer-curls', 3, 10, 12)],
    V: [row('bench-press', 4, 8, 10), row('plate-loaded-incline-chest-press', 3, 10, 12), row('cable-crossover', 3, 12, 15), row('preacher-curl', 3, 10, 12), row('machine-lateral-raise', 3, 15, 20), row('hanging-leg-raise', 3, 10, 15), row('hammer-curls', 3, 12, 15)],
  },
  wed: {
    tab: 'Ср', name: 'Среда', at: 2, title: 'Спина и трицепс', hero: { S: 'machine-row', V: 'machine-high-row' },
    S: [row('machine-row', 4, 5, 6), row('lat-pulldown', 3, 6, 8), row('close-grip-bench-press', 3, 6, 8), row('tricep-pushdowns', 3, 10, 12), row('reverse-pec-deck', 3, 12, 15), row('wrist-curl', 3, 10, 12), row('straight-arm-pulldown', 3, 10, 12)],
    V: [row('machine-row', 4, 8, 10), row('close-grip-lat-pulldown', 3, 10, 12), row('machine-high-row', 3, 10, 12), row('cable-overhead-triceps-extension', 3, 12, 15), row('face-pulls', 3, 15, 20), row('dumbbell-wrist-curl', 3, 15, 20), row('machine-triceps-extension', 3, 12, 15)],
  },
  fri: {
    tab: 'Пт', name: 'Пятница', at: 4, title: 'Ноги и плечи', hero: { S: 'leg-extension', V: 'leg-press' },
    S: [row('leg-press', 4, 6, 8), row('hip-thrust-machine', 3, 6, 8), row('leg-curl', 3, 8, 10), row('dumbbell-shoulder-press', 3, 6, 8), row('leg-extension', 3, 10, 12), row('leg-press-calf-raise', 3, 8, 10), row('lateral-raises', 3, 12, 15)],
    V: [row('leg-press', 4, 10, 12), row('hip-thrust-machine', 3, 10, 12), row('seated-leg-curl', 3, 12, 15), row('shoulder-press-machine', 3, 10, 12), row('leg-extension', 3, 15, 20), row('seated-calf-raise-machine', 3, 15, 20), row('hip-abduction-machine', 3, 15, 20)],
  },
  // Лёгкий день одинаковый в обе недели, у него своя история весов (тип X).
  extra: {
    tab: 'Доп.', name: 'Дополнительный день', at: null, title: 'Лёгкий день', hero: { X: 'lateral-raises' },
    X: [row('lateral-raises', 3, 12, 15), row('reverse-pec-deck', 3, 12, 15), row('hammer-curls', 3, 12, 15), row('tricep-pushdowns', 3, 12, 15), row('seated-leg-curl', 3, 12, 15), row('seated-calf-raise-machine', 3, 15, 20), row('back-extensions', 3, 12, 15), row('machine-abdominal-crunch', 3, 12, 15)],
  },
};
export const DAY_IDS = ['mon', 'wed', 'fri', 'extra'];

// С чем сравнить всё поднятое: тонны и что столько весит. Ракеты и самолёты со всем топливом и грузом.
export const THINGS = [
  [1.5, 'легковая машина'], [6, 'слон'], [18, 'полный автобус'], [40, 'гружёная фура'], [79, 'Боинг 737'], [150, 'синий кит'], [202, 'Царь-колокол'], [312, 'ракета «Союз»'],
  [420, 'космическая станция МКС'], [575, 'Аэробус A380'], [810, 'самый большой БелАЗ'], [1420, 'ракета Falcon Heavy'], [2000, 'космический шаттл'], [2900, 'лунная ракета «Сатурн-5»'], [7300, 'Эйфелева башня'],
];

// Короткий совет в «Технике», где без него легко ошибиться.
export const TIPS = {
  'back-extensions': 'Поднимайся плавно, пока тело не станет прямым, дальше не прогибайся. Вес не нужен.',
  'bird-dog': 'Вытяни правую руку и левую ногу, потом наоборот. Вместе это один повтор. Поясницу не прогибай.',
};

// Как искать видео, если короткое название из приложения для поиска не подходит.
export const FIND = {
  'plate-loaded-incline-chest-press': 'жим вверх в хаммере на верх груди',
  'machine-row': 'тяга к поясу в тренажёре с упором в грудь',
  'machine-high-row': 'рычажная тяга сверху в хаммере',
  'close-grip-lat-pulldown': 'тяга верхнего блока узким параллельным хватом',
  'straight-arm-pulldown': 'пуловер на блоке прямыми руками стоя',
  'back-extensions': 'гиперэкстензия разгибание спины на наклонной скамье',
  'bird-dog': 'упражнение птица-собака на четвереньках',
  'lateral-raises': 'махи гантелями в стороны',
  'machine-lateral-raise': 'махи в стороны в тренажёре на средние дельты',
  'reverse-pec-deck': 'обратная бабочка на задние дельты',
  'face-pulls': 'тяга каната к лицу face pull',
  'shoulder-press-machine': 'жим от плеч сидя в тренажёре',
  'cable-curl': 'сгибание рук на нижнем блоке на бицепс',
  'machine-preacher-curl': 'сгибание рук на бицепс в тренажёре скамья Скотта',
  'cable-overhead-triceps-extension': 'разгибание рук из-за головы на блоке с канатом',
  'machine-triceps-extension': 'разгибание рук на трицепс в тренажёре сидя',
  'wrist-curl': 'сгибание запястий со штангой сидя',
  'dumbbell-wrist-curl': 'сгибание запястий с гантелями сидя',
  'cable-crunch': 'скручивания на верхнем блоке стоя на коленях',
  'hip-thrusts': 'ягодичный мостик со штангой на скамье',
  'hip-abduction-machine': 'разведение ног сидя в тренажёре',
  'leg-press-calf-raise': 'подъём на носки в тренажёре для жима ногами',
  'seated-calf-raise-machine': 'подъём на носки сидя в тренажёре',
};
