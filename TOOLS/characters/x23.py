"""X23-001 : quadrupède de maintenance, coque céramique usée, entrailles apparentes. Avant = +Y Blender = -Z en jeu."""
from hard import *
reset()
num = text_decal(TMP + '/x23.png', [('X23-001', 1.5)]); warn = text_decal(TMP + '/x23b.png', [('AETERNA', 1.2), ('UNITÉ D’ASSISTANCE', .55)])
def side(m, c):
    s = m.n('ShaderNodeSeparateXYZ'); m.link(m.pos, s.inputs[0]); out = c
    for sg in (1, -1):
        k = m.n('ShaderNodeCombineXYZ'); m.put(k.inputs[0], m.math('ADD', m.math('MULTIPLY', m.math('ADD', s.outputs[1], .108), sg / .165), .5)); m.put(k.inputs[1], m.math('ADD', m.math('MULTIPLY', m.math('SUBTRACT', s.outputs[2], .522), 1 / .0825), .5)); t = m.n('ShaderNodeTexImage', extension='CLIP', image=num); m.link(k.outputs[0], t.inputs[0]); out = m.mix(m.math('MULTIPLY', m.math('MULTIPLY', m.math('MULTIPLY', t.outputs[0], m.math('LESS_THAN', m.math('ABSOLUTE', s.outputs[0]), .153)), m.math('GREATER_THAN', m.math('MULTIPLY', s.outputs[0], sg), .09)), m.ramp(m.noise(60, 5, .7), .35, .5)), out, (.03, .05, .055))
    stripe = m.math('MULTIPLY', m.math('GREATER_THAN', m.math('SINE', m.math('MULTIPLY', m.math('ADD', s.outputs[1], s.outputs[2]), 190)), 0), m.math('LESS_THAN', m.math('ABSOLUTE', m.math('ADD', s.outputs[1], .205)), .022)); return m.mix(m.math('MULTIPLY', m.math('MULTIPLY', m.math('GREATER_THAN', s.outputs[2], .44), m.math('LESS_THAN', m.math('ABSOLUTE', m.math('ADD', s.outputs[1], .222)), .016)), .95), out, m.mix(stripe, (.42, .25, .03), (.025, .025, .025)))
shell = paintwork('coque', (.43, .44, .41), decal=side); teal = paintwork('sarcelle', (.035, .13, .135)); yellow = paintwork('jaune', (.42, .24, .025)); dark = paintwork('chassis', (.035, .038, .04), (.3, .29, .27), rough=.5); steel = metal('acier', (.3, .3, .29)); brass = metal('laiton', (.35, .2, .07)); rub = rubber('caoutchouc'); red = paintwork('rouge', (.3, .02, .015))
glass = Mat('optique'); glass.done((.006, .012, .016), .05, .2); glass = glass.m
# --- châssis et coques (corps centré à z = .46)
loft('body', [(-.27, .07, .41, .5, .7), (-.25, .1, .39, .53, .65), (-.1, .115, .375, .55, .6), (.12, .115, .375, .55, .6), (.24, .1, .39, .53, .65), (.27, .07, .41, .5, .7)], dark)
loft('body', [(-.262, .085, .475, .55, .6), (-.245, .128, .455, .575, .55), (-.12, .147, .45, .598, .5), (-.018, .15, .45, .604, .5), (-.01, .144, .456, .598, .5)], shell); loft('body', [(.0, .144, .456, .598, .5), (.008, .15, .45, .604, .5), (.12, .146, .45, .594, .5), (.225, .12, .46, .565, .55), (.24, .085, .475, .545, .6)], shell)
for s in (1, -1):
    loft('body', [(-.15, .012, .405, .445, .6), (-.14, .02, .395, .452, .5), (.14, .02, .395, .452, .5), (.15, .012, .405, .445, .6)], teal).data.transform(__import__('mathutils').Matrix.Translation((s * .122, 0, 0))); [bx('body', (s * .139, -.1 + i * .014, .424), (.01, .006, .034), rub, (0, 0, 0), .002, 2) for i in range(7)]; bolts('body', [(s * .142, .1, .424), (s * .142, .125, .41), (s * .142, .125, .438)], (s, 0, 0), .005); bolts('body', [(s * .149, y, .47) for y in (-.16, -.05, .05, .16)], (s, 0, 0), .0055)
    hose('body', [(s * .07, .2, .43), (s * .1, .27, .44), (s * .07, .3, .5), (s * .04, .29, .53)], .008, rub); hose('body', [(s * .05, -.22, .42), (s * .09, -.3, .44), (s * .05, -.3, .52), (s * .03, -.2, .585)], .0075, rub); bx('body', (s * .07, -.258, .5), (.05, .02, .03), dark, bevel=.005); bx('body', (s * .07, -.27, .5), (.036, .006, .016), red, bevel=.003)
