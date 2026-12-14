"""Готовит рисунки упражнений: вырезает фигуру с тренажёром из чёрного фона и подсвечивает рабочие мышцы.

python -I art/figures.py [id ...]      нужны pillow, numpy, scipy
  art/source/<id>-<start|end>.webp     исходники (CC0, github.com/hitmanrepo/open-exercise-illustrations)
  art/marks.json                       контуры мышц в пикселях исходника
  art/shapes.json                      контуры тренажёров, которые не отличить от фона: keep оставить, drop убрать;
                                       solid тень на теле, которую чистка края принимает за кайму
  img/exercises/<id>-<start|end>.webp  результат: прозрачный фон, у start и end одна и та же рамка

Мышцы: main главная, насыщенная, ярче всего в середине брюшка; help помогающие, бледные;
xray и xhelp то же, но мышца закрыта снарядом или шортами и просвечивает сквозь них.
"""
import json, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

ROOT = Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / 'art/source', ROOT / 'img/exercises'
COLORS = {
    'chest': '#ff2a26', 'shoulders': '#a94bff', 'back': '#1486ff', 'biceps': '#ffbe0b', 'triceps': '#ff7411',
    'forearms': '#ff5fa2', 'abs': '#10cfe6', 'glutes': '#ff2fc0', 'quads': '#5a5cff', 'hamstrings': '#9be01f', 'calves': '#18dc9a',
    'lowback': '#0aa5a2',
}
SS = 3  # сглаживание краёв
SIDE = 760  # предел стороны готовой картинки
RIM = 10  # ширина тёмной каймы вокруг тела, точек исходника
# полосы-дефекты по краям некоторых исходников: слева, сверху, снизу
TRIM = {'bench-press-start': (0, 0, 7), 'close-grip-bench-press-start': (0, 0, 35), 'dumbbell-chest-press-end': (0, 5, 0), 'machine-triceps-extension-end': (8, 0, 0)}
CUT_LEFT = {'seated-leg-press': 45}  # левее этого столбца на исходнике дефект


def step(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# --- подсветка мышц ---

def spline(pts, n=10):
    p = np.asarray(pts, float)
    a, b, c, d = np.roll(p, 1, 0), p, np.roll(p, -1, 0), np.roll(p, -2, 0)
    t = np.linspace(0, 1, n, endpoint=False)[:, None, None]
    q = .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3)
    return q.transpose(1, 0, 2).reshape(-1, 2)


def mask(size, pts):
    m = Image.new('L', (size[0] * SS, size[1] * SS))
    ImageDraw.Draw(m).polygon([tuple(v * SS) for v in spline(pts)], fill=255)
    return np.asarray(m.resize(size, Image.LANCZOS), float) / 255


def tint(rgb, color, marks):
    size = rgb.shape[1], rgb.shape[0]
    lum = rgb @ [.3, .5, .2]
    body = step(nd.gaussian_filter(lum, .6), .30, .42)
    crisp = np.clip(lum + 1.5 * (lum - nd.gaussian_filter(lum, 7)), 0, 1)  # рельеф мышцы заметнее
    col = np.array([int(color[i:i + 2], 16) for i in (1, 3, 5)]) / 255
    deep, out = col**1.5 * .62, rgb.copy()
    for kind in ('xhelp', 'xray', 'help', 'main'):
        for pts in marks.get(kind, []):
            m = mask(size, pts) * (1 - body if kind[0] == 'x' else body)
            if m.max() < .5:
                print('  пустая маска', kind)
                continue
            dist = nd.distance_transform_edt(m > .5)
            belly = step(dist / max(np.percentile(dist[dist > 0], 97), 1), 0, 1)  # 0 у края, 1 в середине
            edge = None
            if kind == 'help':
                a = m * .46
                paint = col * (.45 + .75 * step(crisp, .35, .95))[..., None]
            elif kind == 'main':
                a = m * (.80 + .20 * belly)
                shade = step(crisp, .38, .98)[..., None]
                vivid = deep * (1 - shade) + col * shade
                hot = belly[..., None]
                paint = vivid * (.84 + .30 * hot) + (1 - col) * .20 * hot * shade**3
                edge = np.clip(1 - dist / 1.9, 0, 1) * (m > .35)
            else:
                cloth = np.clip(lum / .2, .55, 1.5)  # складки и рисунок металла остаются видны
                a = m * (.66 if kind == 'xray' else .34)
                paint = (deep + (col - deep) * (.30 + .55 * belly)[..., None]) * cloth[..., None]
            out = out * (1 - a[..., None]) + np.clip(paint, 0, 1) * a[..., None]
            if edge is not None:
                e = (edge * .55)[..., None]
                out = out * (1 - e) + deep * .75 * e
    return np.clip(out, 0, 1)


