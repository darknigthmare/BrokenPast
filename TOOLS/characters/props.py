"""Mobilier de JANUS. Chaque objet tient dans une case de 1,4 m ; sa face utile regarde -Y (Blender), soit +Z en jeu."""
import sys
from hard import *
import hard
reset(); KIT = sys.argv[1] if len(sys.argv) > 1 else 'a'
white = paintwork('blanc', (.4, .42, .4)); teal = paintwork('sarcelle', (.05, .13, .125)); yellow = paintwork('jaune', (.4, .23, .025)); dark = paintwork('sombre', (.035, .039, .042), (.25, .24, .22)); green = paintwork('vert', (.1, .15, .12)); red = paintwork('rouge', (.28, .025, .018))
steel = metal('acier', (.3, .31, .31)); galv = metal('galva', (.2, .21, .21), .5); brass = metal('laiton', (.33, .19, .07)); rub = rubber('caoutchouc'); rust = paintwork('rouille', (.13, .055, .025), (.2, .1, .05), rough=.75)
linen = fabric('drap', (.3, .3, .27), (.42, .41, .37), weave=700, dirt=.9).m; vinyl = Mat('vinyle'); n_ = vinyl.noise(40, 5); vinyl.bump([(n_, .2, .004)]); vinyl.done(vinyl.mix(vinyl.ramp(vinyl.ao(.05), .8, .3), (.07, .12, .12), (.012, .014, .013)), .5); vinyl = vinyl.m
glass = Mat('verre'); glass.done((.012, .02, .024), .08, .1); glass = glass.m; conc = Mat('beton'); k = conc.noise(8, 9, .7); conc.bump([(k, .6, .03), (conc.noise(90, 5), .4, .004)]); conc.done(conc.mix(conc.ramp(k, .3, .7), (.1, .1, .095), (.24, .235, .22)), .93); conc = conc.m; paper = Mat('papier'); paper.done(paper.mix(paper.ramp(paper.noise(25, 6), .45, .7), (.5, .45, .34), (.3, .24, .15)), .95); paper = paper.m; wood = Mat('bois'); g_ = wood.noise(14, 6, vec=wood.scale(.15, 1, 1)); wood.bump([(g_, .3, .003)]); wood.done(wood.mix(wood.ramp(g_, .3, .7), (.05, .027, .014), (.16, .09, .045)), .6); wood = wood.m
led = lambda c: (lambda m: m.done(c, .4).m)(Mat('voyant')); ledg, ledr = led((.1, .9, .45)), led((.95, .2, .06)); cur = 'x'
B = lambda loc, size, mat, rot=(0, 0, 0), bevel=.01, seg=3: bx(cur, loc, size, mat, rot, bevel, seg)
C = lambda a, b, r, mat, seg=20, bevel=.003, r2=None: cyl(cur, a, b, r, mat, seg, bevel, r2)
H = lambda pts, r, mat: hose(cur, pts, r, mat)
L = lambda secs, mat, sub=2: loft(cur, secs, mat, sub)
def tube(pts, r=.016, mat=None): return hose(cur, [V(p) for p in pts], r, mat or steel)
def vents(x, y, z, n, w=.2, step=.03): [B((x, y, z + i * step), (w, .012, .012), rub, (.5, 0, 0), .003, 1) for i in range(n)]
def screws(pts, n=(0, -1, 0), r=.009): bolts(cur, pts, n, r, steel)
def cloth_slab(x, y, z, w, d, h, seed=1, mat=None):   # literie froissée
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0)); o = bpy.context.object; o.scale = (w, d, h); bpy.ops.object.transform_apply(scale=True); apply(o, 'BEVEL', width=min(h, w) * .3, segments=3); apply(o, 'SUBSURF', levels=3); p = co(o); r = np.random.default_rng(seed); q = np.zeros(len(p))
    for _ in range(9): a = r.uniform(0, 3.14); f = r.uniform(9, 34); q += np.sin((p[:, 0] * np.cos(a) + p[:, 1] * np.sin(a)) * f + r.uniform(0, 6)) * r.uniform(.2, 1) / f
    set_co(o, p + np.array([x, y, z]) + np.stack([q * .2, q * .2, q * .32], 1)); apply(o, 'DECIMATE', ratio=.22); o.data.shade_smooth(); o.data.materials.append(mat or linen); return add(o, cur)
