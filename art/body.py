"""Готовит фигуру для экрана «Прокачка»: серое тело и отдельный слой на каждую мышцу.

python -I art/body.py      нужны pillow, numpy, scipy
  art/source/lateral-raises-start.webp   исходник, тот же, что у «Гантелей в стороны»
  img/body/base.webp                     тело без подсветки
  img/body/<группа>.webp                 слой: закрашенная мышца на прозрачном, та же рамка

Приложение кладёт слои друг на друга и меняет их прозрачность по уровню мышцы.
"""
import json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import numpy as np
from PIL import Image
from scipy import ndimage as nd
import figures as F

OUT = F.ROOT / 'img/body'
AXIS = 512.7  # середина тела; контуры ниже для левой половины, правая зеркальная
QUAD = [[452, 338], [441, 372], [436, 412], [438, 452], [445, 478], [456, 486], [466, 476], [476, 486], [487, 476], [494, 448], [499, 410], [494, 372], [476, 342]]
MARKS = {
    'back': [('main', [[449, 214], [458, 219], [463, 232], [465, 250], [462, 268], [456, 262], [452, 240]])],
    'chest': [('main', [[509, 158], [490, 153], [466, 153], [449, 164], [443, 184], [447, 205], [460, 218], [480, 222], [498, 218], [509, 208]])],
    'shoulders': [('main', [[451, 147], [433, 152], [417, 164], [410, 186], [413, 204], [425, 203], [439, 190], [449, 168]])],
    'biceps': [('main', [[441, 196], [428, 207], [414, 211], [409, 230], [412, 249], [424, 254], [435, 240], [442, 218]])],
    'forearms': [('main', [[403, 258], [419, 262], [424, 280], [417, 308], [406, 342], [392, 344], [389, 315], [393, 282]])],
    'abs': [('main', [[510, 227], [495, 228], [486, 236], [484, 256], [485, 280], [489, 300], [497, 316], [510, 318]]),
            ('help', [[481, 240], [470, 246], [466, 262], [463, 282], [460, 300], [466, 312], [484, 314], [486, 300], [481, 280]])],  # косые, бледнее
    'quads': [('xray', QUAD), ('main', QUAD)],
    'calves': [('main', [[436, 541], [430, 560], [430, 582], [436, 606], [444, 622], [448, 596], [447, 560]]), ('main', [[470, 546], [477, 566], [476, 586], [468, 606], [463, 590], [464, 562]])],
}
GAP = [[433, 262], [441, 256], [449, 268], [453, 290], [455, 312], [446, 322], [440, 345], [434, 372], [426, 364], [414, 352], [421, 322], [427, 292]]  # тень между рукой и боком
both = lambda pts: [pts, [[2 * AXIS - x, y] for x, y in pts]]


def main():
    src = np.asarray(Image.open(F.SRC / 'lateral-raises-start.webp').convert('RGB'), float) / 255
    shapes = json.loads((F.ROOT / 'art/shapes.json').read_text('utf8')).get('lateral-raises', {}).get('start', {})
    a, bg = F.matte(src, (0, 0, 0), 0, shapes)
    shade = (F.area(src.shape[1::-1], both(GAP)) > .5) & (src.max(2) < .30)
    a = a * (1 - nd.gaussian_filter(nd.binary_opening(shade).astype(float), .7))
    lum = nd.median_filter(src.max(2), 3)
    grey = (src @ [.3, .5, .2])[..., None]
    body = src + (grey - src) * .85

    def finish(col):
        al = a[..., None]
        col = np.where(al < .999, np.clip((col - (1 - al) * bg[..., None]) / np.maximum(al, .05), 0, 1), col)
        t = np.clip((col.max(2, keepdims=True) - .3) / .35, 0, 1)
        return np.clip(F.rim(np.dstack([np.clip(col * (1 + .15 * t) + .012 * (1 - t), 0, 1), a.copy()]), lum), 0, 1)

    base = finish(body)
    ys, xs = np.where(base[..., 3] > .35)
    box = np.s_[ys.min() - 2:ys.max() + 3, xs.min() - 2:xs.max() + 3]
    OUT.mkdir(parents=True, exist_ok=True)

    def save(p, name, q):
        im = Image.fromarray((p[box] * 255).round().astype('uint8'))
        im.save(OUT / f'{name}.webp', quality=q, alpha_quality=90, method=6)
        print(name, *im.size, (OUT / f'{name}.webp').stat().st_size)

    save(base, 'base', 86)
    for group, parts in MARKS.items():
        marks = {}
        for kind, pts in parts:
            marks.setdefault(kind, []).extend(both(pts))
        p = finish(F.tint(body, F.COLORS[group], marks))
        # вне мышцы слой совпадает с телом, поэтому край можно взять с запасом и размыть
        on = nd.binary_dilation(np.abs(p[..., :3] - base[..., :3]).max(2) > .02, iterations=1)
        p[..., 3] = np.minimum(base[..., 3], nd.gaussian_filter(on.astype(float), .6))
        p[..., :3] *= p[..., 3:] > 0
        save(p, group, 84)


if __name__ == '__main__':
    main()
