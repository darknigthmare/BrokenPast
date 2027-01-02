"""Sujet 666 : tenue de maintenance trouvée dans le vestiaire, trop grande, portée par quelqu'un qui n'a pas marché depuis des années."""
from lib import *
reset(); b = Base(); h = Human(b, macro(male=.58, muscle=.05, weight=-.5, ideal=.4, height=.08)); arm = h.armature('Six'); J = h.joint
body = h.mesh('body', ['body']); H = co(body)[:, 2].max(); wrist, hipz, neck = J['wrist.L____head'], J['upperleg01.L____head'][2], J['neck01____head'][2]
print('taille', H, 'hanche', hipz, 'cou', neck, 'poignet', wrist)
mark = text_decal(TMP + '/dos.png', [('AETERNA', 1.25), ('MAINTENANCE', .8)]); tag = text_decal(TMP + '/poitrine.png', [('V. 27', 1.6)])
line = lambda m, x, w: m.ramp(m.math('ABSOLUTE', x), w, w * .35)
def seams(m):
    s = m.n('ShaderNodeSeparateXYZ'); m.link(m.pos, s.inputs[0]); x, y, z = s.outputs; front = m.math('LESS_THAN', y, -.02)
    zipper = m.math('MULTIPLY', line(m, x, .006), front); yoke = m.math('MULTIPLY', line(m, m.math('SUBTRACT', z, neck - .15), .0035), m.math('LESS_THAN', m.math('ABSOLUTE', x), .17)); pocket = m.math('MULTIPLY', line(m, m.math('SUBTRACT', z, neck - .24), .004), m.math('MULTIPLY', front, m.math('MULTIPLY', m.math('GREATER_THAN', m.math('ABSOLUTE', x), .045), m.math('LESS_THAN', m.math('ABSOLUTE', x), .13))))
    return m.math('MAXIMUM', zipper, m.math('MAXIMUM', yoke, pocket))
def decal(m, c):
    wear = m.ramp(m.noise(38, 6, .7), .36, .52); c = m.mix(m.math('MULTIPLY', m.math('MULTIPLY', project(m, mark, (0, neck - .2), (.34, .17), -1, True), wear), .85), c, (.62, .6, .52)); return m.mix(m.math('MULTIPLY', project(m, tag, (.085, neck - .2), (.1, .05)), wear), c, (.6, .55, .4))
jacket_m = fabric('veste', (.055, .085, .09), (.085, .125, .125), seams=seams, decal=decal); pants_m = fabric('pantalon', (.05, .052, .05), (.085, .082, .072), weave=800, dirt=.65)
leather = Mat('cuir'); n = leather.noise(30, 6); cr = leather.voronoi(260, 'DISTANCE_TO_EDGE'); s = leather.n('ShaderNodeSeparateXYZ'); leather.link(leather.pos, s.inputs[0]); z = s.outputs[2]; sole = leather.ramp(z, .036, .033)
lace = leather.math('MULTIPLY', leather.ramp(leather.wave(26, 'Z', distort=.6), .7, .85), leather.math('MULTIPLY', leather.ramp(z, .075, .09), leather.math('MULTIPLY', leather.math('LESS_THAN', s.outputs[1], J['foot.L____head'][1] - .03), leather.math('GREATER_THAN', s.outputs[1], J['foot.L____head'][1] - .085))))
c = leather.mix(leather.ramp(n, .35, .7), (.028, .021, .017), (.06, .044, .033)); c = leather.mix(leather.math('MULTIPLY', leather.edge(.505, .55), .6), c, (.2, .15, .11)); c = leather.mix(lace, c, (.1, .095, .08)); c = leather.mix(sole, c, (.014, .014, .014)); c = leather.mix(leather.math('MULTIPLY', leather.ramp(z, .12, 0), leather.ramp(leather.noise(18, 7), .45, .65)), c, (.09, .075, .058)); leather.bump([(n, .15, .004), (cr, .35, .001), (lace, .8, .004), (leather.math('MULTIPLY', leather.wave(30, 'Y'), sole), .7, .006)]); leather.done(c, leather.math('ADD', .38, leather.math('MULTIPLY', n, .3)))
g = ['helper-tights']; arms = lambda p: abs(p[0]) > .2 and p[2] > hipz + .05
outer = lambda p: np.hypot(*(p - wrist * np.array([np.sign(p[0]), 1, 1]))[[0, 2]])
jacket = garment(h, 'veste', g, lambda c, f: c[2] > hipz + .015 and c[2] < neck + .055 or arms(c), lambda p: .013 if p[2] > neck - .02 else .022 if arms(p) else .024, lambda p, e: 1. if e and p[2] > neck - .03 else .85 if e and arms(p) else .7 if e else .25 if p[2] > neck - .05 else 0, jacket_m.m, body, shrink=-.045, frames=45)
pants = garment(h, 'pantalon', g, lambda c, f: .2 < c[2] < hipz + .09 and not arms(c), lambda p: .01 if p[2] > hipz + .03 else .03, lambda p, e: 1. if p[2] > hipz + .05 else .9 if e else 0, pants_m.m, body, shrink=-.05, frames=45)
boot = h.mesh('bottes', g, lambda c, f: c[2] < .29); loosen(boot, lambda p: .016 if p[2] > .2 else .011, 8); apply(boot, 'SUBSURF', levels=1); p = co(boot); lowz = p[:, 2] < .03; p[lowz, 2] = np.where(p[lowz, 2] < .016, 0, p[lowz, 2]); ankle = J['foot.L____head']; cen = np.array([0., 0.])
for sg in (1, -1):   # débord de semelle
    k = (np.sign(p[:, 0]) == sg) & (p[:, 2] < .034); c2 = p[k][:, :2].mean(0); p[k, :2] = c2 + (p[k][:, :2] - c2) * 1.05