def legs(w, d, h, r=.02, mat=None): [C((sx * w, sy * d, .02), (sx * w, sy * d, h), r, mat or steel, 14) for sx in (1, -1) for sy in (1, -1)]; [C((sx * w, sy * d, 0), (sx * w, sy * d, .03), r * 1.5, rub, 14) for sx in (1, -1) for sy in (1, -1)]
def casters(w, d, z=.0): [(C((sx * w - .012, sy * d, z + .05), (sx * w + .012, sy * d, z + .05), .05, rub, 24, .006), B((sx * w, sy * d, z + .09), (.045, .07, .04), steel)) for sx in (1, -1) for sy in (1, -1)]
def casket(open_):
    B((0, 0, .09), (1.0, 1.32, .14), dark, bevel=.03); [B((sx * .47, sy * .6, .05), (.14, .14, .1), steel, bevel=.02) for sx in (1, -1) for sy in (1, -1)]
    L([(-.66, .36, .18, .5, .6), (-.62, .46, .16, .6, .5), (-.3, .49, .16, .66, .45), (.35, .49, .16, .68, .45), (.6, .46, .16, .7, .5), (.66, .36, .2, .6, .6)], white)
    if not open_: B((0, 0, .675), (.84, 1.12, .035), rub, bevel=.016)
    for s in (1, -1): H([(s * .3, .62, .3), (s * .45, .7, .25), (s * .46, .68, .1), (s * .4, .6, .05)], .022, rub); B((s * .49, .1, .42), (.03, .5, .1), teal, bevel=.012); screws([(s * .507, -.1 + i * .1, .42) for i in range(5)], (s, 0, 0)); B((s * .478, -.4, .44), (.05, .2, .17), dark, bevel=.015); B((s * .506, -.4, .46), (.006, .14, .08), glass, bevel=.002); B((s * .506, -.44, .385), (.008, .02, .015), ledg if s > 0 or not open_ else ledr, bevel=.002)
    if open_: B((0, 0, .665), (.8, 1.08, .05), rub, bevel=.02); [B((0, -.38 + i * .19, .69), (.62, .16, .05), vinyl, bevel=.022, seg=4) for i in range(5)]; cloth_slab(.0, .36, .75, .42, .2, .07, 4, vinyl); H([(-.25, .3, .73), (-.1, .1, .745), (.05, -.1, .735), (.28, -.2, .73)], .007, rub); H([(.25, .2, .73), (.2, 0, .745), (.3, -.3, .735)], .006, rub); [B((s * .25, -.1, .73), (.2, .05, .012), rub, (0, 0, s * .3), .004) for s in (1, -1)]
    else:
        L([(-.56, .2, .68, .72, .7), (-.5, .36, .68, .82, .6), (-.1, .39, .68, .93, .55), (.3, .38, .68, .92, .55), (.52, .2, .68, .74, .7)], glass); [B((0, y, .86 if abs(y) < .2 else .8), (.8 if abs(y) < .2 else .76, .045, .05), white, bevel=.018) for y in (-.3, .12)]; B((0, .5, .78), (.6, .1, .14), white, bevel=.03); B((0, -.55, .73), (.3, .05, .03), steel, bevel=.01)
def machine(ctl=False):
    B((0, 0, .1), (1.24, 1.1, .2), dark, bevel=.02); B((0, .02, .95), (1.1, .9, 1.5), yellow if ctl else white, bevel=.03, seg=4); B((-.24, -.435, 1.18), (.5, .04, .62), dark, bevel=.015); B((-.24, -.457, 1.3), (.38, .012, .24), glass, bevel=.004); [B((-.38 + i * .07, -.46, 1.06), (.035, .02, .03), [ledg, ledr, steel, steel, brass][i], bevel=.005) for i in range(5)]; vents(.32, -.435, .95, 14, .34); vents(0, -.435, .36, 6, .8, .035); screws([(sx * .5, -.432, z) for sx in (1, -1) for z in (.28, .95, 1.64)])
    C((.34, .1, 1.68), (.34, .1, 2.35), .1, galv, 24, .01); C((.34, .1, 2.0), (.34, .1, 2.06), .125, steel, 24, .01); H([(-.35, .1, 1.68), (-.35, .1, 1.95), (-.1, .15, 2.05), (.1, .1, 1.95), (.24, .1, 1.85)], .035, rub); tube([(-.52, .3, 1.68), (-.52, .3, 2.2), (-.52, .42, 2.4)], .03, brass)
    if ctl: B((.4, -.47, 1.5), (.22, .06, .26), red, bevel=.012); B((.4, -.55, 1.56), (.05, .16, .05), steel, (.5, 0, 0), .012); C((.4, -.63, 1.5), (.4, -.6, 1.56), .028, red, 16, .008)
