"""Murs, sols et plafonds : hauteur -> couleur, normale, ORM. Tout est périodique, donc raccordable. Aucune image source."""
import os, sys
import numpy as np
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../GAME/3d/assets')
def noise(h, w, scale, beta=1.8, seed=0, aniso=(1, 1)):
    """Bruit fractal périodique dans [0,1] ; `scale` = plus grande longueur d'onde, en fraction de la largeur."""
    r = np.random.default_rng(seed); f = np.fft.rfft2(r.standard_normal((h, w)))
    fy = np.fft.fftfreq(h)[:, None] * w * aniso[0]; fx = np.fft.rfftfreq(w)[None] * w * aniso[1]; k = np.hypot(fy, fx); lo = 1 / scale
    n = np.fft.irfft2(f * np.where(k < lo, 0, np.maximum(k, lo) ** -beta), (h, w)); rank = (n - n.mean()) / n.std(); return np.clip(.5 + rank * .2, 0, 1)
step = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
mix = lambda a, b, t: a + (b - a) * (t[..., None] if np.ndim(a) == 1 or np.ndim(a) == 3 else t)
def blur(a, r): h, w = a.shape; fy, fx = np.fft.fftfreq(h)[:, None], np.fft.rfftfreq(w)[None]; return np.fft.irfft2(np.fft.rfft2(a) * np.exp(-2 * (np.pi * r * .8) ** 2 * (fx ** 2 + fy ** 2)), (h, w))
def save(name, col, height, rough, metal, metre, ao=1.0):
    """`height` en mètres, `metre` = pixels par mètre."""
    dx = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) * metre / 2; dy = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) * metre / 2
    n = np.stack([-dx, dy, np.ones_like(dx)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    cav = sum(np.clip((blur(height, r) - height) * k, 0, 1) for r, k in ((6, 90), (24, 45))); occ = np.clip(1 - cav * .7, .25, 1) * ao
    col = np.clip(col * (.45 + .55 * occ[..., None]), 0, 1); srgb = np.where(col < .0031308, col * 12.92, 1.055 * col ** (1 / 2.4) - .055)
    one = lambda a: np.broadcast_to(a, height.shape); orm = np.stack([one(occ), one(rough), one(metal)], -1)
    for k, a, q in (('color', srgb, 84), ('normal', n * .5 + .5, 90), ('orm', orm, 82)): Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{OUT}/{name}_{k}.webp', quality=q, method=6)
    print(name, height.shape)
def dist_rect(X, Y, x0, x1, y0, y1, r=.012):
    """Distance signée (m) au bord d'un rectangle arrondi : négative dedans."""
    qx = np.abs(X - (x0 + x1) / 2) - (x1 - x0) / 2 + r; qy = np.abs(Y - (y0 + y1) / 2) - (y1 - y0) / 2 + r; return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r
def wall(name, seed):
    w, h = 1024, 2048; W, H = 1.4, 3.1; X, Y = np.meshgrid((np.arange(w) + .5) / w * W, H - (np.arange(h) + .5) / h * H); N = lambda s, b=1.8, k=0, a=(1, 1): noise(h, w, s, b, seed * 31 + k, a)
    big, mid, fine = N(.6, 1.7, 1), N(.2, 1.6, 2), N(.03, 1.0, 3)
    panels = [(.006, 1.394, 2.36, 3.094), (.006, 1.394, 1.215, 2.35), (.006, .697, .17, 1.105), (.703, 1.394, .17, 1.105)]; d = np.min([dist_rect(X, Y, *p) for p in panels], 0)
    z = .006 * step(-d, -.002, .006) + (big - .5) * .005 + (fine - .5) * .0005
    rail = dist_rect(X, Y, -.1, 1.5, 1.115, 1.205, .02); z = np.where(rail < 0, .016 * step(-rail, 0, .016) + .004, z); skirt = Y < .16; z = np.where(skirt, .012 * step(.16 - Y, 0, .01) + (fine - .5) * .0006, z)
    bolts = np.zeros_like(X)
    for bx in (.05, .47, .93, 1.35):
        for by in (2.41, 3.04, 1.27, 2.3): q = np.hypot(X - bx, Y - by); z += .0035 * step(-q, -.014, -.009); bolts = np.maximum(bolts, step(-q, -.014, -.012)); z -= .0015 * (np.abs((X - bx) * np.cos(bx * 9 + by) + (Y - by) * np.sin(bx * 9 + by)) < .0016) * (q < .009)
    for s in (1, 2): a = N(.9, 1.5, 20 + s); z -= .0012 * step(-np.abs(a - .5), -.004, 0) * step(mid, .5, .62)     # fissures
    edge = step(-np.abs(d), -.02, 0); low = step(.9 - Y, 0, .8); scuff = step(Y, .5, .62) * step(.98 - Y, 0, .1)
    chip = step(N(.11, 1.35, 5) * .72 + N(.7, 2, 6) * .42 + edge * .15 + low * .09 + scuff * .05, .93, .95) * (rail > 0); z -= chip * .0014 * (rail > 0)
    paint = mix(np.array([.50, .50, .48]), np.array([.66, .66, .64]), big) * (.9 + .2 * fine[..., None]); col = mix(paint, mix(np.array([.2, .19, .175]), np.array([.34, .325, .3]), fine), chip)
    col = np.where(skirt[..., None], np.array([.085, .088, .09]) * (.8 + .5 * mid[..., None]), col); scr = step(N(.5, 1.1, 7, (9, .4)), .8, .86) * scuff; col = mix(col, np.array([.2, .2, .19]), scr * .5)
    r = np.random.default_rng(seed); drip = np.zeros_like(X)                                                          # coulures : partent d'un joint ou d'un boulon
    for _ in range(17):
        x0 = r.uniform(0, W); y0 = r.choice([2.35, 1.11, 2.3, 3.05]); L = r.uniform(.15, .95); wd = r.uniform(.003, .017); t = (y0 - Y) / L; xx = (X - x0 + (mid - .5) * .03 * t + W / 2) % W - W / 2; drip += r.uniform(.25, .8) * np.exp(-(xx / (wd * (1 - .4 * np.clip(t, 0, 1)))) ** 2) * (t > 0) * np.clip(1 - t, 0, 1) ** 1.3
    col = mix(col, np.array([.13, .07, .035]), np.clip(drip, 0, .9) * .9 * (rail > 0)); grime = np.clip(step(1.0 - Y, 0, 1.0) * (.25 + .9 * mid) + step(Y, 2.75, 3.1) * .45 * mid + step(-np.abs(d), -.03, 0) * .3 * mid, 0, .85); col = mix(col, np.array([.055, .05, .04]), grime * .7)
    metal = np.maximum(bolts * .8, step(-rail, -.001, .001) * .15); save(name, col, z, np.clip(.5 + .22 * big + chip * .35 + grime * .3 - bolts * .1, .25, 1), metal, w / W)
def floor():
    n = 1536; S = 2.8; X, Y = np.meshgrid((np.arange(n) + .5) / n * S, (np.arange(n) + .5) / n * S); N = lambda s, b=1.8, k=0, a=(1, 1): noise(n, n, s, b, 500 + k, a); big, mid, fine = N(.5, 1.7, 1), N(.12, 1.5, 2), N(.015, .8, 3); T = .7
    gx, gy = (X / T).astype(int), (Y / T).astype(int); r = np.random.default_rng(4); tone = r.uniform(.86, 1.1, (4, 4))[gy, gx]; tx, ty = r.normal(0, .0022, (2, 4, 4)); u, v = X % T - T / 2, Y % T - T / 2; e = T / 2 - np.maximum(np.abs(u), np.abs(v))
    z = .0035 * step(e, .002, .008) + tx[gy, gx] * u + ty[gy, gx] * v + (fine - .5) * .0005 + (big - .5) * .002; crack = np.zeros_like(X)
    for s in (1, 2): a = N(.45, 1.45, 10 + s); crack = np.maximum(crack, step(-np.abs(a - .5), -.003, 0) * step(big, .55, .68))
    z -= crack * .0016; chip = step(N(.07, 1.3, 5) * .7 + N(.6, 2, 7) * .4 + step(-e, -.03, 0) * .16, .9, .93); z -= chip * .0016; speck = step(N(.008, .2, 6), .78, .84)
    col = mix(np.array([.37, .38, .37]), np.array([.5, .51, .49]), mid) * tone[..., None]; col = mix(col, np.array([.14, .15, .15]), speck * .55); col = mix(col, np.array([.2, .185, .165]), chip * .9); col = mix(col, np.array([.04, .035, .03]), np.maximum(step(-e, -.004, -.001) * .9, crack * .8))
    dirt = np.clip(step(N(.55, 1.9, 8), .48, .82) * (.4 + .8 * mid) + step(-e, -.05, 0) * .35, 0, .9); col = mix(col, np.array([.06, .052, .04]), dirt * .75); wet = step(N(.5, 2.1, 9) - z * 30, .5, .62); scr = step(N(.4, 1.0, 12, (.5, 7)), .82, .87); col = mix(col, np.array([.3, .3, .29]), scr * .25); col *= (1 - .35 * wet)[..., None]
    save('floor', col, z, np.clip(.42 + .3 * mid + .25 * dirt + chip * .2 - .34 * wet, .07, 1), 0, n / S)
def ceiling():
    n = 1024; S = 1.4; X, Y = np.meshgrid((np.arange(n) + .5) / n * S, (np.arange(n) + .5) / n * S); N = lambda s, b=1.8, k=0: noise(n, n, s, b, 900 + k); big, mid, fine = N(.6, 1.8, 1), N(.15, 1.5, 2), N(.02, .9, 3); T = .7
    u, v = X % T - T / 2, Y % T - T / 2; e = T / 2 - np.maximum(np.abs(u), np.abs(v)); bar = e < .014; z = np.where(bar, .008, .004 * step(e, .014, .03) + (fine - .5) * .0022); p = .025; q = np.hypot((X + p / 2) % p - p / 2, (Y + p / 2) % p - p / 2); hole = step(-q, -.0042, -.003) * (e > .05); z -= hole * .004
    leak = np.zeros_like(X); r = np.random.default_rng(8)
    for _ in range(3): cx, cy = r.uniform(0, S, 2); R = r.uniform(.1, .25); dd = np.hypot((X - cx + S / 2) % S - S / 2, (Y - cy + S / 2) % S - S / 2) / R + (mid - .5) * .9; leak = np.maximum(leak, .35 * step(-dd, -1, -.7) + .55 * step(-np.abs(dd - .93), -.07, 0))
    col = mix(np.array([.34, .34, .32]), np.array([.46, .455, .43]), mid); col = mix(col, np.array([.2, .12, .055]), leak * .8 * ~bar); col = np.where(bar[..., None], np.array([.3, .31, .31]) * (.7 + .5 * mid[..., None]), col); col = mix(col, np.array([.03, .03, .03]), np.maximum(hole * .85, step(big, .55, .85) * .5)); save('ceiling', col, z, np.where(bar, .45, .92), np.where(bar, .6, 0.), n / S)
def asphalt():
    n = 1536; S = 4.2; N = lambda s, b=1.8, k=0, a=(1, 1): noise(n, n, s, b, 700 + k, a); big, mid, grit, fine = N(.5, 1.8, 1), N(.1, 1.4, 2), N(.009, .3, 3), N(.02, .8, 4); crack = np.zeros((n, n))
    for s in (1, 2, 3): a = N(.4, 1.5, 10 + s); crack = np.maximum(crack, step(-np.abs(a - .5), -.0045, -.0005) * step(N(.6, 2, 20 + s), .42, .58))
    hole = step(N(.42, 1.9, 5) + .06 * mid, .83, .87); z = (grit - .5) * .004 + (big - .5) * .02 - crack * .007 - hole * .016 + hole * (fine - .5) * .01; wet = step(N(.55, 2.2, 9) - (z + .01) * 12 + hole * .2, .58, .68)
    col = mix(np.array([.075, .073, .07]), np.array([.15, .145, .138]), grit); col *= (.75 + .5 * big)[..., None]; col = mix(col, np.array([.2, .18, .155]), step(mid, .55, .9) * .35); col = mix(col, np.array([.11, .085, .06]), hole * .7); col = mix(col, np.array([.02, .018, .016]), crack * .85); col *= (1 - .45 * wet)[..., None]
    save('asphalt', col, z, np.clip(.86 + .1 * mid - .72 * wet, .06, 1), 0, n / S)
JOBS = {'wall': lambda: (wall('wall_a', 1), wall('wall_b', 2)), 'floor': floor, 'ceiling': ceiling, 'asphalt': asphalt}
for k in sys.argv[1:] or JOBS: JOBS[k]()
