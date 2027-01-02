"""Sujet 666 au réveil : combinaison de stase ajustée, pieds nus, prises d'électrodes et matricule."""
from lib import *
reset(); b = Base(); h = Human(b, macro(male=.58, muscle=.05, weight=-.5, ideal=.4, height=.08)); arm = h.armature('Stase'); J = h.joint; H = h.v[:13380, 2].max(); wrist, hipz, neck, ankle = J['wrist.L____head'], J['upperleg01.L____head'][2], J['neck01____head'][2], J['foot.L____head']
num = text_decal(TMP + '/stase.png', [('666', 2.4)]); line = lambda m, x, w: m.ramp(m.math('ABSOLUTE', x), w, w * .35)
def seams(m):
    s = m.n('ShaderNodeSeparateXYZ'); m.link(m.pos, s.inputs[0]); x, y, z = s.outputs; ax = m.math('ABSOLUTE', x); torso = m.math('LESS_THAN', ax, .17)
    panel = m.math('MULTIPLY', line(m, m.math('SUBTRACT', ax, m.math('ADD', .075, m.math('MULTIPLY', m.math('ABSOLUTE', m.math('SUBTRACT', z, hipz + .2)), .18))), .004), torso); yoke = m.math('MULTIPLY', line(m, m.math('SUBTRACT', z, neck - .1), .004), torso); spine = m.math('MULTIPLY', line(m, x, .007), m.math('GREATER_THAN', y, 0)); return m.math('MAXIMUM', panel, m.math('MAXIMUM', yoke, spine))
def decal(m, c): w = m.ramp(m.noise(45, 6, .7), .34, .5); c = m.mix(m.math('MULTIPLY', project(m, num, (0, neck - .17), (.2, .1), -1, True), w), c, (.04, .07, .075)); return m.mix(m.math('MULTIPLY', project(m, num, (.075, neck - .17), (.09, .045)), w), c, (.04, .07, .075))
suit_m = fabric('combinaison', (.24, .27, .265), (.36, .38, .36), weave=1300, rough=.7, dirt=.7, seams=seams, decal=decal)
suit = h.mesh('combi', ['helper-tights'], lambda c, f: ankle[2] + .03 < c[2] < neck + .035); loosen(suit, lambda p: .003, 1); apply(suit, 'SUBSURF', levels=1); suit_h = duplicate(suit, 'combi_h'); apply(suit_h, 'SUBSURF', levels=2)
# Plis de tension aux articulations.
p, n = co(suit_h), normals(suit_h); k = np.zeros(len(p))
for j, ax_ in (('lowerarm01', 0), ('lowerleg01', 2), ('upperleg01', 2), ('upperarm01', 0)):
    for sd in 'LR': q = J[f'{j}.{sd}____head']; d = np.linalg.norm(p - q, axis=1); k += np.exp(-(d / .075) ** 2) * np.sin((p[:, 2] * 330 + np.sin(p[:, 0] * 60) * 1.6 + p[:, 1] * 50)) * .0022
set_co(suit_h, p + n * k[:, None])
for x in (suit, suit_h): apply(x, 'SOLIDIFY', thickness=.0025, offset=1)
suit_h.data.materials.append(suit_m.m)
flesh = h.mesh('peau', ['body'], lambda c, f: c[2] > neck - .01 and abs(c[0]) < .2 or abs(c[0]) > abs(wrist[0]) - .05 or c[2] < ankle[2] + .06); flesh_h = duplicate(flesh, 'peau_h'); apply(flesh_h, 'SUBSURF', levels=2); face_masks(h, flesh_h); flesh_h.data.materials.append(skin_mat((.4, .235, .165), pale=.12).m); ey = eyes(h, eye_mat(h).m); eyel = [duplicate(o, o.name + '_low') for o in ey]
port = Mat('prise'); port.bump([(port.noise(300), .1, .0005)]); port.done(port.mix(port.edge(.52, .62), (.03, .03, .03), (.3, .3, .29)), .4, .8); ports = []; skinv = co(suit)
for x0, z0, sg, bone in ((.0, neck - .05, 1, 'chest'), (.0, neck - .29, 1, 'spine3'), (.0, hipz + .1, 1, 'spine1'), (.1, neck - .095, -1, 'spine4'), (-.1, neck - .095, -1, 'spine4')):
    c = skinv[(np.sign(skinv[:, 1] - .0) == sg) | True]; c = c[np.argmin(np.hypot(c[:, 0] - x0, c[:, 2] - z0) + (0 if sg > 0 else 0) - sg * c[:, 1] * .6)]; bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=.0125, depth=.014, location=(x0, c[1] + sg * .003, z0), rotation=(math.pi / 2, 0, 0)); o = bpy.context.object; bpy.ops.object.transform_apply(location=True, rotation=True); apply(o, 'BEVEL', width=.003, segments=2); o.data.shade_smooth(); rigid(o, bone); o2 = duplicate(o, 'prise_h'); o2.data.materials.append(port.m); ports.append((o, o2))
lows = [suit, flesh, *eyel, *[a for a, _ in ports]]; highs = [suit_h, flesh_h, *ey, *[a for _, a in ports]]; views = ((25, .88, 3.3), (205, .88, 3.3), (200, H - .3, 1.5))
if os.environ.get('LOOK'):
    for o in lows: o.hide_render = True
    for i, (y, t, d) in enumerate(views): shot(f'{TMP}/stase_look{i}.png', (0, 0, t), d, y, res=(600, 900))
    raise SystemExit
low = finish('stase', arm, lows, highs, organic=(flesh,)); skin([low], arm); export(OUT + '/stase.glb', [arm, low])
for i, (y, t, d) in enumerate(views): shot(f'{TMP}/stase_{i}.png', (0, 0, t), d, y, res=(600, 900))