def crate():
    B((0, 0, .31), (.94, .92, .54), green, bevel=.022, seg=4); B((0, 0, .61), (.98, .96, .09), dark, bevel=.02); [B((sx * .47, sy * .46, .32), (.07, .07, .6), steel, bevel=.012) for sx in (1, -1) for sy in (1, -1)]; [B((sx * .26, -.475, .57), (.09, .03, .11), steel, bevel=.008) for sx in (1, -1)]; tube([(-.12, -.47, .32), (-.12, -.53, .32), (.12, -.53, .32), (.12, -.47, .32)], .011); [B((0, -.466, .14 + i * .06), (.6, .012, .018), dark, bevel=.004) for i in range(2)]; B((0, 0, .03), (.8, .8, .06), rub); [B((s * .32, 0, .665), (.03, .7, .02), rub, bevel=.006) for s in (1, -1)]
K = {}
def kit(which):
    def deco(f): K.setdefault(which, []).append(f); return f
    return deco
@kit('a')
def pod(): casket(False)
@kit('a')
def podOpen(): casket(True)
@kit('a')
def bed():
    tube([(-.44, .64, .05), (-.44, .64, .95), (-.38, .64, 1.0), (.38, .64, 1.0), (.44, .64, .95), (.44, .64, .05)], .02); [C((x * .11, .64, .5), (x * .11, .64, 1.0), .009, steel, 10) for x in range(-3, 4)]; tube([(-.44, -.64, .05), (-.44, -.64, .62), (-.38, -.64, .67), (.38, -.64, .67), (.44, -.64, .62), (.44, -.64, .05)], .02); [B((s * .43, 0, .42), (.035, 1.26, .06), steel, bevel=.01) for s in (1, -1)]; [B((0, -.5 + i * .17, .42), (.84, .05, .02), galv, bevel=.005) for i in range(7)]; cloth_slab(0, 0, .52, .84, 1.22, .15, 2, vinyl); cloth_slab(0, -.16, .6, .88, .88, .07, 3); cloth_slab(.02, .45, .66, .56, .28, .12, 5); casters(.44, .64); tube([(.47, .3, .45), (.47, .3, .75), (.47, -.1, .75), (.47, -.1, .45)], .011)
@kit('a')
def table():
    B((0, 0, .86), (.84, 1.3, .035), steel, bevel=.012); [B((s * .41, 0, .89), (.02, 1.3, .05), steel, bevel=.008) for s in (1, -1)]; [B((0, s * .64, .89), (.84, .02, .05), steel, bevel=.008) for s in (1, -1)]; C((0, .2, .05), (0, .2, .85), .09, galv, 24, .01); B((0, .1, .04), (.6, .9, .07), dark, bevel=.02); H([(0, -.55, .84), (0, -.5, .6), (.05, 0, .4), (0, .1, .2)], .022, rub); cloth_slab(0, 0, .96, .6, 1.16, .16, 7); cloth_slab(0, .44, 1.02, .24, .26, .16, 8)
@kit('a')
def gurney():
    B((0, 0, .74), (.64, 1.26, .04), steel, bevel=.014); cloth_slab(0, 0, .82, .6, 1.2, .11, 9, vinyl); cloth_slab(0, .44, .9, .42, .24, .08, 10); [tube([(s * .34, -.45, .74), (s * .35, -.45, .95), (s * .35, .2, .95), (s * .34, .2, .74)], .011) for s in (1, -1)]; [C((s * .28, -.5, .7), (s * .28, .5, .18), .015, steel, 12) for s in (1, -1)]; [C((s * .25, .5, .7), (s * .25, -.5, .18), .015, steel, 12) for s in (1, -1)]; [B((0, s * .52, .16), (.64, .04, .04), steel) for s in (1, -1)]; [B((0, y, .885), (.66, .05, .008), red, bevel=.003) for y in (-.2, .18)]; casters(.3, .55); tube([(-.25, .64, .76), (-.25, .72, .8), (.25, .72, .8), (.25, .64, .76)], .012)
