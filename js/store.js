// Память телефона: всё хранится только здесь, в сеть ничего не уходит.
import { clean, empty, merge } from './logic.js';

const KEY = 'podhod';

function read() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    return d?.sessions ? { ...empty(), ...d } : empty();
  } catch {
    return empty();
  }
}

export const data = read();

/** Сохраняет сразу. Возвращает false, если телефон не дал записать (например, приватный режим). */
export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

// вторая открытая вкладка не должна затереть записи первой
addEventListener('storage', e => {
  if (e.key === KEY) {
    Object.assign(data, read());
    dispatchEvent(new Event('podhod:data'));
  }
});

export function copyFile(day) {
  const body = JSON.stringify({ app: 'podhod', saved: day, data: { sessions: data.sessions, swaps: data.swaps } });
  return new File([body], `podhod-${day}.json`, { type: 'application/json' });
}

export async function loadCopy(file) {
  const next = merge(data, clean(JSON.parse(await file.text())));
  const added = Object.keys(next.sessions).length - Object.keys(data.sessions).length;
  Object.assign(data, next);
  save();
  return added;
}
