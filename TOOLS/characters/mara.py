"""Mara Venn, technicienne : blouse, cheveux attachés, épaules qui portent encore le dernier brancard."""
from lib import *
reset(); b = Base(); t = macro(male=.0, muscle=-.05, weight=-.25, race=(.6, .2, .2), ideal=.6); h = Human(b, t); arm = h.armature('Mara'); J = h.joint
body = h.mesh('body', ['body']); H = co(body)[:, 2].max(); wrist, hipz, neck = J['wrist.L____head'], J['upperleg01.L____head'][2], J['neck01____head'][2]; waist = h.v[18002:18722, 2].max(); print('taille', H, 'hanche', hipz, 'cou', neck, 'taille vêtement', waist)
line = lambda m, x, w: m.ramp(m.math('ABSOLUTE', x), w, w * .35); tag = text_decal(TMP + '/mara.png', [('M. VENN', 1.3), ('TECHNIQUE  B5', .8)])
def seams(m):
    s = m.n('ShaderNodeSeparateXYZ'); m.link(m.pos, s.inputs[0]); x, y, z = s.outputs; front = m.math('LESS_THAN', y, -.03); ax = m.math('ABSOLUTE', x)
    lapel = m.math('MULTIPLY', line(m, m.math('SUBTRACT', ax, m.math('MULTIPLY', m.math('SUBTRACT', z, neck - .22), .32)), .006), m.math('GREATER_THAN', z, neck - .22)); opening = m.math('MULTIPLY', line(m, x, .006), m.math('LESS_THAN', z, neck - .2)); pocket = m.math('MULTIPLY', line(m, m.math('SUBTRACT', z, hipz - .02), .004), m.math('MULTIPLY', m.math('GREATER_THAN', ax, .05), m.math('LESS_THAN', ax, .15)))
    return m.math('MULTIPLY', m.math('MAXIMUM', lapel, m.math('MAXIMUM', opening, pocket)), front)
coat_m = fabric('blouse', (.4, .42, .4), (.56, .57, .54), dirt=.75, rough=.8, seams=seams, decal=lambda m, c: m.mix(project(m, tag, (.075, neck - .2), (.1, .05)), c, (.06, .1, .12))); pants_m = fabric('pantalon', (.05, .07, .08), (.08, .1, .11))
arms = lambda p: abs(p[0]) > .17 and p[2] > hipz + .05; knee = J['lowerleg01.L____head'][2]; cut = knee + .07
def clip(o):   # raccord buste et jupe en une seule pièce
    bm = bmesh.new(); bm.from_mesh(o.data); e = [x for x in bm.edges if x.is_boundary and all(abs(v.co.z - waist) < .05 and abs(v.co.x) < .25 for v in x.verts)]; bmesh.ops.bridge_loops(bm, edges=e); bm.to_mesh(o.data); bm.free(); o.data.shade_smooth()