@kit('a')
def morgue():
    B((0, .12, 1.07), (1.32, .84, 2.1), galv, bevel=.02)
    for z in (.4, 1.06, 1.72): B((0, -.31, z), (1.2, .05, .58), steel, bevel=.018); B((.36, -.37, z), (.2, .05, .05), dark, bevel=.014); B((.44, -.39, z), (.05, .05, .15), steel, (0, .25, 0), .012); [B((-.56, -.345, z + s * .17), (.08, .04, .09), dark, bevel=.01) for s in (1, -1)]; B((-.2, -.338, z + .1), (.16, .008, .07), paper, bevel=.002)
    B((0, -.66, .86), (.94, .78, .03), steel, bevel=.01); cloth_slab(0, -.66, .93, .6, .74, .12, 11); B((0, -1.05, .86), (.98, .03, .1), steel, bevel=.01)
@kit('a')
def locker():
    B((0, .2, 1.0), (.94, .56, 2.0), teal, bevel=.014)
    for s in (1, -1): B((s * .232, -.09, 1.02), (.445, .03, 1.86), teal, bevel=.01); [B((s * .232, -.107, z + i * .045), (.24, .012, .014), rub, bevel=.003, seg=1) for z in (1.6, .25) for i in range(4)]; B((s * .07, -.118, 1.05), (.03, .035, .15), steel, bevel=.008); B((s * .232, -.107, 1.47), (.14, .006, .05), paper, bevel=.001)
    C((.09, -.13, .95), (.09, -.115, .95), .024, brass, 18); B((0, .2, .03), (.9, .5, .06), dark)
@kit('a')
def shelf():
    [B((sx * .6, sy * .25, 1.1), (.045, .045, 2.2), galv, bevel=.006) for sx in (1, -1) for sy in (1, -1)]; [B((0, 0, z), (1.24, .55, .035), galv, bevel=.008) for z in (.22, .88, 1.54, 2.16)]; r = np.random.default_rng(4)
    for z in (.24, .9, 1.56):
        x = -.5
        while x < .46:
            w = r.uniform(.13, .32); h = r.uniform(.16, .42); t = int(r.integers(0, 5)); xx = x + w / 2
            if t == 0: C((xx, 0, z), (xx, 0, z + h), w * .42, [white, brass, green][int(r.integers(0, 3))], 24, .008); C((xx, 0, z + h), (xx, 0, z + h + .03), w * .25, steel, 18)
            elif t == 1: [B((x + .025 + i * .042, .02, z + .15), (.036, .3, .3), [red, green, dark, paper][int(r.integers(0, 4))], (0, r.uniform(-.05, .05), 0), .005) for i in range(int(w / .042))]
            else: B((xx, r.uniform(-.03, .03), z + h / 2), (w * .93, .4, h), [paper, white, dark, teal][int(r.integers(0, 4))], (0, 0, r.uniform(-.08, .08)), .012); B((xx, -.2, z + h * .55), (w * .4, .015, .05), paper, bevel=.003)
            x += w + .02
@kit('a')
def desk():
    B((0, 0, .77), (1.3, .8, .045), wood, bevel=.01); B((.42, .03, .38), (.4, .68, .74), dark, bevel=.012); [(B((.42, -.32, .18 + i * .24), (.37, .02, .21), galv, bevel=.008), B((.42, -.34, .21 + i * .24), (.12, .02, .02), steel, bevel=.005)) for i in range(3)]; [B((-.58, y, .38), (.05, .05, .74), dark) for y in (-.33, .33)]; B((-.58, 0, .3), (.03, .62, .04), dark)
    B((-.2, .16, 1.06), (.54, .05, .36), dark, (-.08, 0, 0), .016); B((-.2, .132, 1.065), (.49, .008, .3), glass, (-.08, 0, 0), .003); B((-.2, .2, .85), (.06, .05, .16), dark); B((-.2, .18, .8), (.24, .18, .016), dark); B((-.22, -.17, .803), (.42, .15, .022), dark, (.05, 0, 0), .006); [B((-.4 + i * .0305, -.22 + j * .03, .818 + j * .0015), (.024, .023, .01), galv, bevel=.003, seg=1) for i in range(13) for j in range(4)]; [B((.32 + i * .01, -.1 + i * .02, .797 + i * .003), (.21, .29, .003), paper, (0, 0, i * .09 - .1), .0005, 1) for i in range(5)]; C((.53, .15, .79), (.53, .15, .88), .038, white, 24, .005, .042); H([(-.2, .22, 1.0), (-.1, .38, .9), (.1, .4, .6), (.1, .38, .1)], .007, rub)
