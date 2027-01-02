"""Écorché : un corps humain sans peau, étiré, dont les yeux ont disparu. Il n'a plus que l'ouïe."""
from lib import *
reset(); b = Base(); h = Human(b, macro(male=.95, muscle=.75, weight=-1, height=.3)); stretch(h, {'upperarm': (1.16, .86), 'forearm': (1.34, .84), 'hand': (1.25, .95), **{f'finger{i}_{j}': (1.55 if j < 3 else 1.9, .82) for i in range(1, 6) for j in (1, 2, 3)}, 'shin': (1.14, .84), 'thigh': (1.06, .84), 'neck1': (1.35, .84), 'neck2': (1.35, .84), 'spine1': (1.1, .8), 'spine2': (1.1, .76), 'spine3': (1.06, .84), 'foot': (1.2, .9), 'hips': (1, .9)})
arm = h.armature('Ecorche'); J = h.joint; o = h.mesh('ecorche', ['body']); ids = co(o)
# Mâchoire décrochée avant toute sculpture : la bouche reste ouverte au repos.
p = co(o); w = np.zeros(len(p)); g = o.vertex_groups.get('jaw')
for v in o.data.vertices:
    for x in v.groups:
        if x.group == g.index: w[v.index] = x.weight
top = p[:, 2].max(); eyes_ = [J['eye.L____head'], J['eye.R____head']]; mouth = J['oris05____tail']; print('taille', top)
pivot = J['jaw____head']
def open_jaw(q, k, a=.5):
    d = q - pivot; c, s = np.cos(a * k), np.sin(a * k); r = d.copy(); r[:, 1] = c * d[:, 1] - s * d[:, 2]; r[:, 2] = s * d[:, 1] + c * d[:, 2]; r[:, 2] -= .012 * k; return pivot + r
p = open_jaw(p, w)
for e in eyes_:   # orbites vides
    d = np.linalg.norm((p - e) * np.array([.8, .7, 1]), axis=1); k = np.exp(-(d / .021) ** 2)[:, None]; p += (e + np.array([0, .016, 0]) - p) * k * .8