# Dos : rail, bras replié, trousse médicale, antenne, ventilation.
bx('body', (0, 0, .604), (.07, .36, .016), dark, bevel=.004); [bx('body', (0, -.155 + i * .016, .612), (.05, .007, .012), steel, (.5, 0, 0), .002, 2) for i in range(6)]; bx('body', (0, -.02, .624), (.11, .1, .045), teal, bevel=.01, seg=4); bx('body', (0, -.02, .648), (.05, .014, .004), shell, bevel=.001, seg=1); bx('body', (0, -.02, .6485), (.014, .05, .004), shell, bevel=.001, seg=1); bx('body', (0, .034, .62), (.03, .01, .018), steel, bevel=.003)
cyl('body', (-.05, .1, .6), (-.05, .1, .64), .026, steel); cyl('body', (-.07, .1, .642), (-.03, .1, .642), .018, yellow); bx('body', (-.05, .02, .652), (.024, .15, .024), shell, (.06, 0, 0), .006); cyl('body', (-.072, -.06, .65), (-.028, -.06, .65), .017, dark); bx('body', (-.05, .0, .675), (.02, .11, .02), yellow, (-.1, 0, 0), .005); [bx('body', (-.05 + d, .07, .672), (.006, .045, .012), steel, (0, 0, d * 8), .002) for d in (-.012, .012)]
cyl('body', (.085, -.19, .57), (.085, -.19, .6), .012, rub); cyl('body', (.085, -.19, .6), (.085, -.23, .8), .0026, steel, 8, 0, .0016); cyl('body', (.085, -.23, .8), (.085, -.2312, .808), .0055, red, 10, .001)
for x in (-.05, .05): cyl('body', (x, .0, .376), (x, .2, .376), .018, steel, 18); cyl('body', (x, -.2, .376), (x, -.02, .376), .024, brass, 18)
# --- tête : écran large, double optique, oreillettes de capteurs
cyl('body', (0, .22, .5), (0, .31, .545), .034, rub, 18, .003); [cyl('body', V((0, .22, .5)).lerp(V((0, .31, .545)), t) - V((0, .004, .002)), V((0, .22, .5)).lerp(V((0, .31, .545)), t) + V((0, .004, .002)), .039, dark, 18, .002) for t in (.25, .5, .75)]
hc = V((0, .36, .58)); loft('head', [(.285, .08, .525, .625, .6), (.3, .135, .5, .65, .5), (.36, .165, .483, .668, .42), (.408, .166, .482, .668, .4), (.416, .158, .49, .66, .4)], shell); loft('head', [(.408, .15, .497, .652, .38), (.424, .152, .495, .654, .38), (.428, .146, .501, .648, .38)], dark)
bx('head', (0, .43, .5745), (.262, .006, .126), glass, bevel=.003); bx('head', (0, .42, .662), (.27, .05, .012), yellow, (-.08, 0, 0), .004)
for s in (1, -1):
    cyl('head', (s * .16, .35, .575), (s * .186, .35, .575), .04, teal, 28, .005); cyl('head', (s * .186, .35, .575), (s * .192, .35, .575), .024, steel, 24, .002); bolts('head', [(s * .187, .35 + math.cos(a) * .031, .575 + math.sin(a) * .031) for a in (0, 1.57, 3.14, 4.71)], (s, 0, 0), .0035); cyl('head', (s * .125, .33, .66), (s * .15, .31, .745), .0045, steel, 10, 0, .0025); bx('head', (s * .15, .31, .745), (.01, .012, .022), red if s > 0 else dark, bevel=.003); hose('head', [(s * .06, .29, .52), (s * .07, .25, .5), (s * .05, .22, .52)], .006, rub)