set_co(boot, p); boot_h = duplicate(boot, 'bottes_h'); apply(boot_h, 'SUBSURF', levels=2)
for x in (boot, boot_h): apply(x, 'SOLIDIFY', thickness=.005, offset=-1)
boot_h.data.materials.append(leather.m)
skin_m = skin_mat((.4, .235, .165)); flesh = h.mesh('peau', ['body'], lambda c, f: c[2] > neck - .045 and abs(c[0]) < .11 or abs(c[0]) > abs(wrist[0]) - .045); flesh_h = duplicate(flesh, 'peau_h'); apply(flesh_h, 'SUBSURF', levels=2); face_masks(h, flesh_h); flesh_h.data.materials.append(skin_m.m)
ey = eyes(h, eye_mat(h).m); eyel = [duplicate(o, o.name + '_low') for o in ey]
# Ceinture et sacoches : silhouette lisible de dos.
metal = Mat('boucle'); metal.bump([(metal.noise(200), .1, .001)]); metal.done(metal.mix(metal.edge(.52, .6), (.05, .05, .048), (.4, .38, .33)), .42, .9); web = fabric('sangle', (.035, .034, .03), (.055, .052, .042), weave=1400, dirt=.5)
zb = hipz + .075; ring = [v for v in co(pants[0]) if abs(v[2] - zb) < .018]; ring = np.array(ring); cx, cy = 0, (ring[:, 1].max() + ring[:, 1].min()) / 2; ra, rb = np.abs(ring[:, 0]).max() + .008, (ring[:, 1].max() - ring[:, 1].min()) / 2 + .009
bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=1, depth=.042, location=(0, cy, zb), end_fill_type='NOTHING'); belt = bpy.context.object; belt.scale = (ra, rb, 1); bpy.ops.object.transform_apply(location=True, scale=True); apply(belt, 'SOLIDIFY', thickness=.006, offset=1); belt.data.materials.append(web.m); gear = [belt]
for a, sz in ((70, (.085, .038, .11)), (112, (.085, .038, .11)), (-10, (.05, .032, .09)), (190, (.05, .032, .09))):
    t = math.radians(a); gear.append(box('sac', (math.cos(t) * (ra + .02), cy + math.sin(t) * (rb + .02), zb - .025), sz, (0, 0, t + math.pi / 2), .009, web.m)); gear.append(box('rabat', (math.cos(t) * (ra + .024), cy + math.sin(t) * (rb + .024), zb + .014), (sz[0] * 1.07, sz[1] * 1.1, .035), (0, 0, t + math.pi / 2), .006, web.m)); gear.append(box('clip', (math.cos(t) * (ra + .024 + sz[1] / 2), cy + math.sin(t) * (rb + .024 + sz[1] / 2), zb - .004), (.02, .008, .02), (0, 0, t + math.pi / 2), .002, metal.m, 2))
gear.append(box('boucle', (0, cy - rb - .006, zb), (.055, .012, .05), (0, 0, 0), .004, metal.m))
for o in gear: rigid(o, 'hips')
gear_h = [duplicate(o, o.name + '_h') for o in gear]
lows = [jacket[0], pants[0], boot, flesh, *eyel, *gear]; highs = [jacket[1], pants[1], boot_h, flesh_h, *ey, *gear_h]
for o in (body,): bpy.data.objects.remove(o)
if os.environ.get('LOOK'):
    for o in lows: o.hide_render = True
    for i, (y, t, d) in enumerate(((25, .88, 3.3), (205, .88, 3.3), (15, H - .12, .95))): shot(f'{TMP}/six_look{i}.png', (0, 0, t), d, y, res=(600, 900))
    raise SystemExit
low = finish('six', arm, lows, highs, organic=(flesh,)); skin([low], arm); export(OUT + '/six.glb', [arm, low])
for i, (y, t, d) in enumerate(((25, .88, 3.3), (205, .88, 3.3), (15, H - .12, .95))): shot(f'{TMP}/six_{i}.png', (0, 0, t), d, y, res=(600, 900))