nose = mouth + np.array([0, -.012, .045]); k = np.exp(-(np.linalg.norm((p - nose) * np.array([1, .55, .8]), axis=1) / .02) ** 2); p[:, 1] += k * .016
set_co(o, p); low = o; apply(low, 'SUBSURF', levels=1); hi = duplicate(low, 'ecorche_h'); apply(hi, 'SUBSURF', levels=2)
p, n = co(hi), normals(hi); chest, hip, neck = J['spine02____head'], J['upperleg01.L____head'][2], J['neck01____head'][2]; torso = (np.abs(p[:, 0]) < .19) & (p[:, 2] > hip + .1) & (p[:, 2] < neck)
# Côtes, vertèbres et clavicules lisibles sous la chair.
rz = p[:, 2] + np.abs(p[:, 0]) * .55 * np.sign(.02 - p[:, 1]); zone = torso * np.clip((p[:, 2] - hip - .2) / .06, 0, 1) * np.clip((neck - .1 - p[:, 2]) / .08, 0, 1) * np.clip((np.abs(p[:, 0]) - .03) / .03, 0, 1); rib = np.maximum(0, np.sin(rz * 2 * np.pi / .036)) ** .7
back = (p[:, 1] > 0) * np.exp(-(p[:, 0] / .016) ** 2) * ((p[:, 2] > hip) & (p[:, 2] < neck + .1)); vert = np.maximum(0, np.sin(p[:, 2] * 2 * np.pi / .038)) ** .8
set_co(hi, p + n * (rib * zone * .0085 + vert * back * .013 - zone * .003)[:, None]); paint(hi, 'rib', rib * zone); paint(hi, 'spine', vert * back); paint(hi, 'pit', np.max([np.exp(-(np.linalg.norm(p - e, axis=1) / .024) ** 2) for e in eyes_], 0)); lp = np.exp(-(np.linalg.norm((p - mouth - np.array([0, 0, -.018])) * np.array([.7, 1, .6]), axis=1) / .027) ** 2); paint(hi, 'mouth', lp); bone_space(h, hi)
# La version légère reçoit la même sculpture, sans les détails trop fins.
p, n = co(low), normals(low); back = (p[:, 1] > 0) * np.exp(-(p[:, 0] / .016) ** 2) * ((p[:, 2] > hip) & (p[:, 2] < neck + .1)); set_co(low, p + n * (np.maximum(0, np.sin(p[:, 2] * 2 * np.pi / .038)) * back * .009)[:, None])
m = Mat('chair'); cb = m.n('ShaderNodeCombineXYZ')
for i, k in enumerate('uvw'): m.link(m.attr('b' + k), cb.inputs[i])
def stretch_vec(z): x = m.n('ShaderNodeMapping'); m.link(cb.outputs[0], x.inputs[0]); x.inputs['Scale'].default_value = (1, 1, z); return x.outputs[0]
fib = m.noise(170, 5, .6, stretch_vec(.05), .4); fine = m.noise(520, 3, .6, stretch_vec(.04)); bundle = m.voronoi(42, 'DISTANCE_TO_EDGE', stretch_vec(.12)); blotch = m.noise(7, 7, .65); vein = m.ramp(m.math('ABSOLUTE', m.math('SUBTRACT', m.noise(15, 3, .5, distort=1.4), .5)), .022, .006)
c = m.mix(m.ramp(fib, .3, .68), (.05, .006, .005), (.19, .026, .018)); c = m.mix(m.math('MULTIPLY', m.ramp(fine, .55, .75), .4), c, (.34, .13, .09)); c = m.mix(m.math('MULTIPLY', m.ramp(bundle, .05, .0), .75), c, (.035, .005, .005)); fat = m.math('MULTIPLY', m.ramp(blotch, .52, .7), .55); c = m.mix(fat, c, (.24, .12, .065))
tend = m.math('MULTIPLY', m.attr('tendon'), m.ramp(fib, .25, .6)); c = m.mix(m.math('MULTIPLY', tend, .6), c, (.33, .22, .15)); bone = m.math('MAXIMUM', m.math('MULTIPLY', m.attr('rib'), .5), m.math('MULTIPLY', m.attr('spine'), .85)); c = m.mix(bone, c, (.36, .25, .17)); c = m.mix(m.math('MULTIPLY', vein, .6), c, (.05, .012, .03)); c = m.mix(m.ramp(m.attr('pit'), .25, .75), c, (.012, .003, .003)); c = m.mix(m.math('MULTIPLY', m.attr('mouth'), .7), c, (.03, .004, .004)); c = m.mix(m.math('MULTIPLY', m.ramp(m.ao(.05), .8, .25), .7), c, (.03, .004, .004))
m.bump([(blotch, .2, .01), (bundle, .6, .004), (fib, .7, .0035), (fine, .45, .0012), (vein, .5, .003)]); m.done(c, m.math('ADD', .2, m.math('MULTIPLY', blotch, .35))); hi.data.materials.append(m.m)
# Dents : rangées d'origine allongées, et griffes au bout des doigts.
tm = Mat('dents'); tm.bump([(tm.noise(90), .3, .002)]); tm.done(tm.mix(tm.ramp(tm.noise(60, 5), .35, .7), (.3, .2, .11), (.55, .46, .32)), .32); lows, highs = [low], [hi]
rng = np.random.default_rng(6)
for g, up in (('helper-upper-teeth', 1), ('helper-lower-teeth', 0)):
    t0 = co(h.mesh(g, [g])); bpy.data.objects.remove(bpy.data.objects[g]); arc = t0[t0[:, 1] < np.percentile(t0[:, 1], 75)]; R = np.abs(arc[:, 0]).max() * .92; yc = arc[:, 1].min() + R * 1.05; z = np.median(t0[:, 2]) + (.004 if up else -.002); teeth = []
    for a in np.linspace(-1.25, 1.25, 15):
        ln = rng.uniform(.013, .024) * (1.25 if abs(a) > .25 and abs(a) < .55 else 1); q = np.array([[math.sin(a) * R, yc - math.cos(a) * R * 1.05, z]]); bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=.0036, radius2=.0005, depth=ln, location=(0, 0, 0), rotation=(math.pi if up else 0, 0, 0)); c_ = bpy.context.object; bpy.ops.object.transform_apply(rotation=True); pts = co(c_) + q + np.array([0, 0, -ln / 2 if up else ln / 2]) + np.array([0, rng.uniform(-.002, .002), 0]); set_co(c_, pts if up else open_jaw(pts, np.ones(len(pts)))); c_.data.shade_smooth(); rigid(c_, 'head' if up else 'jaw'); teeth.append(c_)
    t1 = join(teeth, g); t1.data.materials.clear(); t2 = duplicate(t1, g + '_h'); t2.data.materials.append(tm.m); lows.append(t1); highs.append(t2)
for s in 'LR':
    for f in range(1, 6):
        B = arm.data.bones[f'finger{f}_3.{s}']; d = (B.tail_local - B.head_local).normalized(); ln = .05 if f > 1 else .036; bpy.ops.mesh.primitive_cone_add(vertices=10, radius1=.0062, radius2=.0004, depth=ln, location=B.tail_local + d * (ln * .28), rotation=d.to_track_quat('Z', 'Y').to_euler()); c_ = bpy.context.object; bpy.ops.object.transform_apply(location=True, rotation=True); apply(c_, 'SUBSURF', levels=1); c_.data.shade_smooth(); rigid(c_, B.name); c2 = duplicate(c_, c_.name + '_h'); c2.data.materials.append(tm.m); lows.append(c_); highs.append(c2)
views = ((25, top / 2, 3.9), (205, top / 2, 3.9), (22, top - .16, 1.1))
if os.environ.get('LOOK'):
    for x in lows: x.hide_render = True
    for i, (y, t, d) in enumerate(views): shot(f'{TMP}/flayed_look{i}.png', (0, 0, t), d, y, res=(700, 900))
    raise SystemExit
out = finish('ecorche', arm, lows, highs, organic=(low,)); skin([out], arm); export(OUT + '/ecorche.glb', [arm, out])
for i, (y, t, d) in enumerate(views): shot(f'{TMP}/flayed_{i}.png', (0, 0, t), d, y, res=(700, 900))