@kit('a')
def book():
    B((0, 0, .86), (1.14, .72, .05), wood, bevel=.01); [B((s * .5, 0, .42), (.07, .62, .84), wood, bevel=.01) for s in (1, -1)]; B((0, .2, .5), (.94, .03, .3), wood); B((0, -.02, .895), (.56, .4, .02), red, bevel=.006)
    for s in (1, -1): o = cloth_slab(s * .135, -.02, .925, .26, .36, .035, 12 + s, paper)
    C((.42, .18, .88), (.42, .18, .9), .08, brass, 24); tube([(.42, .18, .9), (.42, .2, 1.15), (.34, .1, 1.28), (.26, .02, 1.26)], .01, brass); C((.25, .01, 1.27), (.22, -.03, 1.19), .025, green, 24, .004, .07)
@kit('a')
def lift():
    B((0, -.62, 2.48), (1.42, .2, .3), dark, bevel=.02); [B((s * .67, -.62, 1.17), (.1, .2, 2.34), dark, bevel=.016) for s in (1, -1)]; [B((s * .31, -.66, 1.16), (.615, .05, 2.28), steel, bevel=.01) for s in (1, -1)]; [B((s * .31, -.69, z), (.5, .016, .9), galv, bevel=.012) for s in (1, -1) for z in (.65, 1.7)]; B((0, -.725, 2.5), (.34, .02, .13), glass, bevel=.005); B((0, -.74, 2.5), (.08, .012, .07), ledg, bevel=.005); B((.67, -.735, 1.15), (.08, .03, .2), steel, bevel=.01); [C((.67, -.76, 1.1 + i * .08), (.67, -.745, 1.1 + i * .08), .018, [brass, ledg][i], 18) for i in (0, 1)]; B((0, -.66, .02), (1.3, .18, .04), yellow, bevel=.008)
@kit('b')
def crate_(): crate()
@kit('b')
def cell(): crate()
@kit('b')
def machine_(): machine()
@kit('b')
def generatorCtl(): machine(True)
@kit('b')
def generator():
    B((0, 0, .09), (1.3, 1.16, .14), dark, bevel=.02); C((-.56, .0, .68), (.4, .0, .68), .42, yellow, 40, .03); [C((-.45 + i * .11, 0, .68), (-.43 + i * .11, 0, .68), .445, yellow, 40, .006) for i in range(7)]; C((.4, 0, .68), (.52, 0, .68), .34, dark, 36, .02); C((.52, 0, .68), (.6, 0, .68), .1, steel, 24, .01); [B((x, 0, .2), (.16, .9, .2), dark, bevel=.02) for x in (-.4, .25)]; B((-.05, 0, 1.18), (.5, .4, .24), dark, bevel=.02); tube([(.3, .25, 1.0), (.3, .25, 1.7), (.3, .35, 2.3)], .07, rust); B((-.05, -.21, 1.18), (.32, .015, .13), glass, bevel=.004); H([(-.3, -.15, 1.2), (-.5, -.3, 1.1), (-.55, -.45, .5), (-.45, -.5, .1)], .025, rub); screws([(.53, math.cos(a) * .28, .68 + math.sin(a) * .28) for a in np.linspace(0, 6.28, 9)[:-1]], (1, 0, 0), .016)
@kit('b')
def rack():
    B((0, .04, 1.1), (.96, .92, 2.2), dark, bevel=.014); [B((s * .44, -.45, 1.1), (.05, .05, 2.1), galv, bevel=.006) for s in (1, -1)]; r = np.random.default_rng(3); z = .18
    while z < 2.0:
        h = [.088, .132, .176][int(r.integers(0, 3))]; t = int(r.integers(0, 3)); B((0, -.44, z + h / 2), (.82, .05, h - .008), [dark, galv, dark][t], bevel=.005)
        if t == 0: [B((-.36 + i * .09, -.47, z + h / 2), (.078, .02, h * .7), galv, bevel=.004) for i in range(8)]
        elif t == 1: [B((-.34 + i * .03, -.468, z + h / 2), (.014, .01, h * .6), rub, bevel=.002, seg=1) for i in range(14)]
        [B((.28 + i * .03, -.47, z + h * .7), (.012, .01, .01), [ledg, ledg, ledr][int(r.integers(0, 3))], bevel=.002, seg=1) for i in range(3)]; z += h
    [H([(-.3 + i * .09, -.47, .5 + i * .1), (-.35 + i * .05, -.53, .9), (-.39, -.5, 1.3), (-.4 + i * .01, -.46, 1.7)], .007, [rub, red, green][i % 3]) for i in range(5)]
