"""Surfaces dures : peintures écaillées, métaux, pièces chanfreinées."""
from lib import *
V = Vector
def paintwork(name, base, under=(.06, .065, .068), chip=.5, rough=.42, decal=None):
    m = Mat(name); n = m.noise(7, 8, .65); f = m.noise(85, 6, .7); e = m.edge(.53, .66); c = m.mix(m.ramp(n, .3, .75), base, tuple(x * .8 for x in base))
    if decal: c = decal(m, c)
    worn = m.math('MULTIPLY', e, m.ramp(f, .42, .5)); scr = m.math('MULTIPLY', m.ramp(m.noise(28, 4, .8, m.scale(1, 9, 1)), .66, .7), chip); worn = m.math('MAXIMUM', worn, scr); c = m.mix(worn, c, under); grime = m.math('MULTIPLY', m.ramp(m.ao(.035), .9, .35), m.math('ADD', .45, m.math('MULTIPLY', n, .6))); c = m.mix(grime, c, (.022, .019, .015)); s = m.n('ShaderNodeSeparateXYZ'); m.link(m.pos, s.inputs[0])
    c = m.mix(m.math('MULTIPLY', m.ramp(s.outputs[2], .2, 0), m.ramp(m.noise(20, 7), .4, .65)), c, (.07, .055, .04)); m.bump([(f, .07, .002), (m.math('MULTIPLY', worn, -1), .35, .0012)]); m.done(c, m.math('ADD', rough, m.math('MULTIPLY', m.math('ADD', f, grime), .18)), m.math('MULTIPLY', worn, .7)); return m.m
def metal(name, col, rough=.35): m = Mat(name); n = m.noise(24, 7, .7); b = m.noise(240, 3, vec=m.scale(1, 1, .06)); c = m.mix(m.ramp(n, .35, .85), col, tuple(x * .68 for x in col)); c = m.mix(m.math('MULTIPLY', m.edge(.54, .66), .7), c, (.55, .53, .5)); c = m.mix(m.ramp(m.ao(.02), .8, .2), c, (.015, .013, .011)); m.bump([(b, .12, .0008)]); m.done(c, m.math('ADD', rough, m.math('MULTIPLY', n, .25)), .95); return m.m
def rubber(name, col=(.014, .015, .016)): m = Mat(name); n = m.noise(60, 6); m.bump([(n, .25, .0015)]); m.done(m.mix(m.ramp(n, .5, .75), col, (.045, .042, .036)), .78); return m.m
parts = {}
def add(o, grp): parts.setdefault(grp, []).append(o); return o
def cyl(grp, a, b_, r, mat, seg=20, bevel=.002, r2=None):
    a, b_ = V(a), V(b_); d = b_ - a; bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=r, radius2=r if r2 is None else r2, depth=d.length, location=(a + b_) / 2, rotation=d.to_track_quat('Z', 'Y').to_euler()); o = bpy.context.object; bpy.ops.object.transform_apply(location=True, rotation=True)
    if bevel: apply(o, 'BEVEL', width=bevel, segments=2, limit_method='ANGLE', angle_limit=math.radians(50))
    active(o); bpy.ops.object.shade_auto_smooth(angle=math.radians(40)); [bpy.ops.object.modifier_apply(modifier=m.name) for m in list(o.modifiers)]; o.data.materials.append(mat); return add(o, grp)
def bx(grp, loc, size, mat, rot=(0, 0, 0), bevel=.006, seg=3): return add(box('b', loc, size, rot, bevel, mat, seg), grp)
def hose(grp, pts, r, mat):
    c = bpy.data.curves.new('c', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 2; c.resolution_u = 6; s = c.splines.new('NURBS'); s.points.add(len(pts) - 1); s.use_endpoint_u = True; s.order_u = min(4, len(pts))
    for p, q in zip(s.points, pts): p.co = (*q, 1)
    o = bpy.data.objects.new('hose', c); bpy.context.collection.objects.link(o); active(o); bpy.ops.object.convert(target='MESH'); o = bpy.context.object; o.data.shade_smooth(); o.data.materials.append(mat); return add(o, grp)
def loft(grp, secs, mat, sub=2, thick=0., bevel=.0):
    """Coque galbée : sections (y, demi-largeur, z bas, z haut, arrondi)."""
    vs, fs, N = [], [], 12
    for y, w, z0, z1, k in secs:
        for i in range(N): a = 2 * math.pi * i / N + math.pi / N; cx, sz = math.cos(a), math.sin(a); f = lambda t: math.copysign(abs(t) ** k, t); vs.append((w * f(cx), y, (z0 + z1) / 2 + (z1 - z0) / 2 * f(sz)))
    for s in range(len(secs) - 1): fs += [(s * N + i, s * N + (i + 1) % N, (s + 1) * N + (i + 1) % N, (s + 1) * N + i) for i in range(N)]
    fs += [tuple(range(N)), tuple(reversed(range((len(secs) - 1) * N, len(secs) * N)))]; me = bpy.data.meshes.new('l'); me.from_pydata(vs, [], fs); o = bpy.data.objects.new('l', me); bpy.context.collection.objects.link(o); active(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    if sub: apply(o, 'SUBSURF', levels=sub)
    o.data.shade_smooth(); o.data.materials.append(mat); return add(o, grp)
def bolts(grp, pts, n, r=.006, mat=None):
    for p in pts: n_ = V(n).normalized(); cyl(grp, V(p) - n_ * .002, V(p) + n_ * .0035, r, mat or steel, 6, .0008)