# --- вырезание из фона ---

def big(m, n):
    """Оставляет только связные куски крупнее n точек."""
    lab, c = nd.label(m, np.ones((3, 3)))
    return np.isin(lab, 1 + np.where(nd.sum(m, lab, range(1, c + 1)) > n)[0]) if c else m


def blur(x, sy, sx):
    x = nd.gaussian_filter1d(x, sy, axis=0)
    for _ in range(3):
        x = nd.uniform_filter1d(x, int(sx) * 2 + 1, axis=1)
    return x


def backdrop(lum):
    """Яркость пустого фона и пола в каждой точке: сглаживает только там, где предметов нет."""
    h, w = lum.shape
    row = nd.gaussian_filter1d(np.percentile(lum, 30, axis=1), 1.5)
    rise = nd.gaussian_filter1d(np.diff(nd.gaussian_filter1d(row, 4)), 3)
    floor = int(np.argmax(rise[h // 2:]) + h // 2)  # строка, где начинается пол
    # стена почти ровная; если тренажёр занимает полстроки, средняя яркость строки уже не стена
    wall = np.percentile(lum[:max(floor - 30, 40)], 15) * 1.1 + .006
    row = np.where(np.arange(h) < floor - 22, np.minimum(row, wall), row)
    # пол освещён пятнами, но ровный: широкий кусок без перепадов не может быть ножкой тренажёра
    soft, win = nd.gaussian_filter(lum, 1), (5, 45)
    std = np.sqrt(np.maximum(nd.uniform_filter(soft**2, win) - nd.uniform_filter(soft, win)**2, 0))
    flat = (std < .011) & (lum < .26) & (np.arange(h)[:, None] > floor - 25)
    flat = nd.binary_dilation(flat, np.ones((1, 31))) & (np.abs(soft - nd.median_filter(soft, (1, 31))) < .012) & (lum < .26) & (np.arange(h)[:, None] > floor - 25)
    lab, _ = nd.label(flat)  # пол доходит до края рисунка, а ровные шорты и сиденья нет
    flat &= np.isin(lab, np.unique(np.r_[lab[:, 4], lab[:, -5], lab[-5]]))
    bg = np.repeat(row[:, None], w, 1)
    for k in range(14):
        m = ((lum - bg) < .024) & ((lum - bg) > -.08)
        m = (nd.binary_erosion(m, iterations=3) | flat).astype(float)
        s = (3, 90) if k < 5 else (4, 45) if k < 10 else (3, 22)
        n, wide = blur(m, *s), blur(m, 3, 260)
        near = blur(lum * m, *s) / np.maximum(n, 1e-6)
        far = np.where(wide > 1e-4, blur(lum * m, 3, 260) / np.maximum(wide, 1e-6), row[:, None])
        t = step(n, .02, .12)
        bg = near * t + far * (1 - t)
    return bg, floor


def area(size, polys):
    """Прямоугольные контуры тренажёров, в отличие от mask без скругления."""
    m = Image.new('L', (size[0] * SS, size[1] * SS))
    for p in polys:
        ImageDraw.Draw(m).polygon([(x * SS, y * SS) for x, y in p], fill=255)
    return np.asarray(m.resize(size, Image.LANCZOS), float) / 255


def matte(rgb, trim, left, shapes):
    raw = rgb.max(2)
    lum = nd.median_filter(raw, 3)
    h, w = lum.shape
    bg, floor = backdrop(lum)
    d = lum - bg
    body = big(lum > .36, 600)
    hard = big(d > .036, 700) | body
    out = np.zeros((h, w), bool)
    out[:, :max(trim[0], left, 3)] = out[:, -3:] = True
    out[:trim[1]] = True
    if trim[2]:
        out[-trim[2]:] = True
    hard &= ~out
    # отражение под ступнями: тёмное ниже нижней точки тела
    low = np.where(body.any(0), h - 1 - np.argmax(body[::-1], 0), -1)
    low = nd.maximum_filter1d(low, 45)
    mirror = (np.arange(h)[:, None] > low) & (low > floor - 10) & (lum < .33)
    hard = big(hard & ~mirror, 700)
    solid = nd.binary_closing(np.pad(hard, 8), iterations=3)[8:-8, 8:-8] & ~mirror | hard
    lab, c = nd.label(~solid)
    solid |= np.isin(lab, 1 + np.where(nd.sum(~solid, lab, range(1, c + 1)) < 120)[0])
    solid = nd.binary_opening(solid) | nd.binary_erosion(hard) | big(hard & (nd.uniform_filter(hard.astype(float), 5) > .3), 700)
    # край: доля между фоном и ближайшим цветом предмета
    inner = nd.binary_erosion(solid, iterations=3)
    near = nd.grey_dilation(np.where(solid, raw, 0), footprint=nd.iterate_structure(nd.generate_binary_structure(2, 1), 3))
    a = np.clip((raw - bg) / np.maximum(near - bg, .05), 0, 1)
    a = np.where(inner, 1, step(a, .12, .85) * step(nd.gaussian_filter(solid.astype(float), .8), .15, .6))
    # тёмные части тренажёров, слабо отличимые от стены, и провалы тени между ними: полупрозрачные, а не рваные
    away = nd.distance_transform_edt(~(big(d > .05, 500) | body))
    g = nd.gaussian_filter(d, 1.1)
    dim = np.maximum(step(g, .013, .04), step(-g, .006, .016)) * step(-away, -16, -4) * ~out
    a = np.maximum(a, dim)
    # мелкие просветы внутри тренажёра: это его собственная тень, заливаем
    gear = (a > .5) & (lum < .36)
    ring = nd.iterate_structure(nd.generate_binary_structure(2, 1), 7)
    shut = nd.binary_closing(np.pad(gear, 20), ring)[20:-20, 20:-20]
    lab, c = nd.label(~(shut | (a > .5)))
    shut |= np.isin(lab, 1 + np.where(nd.sum(~shut, lab, range(1, c + 1)) < w * h * .0035)[0])
    lone = nd.distance_transform_edt(~nd.binary_dilation(body, iterations=3)) > 3  # просвет между рукой и телом не трогать
    a = np.maximum(a, nd.gaussian_filter((shut & (lone | gear)).astype(float), .8))
    # на полу ножки тренажёров почти сливаются с фоном: вместо резкого края мягкая прозрачность
    flesh = nd.gaussian_filter(nd.binary_dilation(body, iterations=2).astype(float), .7)
    legs = step(nd.gaussian_filter(d, .9), .010, .062) * step(-away, -18, -5) * ~mirror * ~out
    t = step(np.arange(h), floor - 14, floor + 6)[:, None] * (1 - flesh)
    a = a * (1 - t) + np.minimum(1, legs) * t
    a = a * (1 - area((w, h), shapes.get('drop', [])))
    return np.maximum(a, area((w, h), shapes.get('keep', []))), bg


def figure(name, marks, shapes):
    rgb = np.asarray(Image.open(SRC / f'{name}.webp').convert('RGB'), float) / 255
    a, bg = matte(rgb, TRIM.get(name, (0, 0, 0)), CUT_LEFT.get(name.rsplit('-', 1)[0], 0), shapes)
    grey = (rgb @ [.3, .5, .2])[..., None]
    col = tint(rgb + (grey - rgb) * .85, COLORS[marks['group']], marks[name.rsplit('-', 1)[1]])  # синий блик студии убран
    al = a[..., None]
    col = np.where(al < .999, np.clip((col - (1 - al) * bg[..., None]) / np.maximum(al, .05), 0, 1), col)  # из края вычтен фон
    t = np.clip((col.max(2, keepdims=True) - .3) / .35, 0, 1)
    p = rim(np.dstack([np.clip(col * (1 + .15 * t) + .012 * (1 - t), 0, 1), a]), nd.median_filter(rgb.max(2), 3))
    p[..., 3] = np.maximum(p[..., 3], area((rgb.shape[1], rgb.shape[0]), shapes.get('solid', [])))
    return p


def disk(r):
    n = int(r) + 1
    y, x = np.mgrid[-n:n + 1, -n:n + 1]
    return y * y + x * x <= r * r


def rim(p, lum):
    """Убирает тёмную кайму вокруг тела: она осталась от чёрного фона, и на цвете фигура похожа на наклейку.

    Тёмная полоска между телом и пустотой стирается, а край тела сглаживается заново. Не трогаются толстые
    тёмные предметы (шорты, гантели, тренажёр) и тонкие, если они уходят от тела дальше каймы (тросы, рукояти).
    """
    a = p[..., 3]
    body = nd.binary_opening((lum > .40) & (a > .6), iterations=2)
    lab, c = nd.label(body)  # блестящие трубы тренажёра тоже светлые, но тонкие
    body = np.isin(lab, 1 + np.where(nd.maximum(nd.distance_transform_edt(body), lab, range(1, c + 1)) > 7)[0])
    body = nd.binary_propagation(body, mask=(lum > .27) & (a > .5) & nd.binary_dilation(body, iterations=5))
    far, near = nd.distance_transform_edt(~body, return_indices=True)
    dark = (a > .35) & ~body
    thick = nd.binary_opening(dark, disk(RIM * .55))
    # узкая щель между телом и тренажёром или внутри тренажёра, замкнутая со всех сторон: там тень, а не пустота
    lab, c = nd.label(np.pad(a < .35, 1, constant_values=True))
    lab = lab[1:-1, 1:-1]
    wide = nd.maximum(nd.distance_transform_edt(a < .35), lab, range(1, c + 1))
    for i in 1 + np.where(wide < RIM * .9)[0]:
        y, x = np.where(lab == i)
        if len(y) < 4000:
            box = np.s_[max(y.min() - RIM, 0):y.max() + RIM, max(x.min() - RIM, 0):x.max() + RIM]
            round_ = nd.binary_dilation(lab[box] == i, disk(RIM * .8)) & (lab[box] != i)
            if thick[box][round_].mean() > .3 or dark[box][round_].mean() > .93:
                hole = nd.binary_dilation(lab[box] == i, iterations=2) & ~body[box]
                a[box][hole] = 1
                dark[box][hole] = True
                p[..., :3][box][hole] *= .6
    keep = nd.binary_dilation(nd.binary_opening(dark, disk(RIM * .55)), disk(2.5)) & dark
    keep |= nd.binary_dilation(nd.binary_propagation(dark & (far > RIM + 2), mask=dark & (far > RIM * .45)), disk(2)) & dark
    band = ~body & (far <= RIM) & (a > 0) & ~keep
    band &= nd.distance_transform_edt(a >= .35) <= RIM + 2  # только у настоящей пустоты
    free = ~nd.binary_dilation(keep, disk(2))
    soft = step(nd.gaussian_filter(body.astype(float), 1.1), .25, .8)
    edge = (band | (body & (nd.distance_transform_edt(~band) < 3))) & free | band
    deep = nd.binary_erosion(body, disk(5))
    d, idx = nd.distance_transform_edt(~deep, return_indices=True)
    paint = edge & (d < 11)  # край берёт цвет тела чуть глубже, без примеси фона
    p[..., :3][paint] = p[idx[0], idx[1]][paint][:, :3] * .95
    p[..., 3] = np.where(edge, np.minimum(a, soft), a)
    crumbs = (p[..., 3] > .12) & ~big(p[..., 3] > .12, 300)
    p[..., 3][crumbs] = 0
    return p


def cut(p):
    """Стороны, где предмет срезан краем кадра: {поворот: где кончается рисунок}."""
    out = {}
    for k in (0, 1, 2):  # слева, сверху, справа
        solid = (p[..., 3] > .5).mean(1 if k == 1 else 0)
        near = np.where((solid[::-1] if k == 2 else solid)[:5] > .025)[0]
        if len(near):
            out[k] = int(near[0])
    return out


def fade(p, sides):
    """Вместо ровного среза предмет плавно уходит в темноту."""
    for k, at in sides.items():
        n = p.shape[0 if k == 1 else 1]
        t = np.clip((np.arange(n) - at) / 84, 0, 1)
        t = t * t * (3 - 2 * t)
        p[..., 3] *= t[:, None] if k == 1 else t[None] if k == 0 else t[None, ::-1]


def make(job):
    i, marks, shapes = job
    pair = [figure(f'{i}-{f}', marks, shapes.get(f, {})) for f in ('start', 'end')]
    h, w = np.min([p.shape[:2] for p in pair], 0)
    pair = [p[:h, :w] for p in pair]
    ys, xs = np.where(np.maximum(pair[0][..., 3], pair[1][..., 3]) > .35)
    y0, y1, x0, x1 = max(ys.min() - 2, 0), ys.max() + 3, max(xs.min() - 2, 0), xs.max() + 3
    sides = [cut(p) for p in pair]
    for p in pair:
        fade(p, {k: max(x.get(k, 0) for x in sides) for k in {**sides[0], **sides[1]}})
    for f, p in zip(('start', 'end'), pair):
        im = Image.fromarray((p[y0:y1, x0:x1] * 255).round().astype('uint8'))
        im.thumbnail((SIDE, SIDE), Image.LANCZOS)
        im.save(OUT / f'{i}-{f}.webp', quality=84, alpha_quality=90, method=6)
    return i, *im.size, *[('слева', 'сверху', 'справа')[k] + ' край кадра' for k in sorted({**sides[0], **sides[1]})]


def main():
    marks = json.loads((ROOT / 'art/marks.json').read_text('utf8'))
    shapes = json.loads((ROOT / 'art/shapes.json').read_text('utf8'))
    OUT.mkdir(parents=True, exist_ok=True)
    with ProcessPoolExecutor(8) as pool:
        for row in pool.map(make, [(i, marks[i], shapes.get(i, {})) for i in sys.argv[1:] or marks]):
            print(*row)


if __name__ == '__main__':
    main()