@kit('b')
def console():
    B((0, .1, .42), (1.16, .58, .82), dark, bevel=.02); B((0, 0, .9), (1.22, .74, .06), steel, (.17, 0, 0), .018); [B((-.48 + (i % 12) * .05, -.08 - (i // 12) * .055, .935 - (i // 12) * .0094), (.036, .036, .02), galv, (.17, 0, 0), .006, 2) for i in range(36)]; [C((.2 + i * .09, -.12, .91), (.2 + i * .09, -.125, .955), .024, [brass, rub, red, rub][i], 18) for i in range(4)]; [B((.2 + i * .05, .05, .96), (.022, .022, .012), [ledg, ledr, ledg, steel, ledg, steel][i], (.17, 0, 0), .003) for i in range(6)]; B((0, .33, 1.28), (.98, .07, .66), dark, (-.22, 0, 0), .025); B((0, .35, 1.0), (.3, .07, .2), steel); vents(0, -.195, .18, 9, .8, .04); screws([(sx * .53, -.19, z) for sx in (1, -1) for z in (.1, .74)])
@kit('b')
def breaker():
    B((0, .5, 1.2), (.96, .28, 1.64), green, bevel=.02); B((0, .35, 1.25), (.84, .03, 1.4), dark, bevel=.01); [(B((-.28 + i * .14, .325, 1.62 - j * .3), (.09, .05, .17), rub, bevel=.008), B((-.28 + i * .14, .29, 1.64 - j * .3), (.035, .05, .05), [steel, red][(i * 7 + j) % 5 == 0], bevel=.008)) for i in range(4) for j in range(2)]; B((.0, .3, .9), (.5, .06, .22), steel, bevel=.012); B((.0, .24, .98), (.07, .09, .3), red, (-.35, 0, 0), .018, 4); B((.32, .325, 1.72), (.05, .02, .05), ledr, bevel=.01); [tube([(x, .5, 2.0), (x, .5, 2.5), (x, .6, 2.9)], .03, galv) for x in (-.3, -.15, .2)]; B((0, .32, 2.07), (.94, .05, .06), yellow, bevel=.006); screws([(sx * .38, .333, z) for sx in (1, -1) for z in (.6, 1.9)])
@kit('b')
def panel():
    B((0, .52, 1.3), (.72, .22, .92), dark, bevel=.02); B((0, .4, 1.3), (.6, .03, .78), galv, bevel=.012); C((0, .39, 1.3), (0, .33, 1.3), .075, yellow, 28, .006); C((0, .34, 1.3), (0, .28, 1.3), .055, red, 28, .016); tube([(0, .55, .05), (0, .55, .86)], .035, galv); B((0, .38, 1.58), (.42, .012, .08), paper, bevel=.002); [B((-.18 + i * .12, .38, 1.06), (.05, .02, .05), [ledr, steel, ledg, steel][i], bevel=.008) for i in range(4)]
@kit('b')
def charger():
    B((0, .08, .6), (1.12, .66, 1.18), dark, bevel=.025); B((0, -.02, 1.22), (.8, .5, .08), steel, bevel=.02); C((0, -.02, 1.24), (0, -.02, 1.3), .15, rub, 32, .01); C((0, -.02, 1.27), (0, -.02, 1.31), .1, brass, 32, .008); B((0, -.255, .92), (.5, .02, .2), glass, bevel=.006); [B((-.18 + i * .09, -.27, .8), (.055, .012, .02), ledg, bevel=.004) for i in range(5)]; H([(.2, -.1, 1.22), (.5, -.25, 1.15), (.58, -.34, .6), (.3, -.36, .1)], .028, rub); vents(0, -.255, .25, 9, .8, .04); B((0, -.255, .7), (.9, .016, .035), yellow, bevel=.004)
@kit('b')
def x23bay():
    B((0, 0, .09), (1.24, 1.24, .17), dark, bevel=.03); B((0, 0, .18), (1.0, 1.04, .025), rub, bevel=.01); [B((0, -.4 + i * .1, .195), (.94, .025, .01), galv, bevel=.003, seg=1) for i in range(9)]; B((0, .55, .95), (1.2, .18, 1.6), white, bevel=.03); B((0, .45, 1.1), (.7, .04, .9), dark, bevel=.015); [tube([(s * .48, .48, 1.5), (s * .5, .2, 1.35), (s * .42, .05, .95), (s * .3, .02, .7)], .03, yellow) for s in (1, -1)]; [C((s * .3, .02, .72), (s * .24, .02, .68), .045, steel, 20) for s in (1, -1)]; B((.42, .44, 1.45), (.16, .02, .1), glass, bevel=.004); [B((.37 + i * .045, .43, 1.34), (.025, .016, .025), [ledg, ledr, steel][i], bevel=.004) for i in range(3)]; B((0, .5, 1.74), (1.22, .2, .07), yellow, bevel=.01); [H([(x, .42, 1.3), (x * 1.2, .25, .9), (x * .8, .3, .4), (x, .2, .2)], .014, rub) for x in (-.2, -.1, .15)]
@kit('b')
def stairs():
    B((0, -.62, 2.48), (1.42, .22, .28), dark, bevel=.02); [B((s * .67, -.62, 1.17), (.1, .22, 2.34), dark, bevel=.016) for s in (1, -1)]; B((0, -.5, 1.17), (1.24, .04, 2.34), rub, bevel=.005); [B((0, -.58 - i * -.0, .1 + i * .18), (1.22, .1, .03), galv, bevel=.006) for i in range(1)]; [B((0, -.56 + i * .02, .1 + i * .17), (1.18, .07, .05), conc if i % 2 else galv, bevel=.008) for i in range(9)]; [tube([(s * .55, -.6, .9), (s * .55, -.54, 1.5), (s * .55, -.52, 2.1)], .022, yellow) for s in (1, -1)]; B((0, -.74, 2.5), (.5, .02, .15), ledg, bevel=.006); B((0, -.66, .02), (1.3, .2, .04), yellow, bevel=.008)
@kit('b')
def overlook():
    C((0, 0, 0), (0, 0, .06), .24, dark, 28, .012); C((0, 0, .05), (0, 0, 1.0), .05, galv, 20); B((0, 0, 1.08), (.92, .6, .05), steel, (.3, 0, 0), .014); B((0, -.01, 1.11), (.82, .5, .012), paper, (.3, 0, 0), .003)
@kit('b')
def rail():
    [C((0, y, 0), (0, y, 1.08), .034, galv, 16) for y in (-.66, .0)]; [C((0, -.7, z), (0, .7, z), r, galv, 16, 0) for z, r in ((1.1, .034), (.74, .018), (.4, .018))]; [B((0, y, .01), (.16, .16, .02), steel, bevel=.005) for y in (-.66, 0)]
@kit('b')
def car():
    L([(-.69, .5, .3, .62, .5), (-.64, .62, .24, .78, .42), (-.2, .65, .22, .84, .4), (.3, .65, .22, .84, .4), (.64, .62, .24, .8, .42), (.69, .5, .3, .66, .5)], rust); L([(-.42, .46, .8, .84, .6), (-.26, .53, .8, 1.16, .5), (.32, .53, .8, 1.18, .5), (.54, .47, .8, .86, .6)], rust)
    for s in (1, -1): B((s * .535, .03, .99), (.02, .5, .2), glass, bevel=.008); [C((s * .52, y, .25), (s * .66, y, .25), .245, rub, 32, .03) for y in (-.42, .42)]; [C((s * .64, y, .25), (s * .672, y, .25), .14, galv, 28, .01) for y in (-.42, .42)]; B((s * .42, -.675, .6), (.24, .05, .12), glass, bevel=.02)
    B((0, -.37, .97), (.86, .02, .26), glass, (-.52, 0, 0), .006); B((0, -.69, .36), (1.1, .08, .1), galv, bevel=.02); [B((0, -.69, .5 + i * .04), (.5, .03, .016), dark, bevel=.004) for i in range(4)]
@kit('b')
def rubble():
    r = np.random.default_rng(9)
    for i in range(16):
        s = r.uniform(.12, .5) * (1 - i * .025); bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0)); o = bpy.context.object; o.scale = (s, s * r.uniform(.5, 1), s * r.uniform(.3, .8)); bpy.ops.object.transform_apply(scale=True); apply(o, 'BEVEL', width=s * .06, segments=2); apply(o, 'SUBSURF', levels=3, subdivision_type='SIMPLE'); p = co(o); q = sum(np.sin(p @ r.uniform(-30, 30, 3) + r.uniform(0, 6)) for _ in range(6)); set_co(o, p + normals(o) * (q * .007)[:, None]); apply(o, 'DECIMATE', ratio=.12); o.rotation_euler = r.uniform(-.7, .7, 3); o.location = (r.uniform(-.42, .42), r.uniform(-.42, .42), s * .22 + (.2 if i > 11 else 0)); bpy.ops.object.transform_apply(location=True, rotation=True); o.data.shade_smooth(); o.data.materials.append(conc); add(o, cur)
    [tube([(a, b_, .1), (a + .1, b_ + .1, .4), (a + .25, b_ + .05, .62)], .009, rust) for a, b_ in ((-.3, .1), (.1, -.2), (0, .25))]
@kit('b')
def door():   # battant seul, 1,2 m de large ; l'encadrement reste dans le décor
    B((0, 0, 1.1), (1.2, .09, 2.2), white, bevel=.016); [(B((0, s * .05, .48), (1.0, .03, .7), white, bevel=.02), B((0, s * .05, 1.02), (1.2, .035, .2), teal, bevel=.01), B((-.1, s * .05, 1.66), (.62, .03, .5), dark, bevel=.025), B((-.1, s * .063, 1.66), (.5, .012, .38), glass, bevel=.006), B((.46, s * .07, 1.03), (.05, .05, .36), steel, bevel=.014), B((.46, s * .055, 1.36), (.13, .03, .22), dark, bevel=.01)) for s in (1, -1)]; [screws([(x, s * .068, z) for x in (-.54, -.3, .3) for z in (.95, 1.09)], (0, s, 0), .01) for s in (1, -1)]; B((0, 0, .04), (1.18, .1, .07), rub, bevel=.01)
@kit('b')
def capsule_(): C((0, 0, .05), (0, 0, .2), .045, brass, 24, .008); C((0, 0, .2), (0, 0, .24), .03, red, 20, .006); [C((0, 0, z), (0, 0, z + .01), .05, steel, 24) for z in (.07, .17)]
@kit('b')
def medkit(): B((0, 0, .12), (.36, .26, .2), white, bevel=.03, seg=4); B((0, 0, .225), (.06, .18, .01), red, bevel=.002); B((0, 0, .226), (.18, .06, .01), red, bevel=.002); tube([(-.07, -.13, .16), (-.07, -.17, .16), (.07, -.17, .16), (.07, -.13, .16)], .01, dark)
obs = []
for i, f in enumerate(K[KIT]):
    cur = f.__name__.rstrip('_'); f(); o = join(hard.parts[cur], cur); active(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT'); o['slot'] = i; set_co(o, co(o) + np.array([(i % 5) * 2.4, (i // 5) * 3.2, 0])); a = o.data.attributes.new('grp', 'INT', 'FACE'); a.data.foreach_set('value', [i] * len(o.data.polygons)); obs.append(o)
print(KIT, {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in obs}); names = [o.name for o in obs]
if os.environ.get('LOOK'): shot(f'{TMP}/props_{KIT}.png', (4.8, 4 if KIT == 'a' else 5.5, .6), 19 if KIT == 'a' else 22, 18, 24, res=(1600, 1000), samples=24, lens=62, strength=18); raise SystemExit
whole = join(obs, 'props'); unwrap(whole, 62, .0015); bake(whole, [whole], 'props_' + KIT); ids = np.empty(len(whole.data.polygons), int); whole.data.attributes['grp'].data.foreach_get('value', ids); res = []
for i, g in enumerate(names):
    o = duplicate(whole, g); bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[f for f in bm.faces if ids[f.index] != i], context='FACES'); bm.to_mesh(o.data); bm.free(); o.data.attributes.remove(o.data.attributes['grp']); set_co(o, co(o) - np.array([(i % 5) * 2.4, (i // 5) * 3.2, 0])); res.append(o)
bpy.data.objects.remove(whole); export(f'{OUT}/props_{KIT}.glb', res)