cyl('head', (-.045, .36, .665), (-.045, .36, .69), .018, dark); bx('head', (-.045, .375, .702), (.05, .062, .036), dark, bevel=.007); cyl('head', (-.045, .404, .702), (-.045, .414, .702), .015, steel, 24, .002); cyl('head', (-.045, .411, .702), (-.045, .4165, .702), .0115, glass, 24, .002); cyl('head', (.05, .395, .675), (.05, .424, .675), .016, steel, 24, .003); cyl('head', (.05, .42, .675), (.05, .4262, .675), .0125, glass, 24, .002)
[bx('head', (x * .018, .424, .4905), (.01, .008, .006), rub, bevel=.002, seg=1) for x in range(-4, 5)]
# --- pattes : hanche (cuisse) et genou (tibia), pliure vers l'arrière
HIP = .41; TH = .205; SH = .205; pivots = {}
for sx, a in ((1, 'R'), (-1, 'L')):
    for sy, f in ((1, 'F'), (-1, 'B')):
        hipg, kn = f'hip_{f}{a}', f'knee_{f}{a}'; x, y = sx * .2, sy * .195; z0 = HIP; z1 = HIP - TH; z2 = z1 - SH; pivots[hipg] = V((x, y, z0)); pivots[kn] = V((x, y, z1))
        cyl('body', (sx * .09, y, z0), (sx * .17, y, z0), .034, steel, 24, .003); cyl('body', (sx * .135, y, z0), (sx * .158, y, z0), .05, dark, 28, .006)
        cyl(hipg, (x - sx * .035, y, z0), (x + sx * .026, y, z0), .054, teal, 32, .008); cyl(hipg, (x + sx * .026, y, z0), (x + sx * .034, y, z0), .032, steel, 28, .003); bolts(hipg, [(x + sx * .028, y + math.cos(t) * .042, z0 + math.sin(t) * .042) for t in np.linspace(0, 6.28, 7)[:-1]], (sx, 0, 0), .0045)
        o = loft(hipg, [(-.03, .012, 0, 1, .6), (-.022, .024, 0, 1, .5), (.022, .024, 0, 1, .5), (.03, .012, 0, 1, .6)], shell); q = co(o); q[:, 2] = z0 - .02 - (1 - q[:, 2]) * (TH - .035); tap = 1.15 - .45 * (z0 - q[:, 2]) / TH; q[:, 1] = y + q[:, 1] * tap; q[:, 0] = x + sx * .006 + q[:, 0]; set_co(o, q)
        cyl(hipg, (x, y - .036, z0 - .05), (x, y - .03, z1 + .06), .0115, brass, 16); cyl(hipg, (x, y - .03, z1 + .07), (x, y - .018, z1 + .01), .0065, steel, 12); hose(hipg, [(x - sx * .02, y + .03, z0 - .01), (x - sx * .03, y + .045, z0 - .08), (x - sx * .028, y + .03, z1 + .03), (x - sx * .02, y, z1)], .005, rub); bx(hipg, (x + sx * .031, y, z0 - .1), (.004, .022, .07), yellow if f == 'F' else dark, bevel=.0015, seg=1)
        cyl(kn, (x - sx * .03, y, z1), (x + sx * .034, y, z1), .031, dark, 28, .005); cyl(kn, (x + sx * .034, y, z1), (x + sx * .039, y, z1), .018, steel, 20, .002); cyl(kn, (x, y, z1), (x, y, z2 + .05), .016, steel, 18, r2=.0125); bx(kn, (x + sx * .003, y + .012, z1 - .07), (.036, .024, .105), shell, (.03, 0, 0), .009, 4); cyl(kn, (x, y - .025, z1 - .012), (x, y - .016, z2 + .07), .006, brass, 12); cyl(kn, (x, y, z2 + .068), (x, y, z2 + .046), .024, dark, 22, .004)
        o = loft(kn, [(-.045, .02, 0, .03, .7), (-.035, .034, 0, .042, .6), (.03, .036, 0, .045, .6), (.05, .022, 0, .034, .7)], rub, 2); q = co(o); q[:, 0] += x; q[:, 1] += y; q[:, 2] += z2; set_co(o, q); [bx(kn, (x, y - .028 + i * .018, z2 + .004), (.066, .007, .01), rub, bevel=.002, seg=1) for i in range(4)]
groups = {g: join(o, g) for g, o in parts.items()}; pivots['body'] = V((0, 0, .46)); pivots['head'] = V((0, .3, .55)); obs = list(groups.values())
for o in obs: active(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
print('triangles', sum(len(p.vertices) - 2 for o in obs for p in o.data.polygons)); views = ((145, .42, 2.0), (35, .42, 2.0), (165, .55, 1.0))
if os.environ.get('LOOK'):
    for i, (y, t, d) in enumerate(views): shot(f'{TMP}/x23_look{i}.png', (0, 0, t), d, y, 12, res=(800, 800), strength=.35)
    raise SystemExit
# Cuisson sur l'assemblage entier (occlusion correcte), puis séparation par groupe mobile.
for g, o in groups.items():
    a = o.data.attributes.new('grp', 'INT', 'FACE'); a.data.foreach_set('value', [list(groups).index(g)] * len(o.data.polygons))
names = list(groups); whole = join(obs, 'x23'); unwrap(whole, 60, .002); bake(whole, [whole], 'x23'); ids = np.empty(len(whole.data.polygons), int); whole.data.attributes['grp'].data.foreach_get('value', ids); nodes = {}
root = bpy.data.objects.new('X23', None); bpy.context.collection.objects.link(root)
for i, g in enumerate(names):
    o = duplicate(whole, g); bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[f for f in bm.faces if ids[f.index] != i], context='FACES'); bm.to_mesh(o.data); bm.free(); o.data.attributes.remove(o.data.attributes['grp']); set_co(o, co(o) - np.array(pivots[g])); o.location = pivots[g]; nodes[g] = o
bpy.data.objects.remove(whole)
for g, o in nodes.items():
    par = root if g == 'body' else nodes['hip_' + g[5:]] if g.startswith('knee') else nodes['body'] if g == 'head' else root; o.parent = par; o.location = pivots[g] - (pivots[par.name] if par.name in pivots else V((0, 0, 0)))
export(OUT + '/x23.glb', [root, *nodes.values()])
for i, (y, t, d) in enumerate(views): shot(f'{TMP}/x23_{i}.png', (0, 0, t), d, y, 12, res=(800, 800), strength=.35)