coat = garment(h, 'blouse', ['helper-tights', 'helper-skirt'], lambda c, f: (f[0][0] < 18002 and (waist + .025 < c[2] < neck + .03 or arms(c))) or (f[0][0] >= 18002 and c[2] > cut), lambda p: .008 if p[2] > neck - .03 else .016, lambda p, e: 1. if e and p[2] > neck - .04 else .8 if e and arms(p) else .2 if p[2] > neck - .05 else 0, coat_m.m, body, clip=clip, shrink=-.03, frames=50)
pants = garment(h, 'pantalon', ['helper-tights'], lambda c, f: .06 < c[2] < cut + .09 and not arms(c), lambda p: .004 if p[2] > cut else .018, lambda p, e: 1. if p[2] > cut + .03 else .5 if e else 0, pants_m.m, body, shrink=-.03, frames=40)
shoe = h.mesh('chaussures', ['helper-tights'], lambda c, f: c[2] < .1); loosen(shoe, lambda p: .007, 5); apply(shoe, 'SUBSURF', levels=1); p = co(shoe); k = p[:, 2] < .02; p[k, 2] = np.where(p[k, 2] < .012, 0, p[k, 2]); set_co(shoe, p); shoe_h = duplicate(shoe, 'chaussures_h'); apply(shoe_h, 'SUBSURF', levels=1); lm = Mat('cuir'); lm.bump([(lm.noise(120), .2, .002)]); lm.done(lm.mix(lm.ramp(lm.noise(30), .4, .7), (.03, .03, .032), (.07, .068, .065)), .45); shoe_h.data.materials.append(lm.m)
skin_m = skin_mat((.46, .3, .235), pale=.25); flesh = h.mesh('peau', ['body'], lambda c, f: c[2] > neck - .075 and abs(c[0]) < .11 or abs(c[0]) > abs(wrist[0]) - .05); flesh_h = duplicate(flesh, 'peau_h'); apply(flesh_h, 'SUBSURF', levels=2); face_masks(h, flesh_h); flesh_h.data.materials.append(skin_m.m)
# Chevelure tirée : calotte décollée du crâne et chignon, mèches en relief.
eye = (J['eye.L____head'] + J['eye.R____head']) / 2
def scalp(c, f):
    y = c[1] - eye[1]; z = c[2] - eye[2]; return z > (.058 if y < .05 else .005 if y < .085 else .03 if y < .105 and abs(c[0]) > .06 else -.035)
hm = Mat('cheveux'); st = hm.noise(95, 5, vec=hm.scale(1, .09, .5)); st2 = hm.noise(300, 3, vec=hm.scale(1, .06, .35)); hm.bump([(st, .7, .008), (st2, .6, .003)]); hm.done(hm.mix(hm.ramp(st, .3, .7), (.014, .009, .007), (.06, .036, .024)), .46)
cap = h.mesh('cheveux', ['body'], scalp); apply(cap, 'SUBSURF', levels=1); q = co(cap); rim = q[boundary(cap)]; dist = np.array([np.linalg.norm(rim - x, axis=1).min() for x in q]); lift = .0012 + .0125 * (1 - np.exp(-(dist / .016) ** 1.3)); set_co(cap, q + normals(cap) * lift[:, None]); rigid(cap, 'head')   # la masse naît au ras du front
bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=20, radius=.04, location=(0, eye[1] + .165, eye[2] + .055)); bun = bpy.context.object; q = co(bun); a = np.arctan2(q[:, 0], q[:, 2]); q *= (1 + .07 * np.sin(a * 5 + q[:, 1] * 90))[:, None]; q[:, 1] *= .8; set_co(bun, q); bun.data.shade_smooth(); active(bun); bpy.ops.object.transform_apply(location=True); rigid(bun, 'head')
hair_h = []
for o in (cap, bun): x = duplicate(o, o.name + '_h'); apply(x, 'SUBSURF', levels=1); x.data.materials.append(hm.m); hair_h.append(x)
ey = eyes(h, eye_mat(h, (.1, .07, .035)).m); eyel = [duplicate(o, o.name + '_low') for o in ey]
bpy.data.objects.remove(body); lows = [coat[0], pants[0], shoe, flesh, cap, bun, *eyel]; highs = [coat[1], pants[1], shoe_h, flesh_h, *hair_h, *ey]; views = ((25, .85, 3.2), (205, .85, 3.2), (20, H - .12, .95))
if os.environ.get('LOOK'):
    for o in lows: o.hide_render = True
    for i, (y, t, d) in enumerate(views): shot(f'{TMP}/mara_look{i}.png', (0, 0, t), d, y, res=(600, 900))
    raise SystemExit
low = finish('mara', arm, lows, highs, organic=(flesh,)); skin([low], arm); export(OUT + '/mara.glb', [arm, low])
for i, (y, t, d) in enumerate(views): shot(f'{TMP}/mara_{i}.png', (0, 0, t), d, y, res=(600, 900))
