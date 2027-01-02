"""Briques communes aux personnages : anatomie MakeHuman (CC0), squelette réduit, tissu simulé, cuisson PBR."""
import json, math, os
import bpy, bmesh
import numpy as np
from mathutils import Vector

MH = os.environ.get('MAKEHUMAN_DATA', '/home/user/makehumancommunity/makehuman/makehuman/data')
OUT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../GAME/3d/assets'))
TMP = os.environ.get('CHAR_TMP', '/tmp/brokenpast-characters')
os.makedirs(TMP, exist_ok=True); os.makedirs(OUT, exist_ok=True)
SIZE = int(os.environ.get('BAKE_SIZE', '2048')); DRAFT = bool(os.environ.get('DRAFT'))
to_bl = lambda p: np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1) * .1   # Y haut, décimètres -> Z haut, mètres


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'
    s.view_settings.view_transform = 'AgX'; s.unit_settings.scale_length = 1
    bpy.ops.preferences.addon_enable(module='io_scene_gltf2')


class Base:
    """Maillage de base et cibles morphologiques."""
    def __init__(self):
        v, vt, self.faces = [], [], {}
        g = None
        for l in open(f'{MH}/3dobjs/base.obj'):
            if l.startswith('v '): v.append([float(x) for x in l.split()[1:4]])
            elif l.startswith('vt '): vt.append([float(x) for x in l.split()[1:3]])
            elif l.startswith('g '): g = l[2:].strip()
            elif l.startswith('f '): self.faces.setdefault(g, []).append([tuple(int(i) - 1 for i in p.split('/')[:2]) for p in l.split()[1:]])
        self.v, self.vt = np.array(v), np.array(vt)
        self.weights = json.load(open(f'{MH}/rigs/default_weights.mhw'))['weights']
        self.skel = json.load(open(f'{MH}/rigs/default.mhskel'))

    def morph(self, targets):
        v = self.v.copy()
        for path, k in targets.items():
            for l in open(f'{MH}/targets/{path}.target'):
                if l[0] == '#' or not l.strip(): continue
                i, x, y, z = l.split(); v[int(i)] += k * np.array([float(x), float(y), float(z)])
        return v


def macro(male=.5, muscle=0., weight=0., race=(1/3, 1/3, 1/3), height=0., ideal=0.):
    """Interpolation des cibles macro ; muscle, weight et height vont de -1 à 1."""
    t = {}
    def add(k, w):
        if abs(w) > 1e-4: t[k] = t.get(k, 0) + w
    tri = lambda x: [('min', max(0, -x)), ('average', 1 - abs(x)), ('max', max(0, x))]
    for sex, s in (('male', male), ('female', 1 - male)):
        for r, rw in zip(('caucasian', 'african', 'asian'), race): add(f'macrodetails/{r}-{sex}-young', s * rw)
        for m, mw in tri(muscle):
            for w, ww in tri(weight):
                stem = f'{sex}-young-{m}muscle-{w}weight'; add(f'macrodetails/universal-{stem}', s * mw * ww)
                if height: add(f'macrodetails/height/{stem}-{"max" if height > 0 else "min"}height', s * mw * ww * abs(height))
                if ideal: add(f'macrodetails/proportions/{stem}-{"ideal" if ideal > 0 else "uncommon"}proportions', s * mw * ww * abs(ideal))
    return t


MERGE = {'upperarm02': 'upperarm01', 'lowerarm02': 'lowerarm01', 'upperleg02': 'upperleg01', 'lowerleg02': 'lowerleg01',
         'shoulder01': 'clavicle', 'pelvis': 'root', 'neck03': 'neck02', 'breast': 'spine02'}
NAMES = {'root': 'hips', 'spine05': 'spine1', 'spine04': 'spine2', 'spine03': 'spine3', 'spine02': 'spine4', 'spine01': 'chest', 'neck01': 'neck1', 'neck02': 'neck2',
         'upperarm01': 'upperarm', 'lowerarm01': 'forearm', 'upperleg01': 'thigh', 'lowerleg01': 'shin', 'wrist': 'hand'}


JAW = ('jaw', 'oris01', 'oris02', 'oris06', 'oris07', 'special04', 'tongue00', 'tongue01', 'tongue02', 'tongue03', 'tongue04', 'tongue05', 'tongue06', 'tongue07')


def keep(bone):
    """Os d'origine -> os du squelette de jeu (le visage suit la tête, sauf la mâchoire)."""
    stem, _, side = bone.partition('.'); side = '.' + side if side else ''
    if stem.startswith('toe'): return 'toe' + side
    if stem.startswith('metacarpal'): return 'hand' + side
    if stem.startswith('finger'): return stem.replace('-', '_') + side
    if stem in ('jaw', 'head', 'foot', 'clavicle'): return stem + side
    stem = MERGE.get(stem, stem)
    if stem == 'root' or stem == 'spine02': side = ''
    if stem in NAMES: return NAMES[stem] + side
    if stem == 'clavicle': return stem + side
    if stem in JAW: return 'jaw'
    return 'head'


ENDS = {'hips': ('spine05', 'head', 'spine05', 'tail'), 'toe': ('toe2-1', 'head', 'toe2-3', 'tail'), 'hand': ('wrist', 'head', 'finger3-1', 'head'), 'upperarm': ('upperarm01', 'head', 'lowerarm01', 'head'),
        'forearm': ('lowerarm01', 'head', 'wrist', 'head'), 'thigh': ('upperleg01', 'head', 'lowerleg01', 'head'), 'shin': ('lowerleg01', 'head', 'foot', 'head'), 'clavicle': ('clavicle', 'head', 'upperarm01', 'head'), 'neck2': ('neck02', 'head', 'head', 'head')}
PARENT = {'spine1': 'hips', 'spine2': 'spine1', 'spine3': 'spine2', 'spine4': 'spine3', 'chest': 'spine4', 'neck1': 'chest', 'neck2': 'neck1', 'head': 'neck2', 'jaw': 'head',
          'clavicle': 'chest', 'upperarm': 'clavicle', 'forearm': 'upperarm', 'hand': 'forearm', 'thigh': 'hips', 'shin': 'thigh', 'foot': 'shin', 'toe': 'foot'}


class Human:
    def __init__(self, base, targets, tweak=None):
        self.b = base; raw = base.morph(targets)
        if tweak: raw = tweak(raw)
        p = to_bl(raw); body = sorted({i for f in base.faces['body'] for i, _ in f}); p[:, 2] -= p[body, 2].min(); self.v = p
        self.joint = {k: p[i].mean(0) for k, i in base.skel['joints'].items()}
        self.w = {}
        for bone, pairs in base.weights.items():
            d = self.w.setdefault(keep(bone), {})
            for i, w in pairs: d[i] = d.get(i, 0) + w

    def armature(self, name):
        arm = bpy.data.armatures.new(name); ob = bpy.data.objects.new(name, arm); bpy.context.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob
        bpy.ops.object.mode_set(mode='EDIT'); inv = {v: k for k, v in NAMES.items()}
        def make(n):
            if n in arm.edit_bones: return arm.edit_bones[n]
            stem, _, side = n.partition('.'); side = '.' + side if side else ''
            a, ae, z, ze = ENDS.get(stem, (inv.get(stem, stem.replace('_', '-')),) * 1 + ('head',) + (inv.get(stem, stem.replace('_', '-')), 'tail'))
            s1 = side if f'{a}{side}____{ae}' in self.joint else ''; s2 = side if f'{z}{side}____{ze}' in self.joint else ''
            if stem.startswith('finger'):
                f, k = stem[6:].split('_'); par = f'finger{f}_{int(k)-1}{side}' if int(k) > 1 else 'hand' + side
            else:
                par = PARENT.get(stem); par = par + side if par and stem in ('upperarm', 'forearm', 'hand', 'shin', 'foot', 'toe') else par
            parent = make(par) if par else None
            e = arm.edit_bones.new(n); e.head = Vector(self.joint[f'{a}{s1}____{ae}']); e.tail = Vector(self.joint[f'{z}{s2}____{ze}'])
            if (e.tail - e.head).length < .005: e.tail = e.head + Vector((0, 0, .03))
            if parent: e.parent = parent
            return e
        for n in list(self.w): make(n)
        bpy.ops.object.mode_set(mode='OBJECT'); self.arm = ob; return ob

    def mesh(self, name, groups, faces=None, uv=True):
        """Objet Blender issu de groupes de faces ; l'attribut `src` garde l'indice d'origine."""
        fs = [f for g in groups for f in self.b.faces[g] if faces is None or faces(self.v[[i for i, _ in f]].mean(0), f)]
        ids = sorted({i for f in fs for i, _ in f}); rem = {v: k for k, v in enumerate(ids)}
        me = bpy.data.meshes.new(name); me.from_pydata(self.v[ids].tolist(), [], [[rem[i] for i, _ in f] for f in fs]); ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
        if uv:
            l = me.uv_layers.new(name='UVMap'); l.data.foreach_set('uv', np.array([self.b.vt[t] for f in fs for _, t in f]).ravel())
        for bone, d in self.w.items():
            vg = None
            for i, w in d.items():
                if i in rem and w > .002:
                    vg = vg or ob.vertex_groups.new(name=bone); vg.add([rem[i]], w, 'REPLACE')
        me.shade_smooth(); return ob


def active(ob, *also):
    for o in bpy.context.selected_objects: o.select_set(False)
    for o in (ob, *also): o.select_set(True)
    bpy.context.view_layer.objects.active = ob


def co(ob): a = np.empty(len(ob.data.vertices) * 3); ob.data.vertices.foreach_get('co', a); return a.reshape(-1, 3)
def normals(ob): a = np.empty(len(ob.data.vertices) * 3); ob.data.vertices.foreach_get('normal', a); return a.reshape(-1, 3)
def set_co(ob, p): ob.data.vertices.foreach_set('co', np.asarray(p).ravel()); ob.data.update()


def apply(ob, kind, **kw):
    active(ob); m = ob.modifiers.new(kind, kind)
    for k, v in kw.items(): setattr(m, k, v)
    bpy.ops.object.modifier_apply(modifier=m.name)


def duplicate(ob, name):
    o = ob.copy(); o.data = ob.data.copy(); o.name = name; bpy.context.collection.objects.link(o); return o


def drape(ob, body, pins, frames=45, shrink=-.02, gravity=1., stiff=12, bend=.35, pressure=0.):
    """Simule le tissu sur le corps, puis fige la pose obtenue."""
    c = body.modifiers.new('hit', 'COLLISION'); body.collision.thickness_outer = .004; body.collision.cloth_friction = 12
    vg = ob.vertex_groups.new(name='pin_cloth')
    for i, w in enumerate(pins):
        if w > 0: vg.add([i], float(w), 'REPLACE')
    m = ob.modifiers.new('cloth', 'CLOTH'); s = m.settings; s.quality = 6; s.mass = .25; s.tension_stiffness = s.compression_stiffness = stiff; s.shear_stiffness = stiff * .5; s.bending_stiffness = bend
    s.vertex_group_mass = 'pin_cloth'; s.shrink_min = shrink; s.effector_weights.gravity = gravity
    if pressure: s.use_pressure = True; s.uniform_pressure_force = pressure
    m.collision_settings.collision_quality = 3; m.collision_settings.distance_min = .003; m.collision_settings.use_self_collision = False; m.collision_settings.self_distance_min = .003
    m.point_cache.frame_start = 1; m.point_cache.frame_end = frames
    sc = bpy.context.scene
    for f in range(1, frames + 1): sc.frame_set(f)
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); p = np.array([v.co[:] for v in ev.data.vertices]); ob.modifiers.remove(m); body.modifiers.remove(c); sc.frame_set(1); set_co(ob, p)
    ob.vertex_groups.remove(ob.vertex_groups['pin_cloth'])


# ---------------------------------------------------------------- matériaux et cuisson
class Mat:
    """Petite façade sur les nœuds Cycles."""
    def __init__(self, name):
        self.m = bpy.data.materials.new(name); self.m.use_nodes = True; self.t = self.m.node_tree; self.t.nodes.clear()
        self.out = self.n('ShaderNodeOutputMaterial'); self.bsdf = self.n('ShaderNodeBsdfPrincipled'); self.link(self.bsdf.outputs[0], self.out.inputs[0]); self.pos = self.n('ShaderNodeTexCoord').outputs['Object']
    def n(self, kind, **kw):
        x = self.t.nodes.new(kind)
        for k, v in kw.items(): setattr(x, k, v)
        return x
    def link(self, a, b): self.t.links.new(a, b)
    def put(self, sock, v):
        if hasattr(v, 'is_output'): self.link(v, sock)
        else: sock.default_value = (*v, 1) if isinstance(v, tuple) and len(v) == 3 and sock.type == 'RGBA' else v
    def math(self, op, a, b=0.): x = self.n('ShaderNodeMath', operation=op); self.put(x.inputs[0], a); self.put(x.inputs[1], b); return x.outputs[0]
    def scale(self, x, y, z): m = self.n('ShaderNodeMapping'); self.link(self.pos, m.inputs[0]); m.inputs['Scale'].default_value = (x, y, z); return m.outputs[0]
    def noise(self, scale, detail=6, rough=.55, vec=None, distort=0.): x = self.n('ShaderNodeTexNoise'); self.link(vec or self.pos, x.inputs['Vector']); x.inputs['Scale'].default_value = scale; x.inputs['Detail'].default_value = detail; x.inputs['Roughness'].default_value = rough; x.inputs['Distortion'].default_value = distort; return x.outputs[0]
    def voronoi(self, scale, feature='F1', vec=None): x = self.n('ShaderNodeTexVoronoi', feature=feature); self.link(vec or self.pos, x.inputs['Vector']); x.inputs['Scale'].default_value = scale; return x.outputs['Distance']
    def wave(self, scale, axis='Z', vec=None, distort=0., detail=2.): x = self.n('ShaderNodeTexWave', bands_direction=axis); self.link(vec or self.pos, x.inputs['Vector']); x.inputs['Scale'].default_value = scale; x.inputs['Distortion'].default_value = distort; x.inputs['Detail'].default_value = detail; return x.outputs[1]
    def ramp(self, f, a, b): x = self.n('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); self.put(x.inputs[0], f); x.inputs[1].default_value = a; x.inputs[2].default_value = b; return x.outputs[0]
    def mix(self, f, a, b, mode='MIX'): x = self.n('ShaderNodeMix', data_type='RGBA', blend_type=mode); self.put(x.inputs[0], f); self.put(x.inputs[6], a); self.put(x.inputs[7], b); return x.outputs[2]
    def attr(self, name): x = self.n('ShaderNodeAttribute', attribute_name=name); return x.outputs['Fac']
    def ao(self, dist=.05, inside=False): x = self.n('ShaderNodeAmbientOcclusion', samples=8, inside=inside); x.inputs['Distance'].default_value = dist; return x.outputs['AO']
    def edge(self, lo=.5, hi=.62): x = self.n('ShaderNodeNewGeometry').outputs['Pointiness']; return self.ramp(x, lo, hi)
    def bump(self, layers):
        prev = None
        for h, strength, dist in layers:
            b = self.n('ShaderNodeBump'); b.inputs['Strength'].default_value = strength; b.inputs['Distance'].default_value = dist; self.put(b.inputs['Height'], h)
            if prev: self.link(prev, b.inputs['Normal'])
            prev = b.outputs[0]
        self.link(prev, self.bsdf.inputs['Normal'])
    def done(self, color, rough=.6, metal=0., emit=None):
        b = self.bsdf; self.color = color; self.put(b.inputs['Base Color'], color); self.put(b.inputs['Roughness'], rough); self.put(b.inputs['Metallic'], metal); self.rough, self.metal = rough, metal
        return self


def paint(ob, name, values):
    a = ob.data.attributes.get(name) or ob.data.attributes.new(name, 'FLOAT', 'POINT'); a.data.foreach_set('value', np.asarray(values, dtype=np.float32))


def mend(a, hole):
    """Comble les pixels où aucun rayon n'a touché, par moyennes de plus en plus larges des voisins valides."""
    lv = [(a * ~hole[..., None], (~hole).astype(np.float32))]
    while lv[-1][0].shape[0] > 1:
        c, w = (x.reshape(x.shape[0] // 2, 2, x.shape[1] // 2, 2, *x.shape[2:]).sum((1, 3)) for x in lv[-1]); lv.append((c / np.maximum(w, 1e-6)[..., None] * (w > 0)[..., None], (w > 0).astype(np.float32)))
    out = lv[-1][0]
    for c, w in lv[-2::-1]: up = out.repeat(2, 0).repeat(2, 1); out = np.where(w[..., None] > 0, c, up)
    return out.astype(np.float32)


def cloth_on_skin(low, col, ao, size):
    """Texels de peau dont le rayon a touché un col ou une manche : sans dominante rouge, et dans l'ombre totale du vêtement."""
    from PIL import Image, ImageDraw
    im = Image.new('L', (size, size)); d = ImageDraw.Draw(im); uv = low.data.uv_layers.active.data; flag = low.data.attributes['peau'].data
    for p in low.data.polygons:
        if flag[p.index].value: d.polygon([(uv[l].uv[0] * size, uv[l].uv[1] * size) for l in p.loop_indices], fill=1, outline=1)
    bad = (np.asarray(im) > 0) & (col[..., 1] > col[..., 0] * .9) & (ao < .3); n = bad.sum()
    for _ in range(3): bad = bad | np.roll(bad, 1, 0) | np.roll(bad, -1, 0) | np.roll(bad, 1, 1) | np.roll(bad, -1, 1)
    print('texels textiles sur la peau', int(n)); return bad & (np.asarray(im) > 0)


def bake(low, highs, name, size=SIZE, cage=.02, samples=None, emissive=None):
    """Cuit couleur, normale et ORM du modèle détaillé vers `low`, puis pose un matériau glTF propre."""
    sc = bpy.context.scene; sc.render.bake.margin = 12
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; self_bake = highs == [low]
    mats = [s.material for s in low.material_slots] if self_bake else [m]
    if not self_bake: low.data.materials.clear(); low.data.materials.append(m)
    img = {}
    for k in ('color', 'normal', 'rough', 'metal', 'ao'):
        i = img[k] = bpy.data.images.new(f'{name}_{k}', size, size, float_buffer=False, is_data=k != 'color')
    srcs = {s.material for h in highs for s in h.material_slots if s.material}
    def run(kind, k, **kw):
        sc.cycles.samples = {'NORMAL': 2, 'AO': 4 if DRAFT else 20}.get(kind, 6)
        for mm in mats:
            n = mm.node_tree.nodes.new('ShaderNodeTexImage'); n.image = img[k]; n.name = 'BAKE'; mm.node_tree.nodes.active = n
        active(low, *[h for h in highs if h is not low]); b = sc.render.bake; b.use_selected_to_active = not self_bake; b.cage_extrusion = cage; b.max_ray_distance = cage * 2.5
        bpy.ops.object.bake(type=kind, **kw)
        for mm in mats:
            for n in [n for n in mm.node_tree.nodes if n.name.startswith('BAKE')]: mm.node_tree.nodes.remove(n)
    def via_emission(sockname, k):   # couleur, rugosité et métal passent par l'émission : aucune lumière mêlée
        undo = []
        for s in srcs:
            nt = s.node_tree; o = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'); b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); e = nt.nodes.new('ShaderNodeEmission'); src = b.inputs[sockname]
            if src.is_linked: nt.links.new(src.links[0].from_socket, e.inputs[0])
            else: v = src.default_value; e.inputs[0].default_value = tuple(v) if hasattr(v, '__len__') else (v, v, v, 1)
            nt.links.new(e.outputs[0], o.inputs[0]); undo.append((nt, o, b, e))
        run('EMIT', k)
        for nt, o, b, e in undo: nt.links.new(b.outputs[0], o.inputs[0]); nt.nodes.remove(e)
    reuse = bool(os.environ.get('REUSE')); px = lambda i: np.array(i.pixels[:], dtype=np.float32).reshape(size, size, 4)
    if reuse:   # repart de la dernière cuisson enregistrée dans CHAR_TMP
        for k in ('color', 'normal', 'orm'): img[k] = bpy.data.images.load(f'{TMP}/{name}_{k}_brut.png'); img[k].colorspace_settings.name = 'sRGB' if k == 'color' else 'Non-Color'
    else:
        via_emission('Base Color', 'color'); via_emission('Roughness', 'rough'); via_emission('Metallic', 'metal'); run('NORMAL', 'normal', normal_space='TANGENT'); run('AO', 'ao')
        orm = np.ones((size, size, 4), np.float32); orm[..., 0] = px(img['ao'])[..., 0]; orm[..., 1] = px(img['rough'])[..., 0]; orm[..., 2] = px(img['metal'])[..., 0]
        i = img['orm'] = bpy.data.images.new(f'{name}_orm', size, size, is_data=True); i.pixels.foreach_set(orm.ravel()); i.update()
    if not reuse:
        for k in ('color', 'normal', 'orm'): img[k].filepath_raw = f'{TMP}/{name}_{k}_brut.png'; img[k].file_format = 'PNG'; img[k].save()
    hole = px(img['color'])[..., :3].max(-1) == 0
    if 'peau' in low.data.attributes: hole |= cloth_on_skin(low, px(img['color']), px(img['orm'])[..., 0], size); low.data.attributes.remove(low.data.attributes['peau'])
    for k in ('color', 'normal', 'orm'): img[k].pixels.foreach_set(mend(px(img[k]), hole).ravel()); img[k].update()
    low.data.materials.clear(); low.data.materials.append(m)
    b = t.nodes['Principled BSDF']; tex = {}
    for k in ('color', 'orm', 'normal'):
        img[k].filepath_raw = f'{TMP}/{name}_{k}.png'; img[k].file_format = 'PNG'; img[k].save(); n = tex[k] = t.nodes.new('ShaderNodeTexImage'); n.image = img[k]
    sep = t.nodes.new('ShaderNodeSeparateColor'); nm = t.nodes.new('ShaderNodeNormalMap'); t.links.new(tex['color'].outputs[0], b.inputs['Base Color']); t.links.new(tex['orm'].outputs[0], sep.inputs[0]); t.links.new(sep.outputs[1], b.inputs['Roughness']); t.links.new(sep.outputs[2], b.inputs['Metallic'])
    t.links.new(tex['normal'].outputs[0], nm.inputs[1]); t.links.new(nm.outputs[0], b.inputs['Normal'])
    gr = bpy.data.node_groups.get('glTF Material Output') or bpy.data.node_groups.new('glTF Material Output', 'ShaderNodeTree')
    if not gr.interface.items_tree: gr.interface.new_socket('Occlusion', socket_type='NodeSocketFloat')
    o = t.nodes.new('ShaderNodeGroup'); o.node_tree = gr; t.links.new(sep.outputs[0], o.inputs[0]); return m


def unwrap(ob, angle=66, margin=.004):
    active(ob); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(angle), island_margin=margin); bpy.ops.object.mode_set(mode='OBJECT')


def skin(obs, arm):
    for o in obs: o.parent = arm; m = o.modifiers.new('Armature', 'ARMATURE'); m.object = arm


def export(path, objs, quality=86):
    active(objs[0], *objs); bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_image_format='WEBP', export_image_quality=quality, export_animations=False, export_yup=True, export_apply=False, export_influence_nb=4, export_extras=True, export_tangents=False)
    print('GLB', path, round(os.path.getsize(path) / 1e6, 2), 'Mo', sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in objs if o.type == 'MESH'), 'triangles')


def shot(path, target=(0, 0, .9), dist=3., yaw=25, pitch=4, res=(700, 1000), samples=32, lens=55, strength=1.):
    sc = bpy.context.scene; w = sc.world or bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.35, .42, .45, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .25 * strength
    for o in [o for o in bpy.data.objects if o.name.startswith('_shot')]: bpy.data.objects.remove(o)
    t = Vector(target); a = math.radians(yaw)
    def light(x, y, z, e, size, col): l = bpy.data.lights.new('_shot', 'AREA'); l.energy = e * strength; l.size = size; l.color = col; o = bpy.data.objects.new('_shot', l); o.location = t + Vector((x, y, z)); o.rotation_euler = (t - o.location).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
    light(1.8, -2.2, 1.9, 130, .7, (1, .93, .82)); light(-2.4, 1.6, 1.4, 150, .5, (.62, .85, 1)); light(-2, -2, -.2, 25, 2, (.8, .9, 1))
    c = bpy.data.cameras.new('_shot'); c.lens = lens; co_ = bpy.data.objects.new('_shotcam', c); p = math.radians(pitch); co_.location = t + Vector((math.sin(a) * math.cos(p), -math.cos(a) * math.cos(p), math.sin(p))) * dist; co_.rotation_euler = (t - co_.location).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(co_); sc.camera = co_
    sc.render.resolution_x, sc.render.resolution_y = res; sc.cycles.samples = samples; sc.cycles.use_denoising = True; sc.render.filepath = path; bpy.ops.render.render(write_still=True)


# ---------------------------------------------------------------- vêtements et peau
def loosen(ob, amount, smooth=6):
    """Écarte un vêtement du corps de `amount(p)` mètres, puis détend la coupe."""
    p, n = co(ob), normals(ob); set_co(ob, p + n * np.array([amount(q) for q in p])[:, None])
    if smooth:
        active(ob); m = ob.modifiers.new('s', 'SMOOTH'); m.factor = .5; m.iterations = smooth; bpy.ops.object.modifier_apply(modifier='s')


def boundary(ob):
    bm = bmesh.new(); bm.from_mesh(ob.data); r = np.array([v.is_boundary for v in bm.verts]); bm.free(); return r


def garment(h, name, group, faces, loose, pin, mat, body, smooth=6, thick=.004, clip=None, **sim):
    """Renvoie (léger, détaillé) : même tissu simulé, deux densités."""
    o = h.mesh(name, group, faces)
    if clip: clip(o)
    loosen(o, loose, smooth); apply(o, 'SUBSURF', levels=1); low = duplicate(o, name + '_low'); n = len(low.data.vertices); apply(o, 'SUBSURF', levels=1)
    p, edge = co(o), boundary(o); pins = [pin(q, e) for q, e in zip(p, edge)]
    import hashlib; key = hashlib.md5(np.round(p, 5).tobytes() + np.round(pins, 3).tobytes() + repr(sorted(sim.items())).encode()).hexdigest()[:12]; cache = f'{TMP}/drape_{name}_{key}.npy'
    if os.path.exists(cache): set_co(o, np.load(cache))
    else: drape(o, body, pins, **sim); np.save(cache, co(o))
    set_co(low, co(o)[:n])
    apply(o, 'SUBSURF', levels=1)
    for x in (low, o): apply(x, 'SOLIDIFY', thickness=thick, offset=1, use_even_offset=False, use_quality_normals=True); x.data.shade_smooth()
    o.data.materials.append(mat); return low, o


def skin_mat(tone=(.42, .24, .17), pale=0.):
    """Peau : grain, rougeurs, veines discrètes ; masques peints par sommet."""
    m = Mat('peau'); n1 = m.noise(9, 5); n2 = m.noise(60, 4); pores = m.voronoi(1500); cell = m.voronoi(420, 'DISTANCE_TO_EDGE')
    r, g, b = tone; c = m.mix(m.ramp(n1, .35, .7), (r * .86, g * .78, b * .74), (r * 1.1, g * 1.08, b * 1.04)); c = m.mix(m.math('MULTIPLY', m.ramp(n2, .5, .8), .28), c, (r * .9, g * .55, b * .5))
    c = m.mix(m.math('MULTIPLY', m.attr('red'), .55), c, (r * .95, g * .5, b * .46)); c = m.mix(m.math('MULTIPLY', m.attr('lips'), .7), c, (r * .72, g * .4, b * .4))
    c = m.mix(m.math('MULTIPLY', m.attr('shade'), .6), c, (r * .42, g * .34, b * .36))
    hair = m.math('MULTIPLY', m.attr('hair'), m.math('ADD', .78, m.math('MULTIPLY', m.ramp(m.noise(900, 2), .35, .6), .22))); c = m.mix(hair, c, (.011, .009, .008))
    if pale: c = m.mix(pale, c, (.5, .47, .44))
    rough = m.math('ADD', .42, m.math('MULTIPLY', n2, .22)); m.bump([(n2, .12, .004), (cell, .22, .0012), (pores, .25, .0006), (m.math('MULTIPLY', m.noise(700, 2, vec=m.scale(1, 1, .35)), m.attr('hair')), .9, .0022)])
    return m.done(c, rough)


def face_masks(h, ob, scalp=True):
    """Lèvres, rougeurs, sourcils et cuir chevelu déduits des articulations du visage."""
    p = co(ob); J = h.joint; eye = {s: J[f'eye.{s}____head'] for s in 'LR'}; top = h.v[:13380, 2].max(); g = lambda d, s: np.exp(-(d / s) ** 2)
    jawx = np.zeros(len(p)); red = np.zeros(len(p)); shade = np.zeros(len(p)); hair = np.zeros(len(p))
    mouth = np.mean([J['oris05____tail'], J['oris01____tail']], 0); d = (p - mouth) * np.array([1 / .027, 1 / .03, 1 / .0085]); lips = np.exp(-(d ** 2).sum(1) ** 1.5)
    for s in 'LR':
        e = eye[s]; sg = 1 if s == 'L' else -1; q = p - e; front = q[:, 1] < 0
        arch = .021 - 5.5 * (q[:, 0] - sg * .004) ** 2 * 1.2; brow = g(q[:, 2] - arch, .0042) * (np.abs(q[:, 0] - sg * .003) < .024) * front; hair = np.maximum(hair, brow * .9)
        red = np.maximum(red, g(np.linalg.norm(q - np.array([sg * .012, -.01, -.045]), axis=1), .026)); shade = np.maximum(shade, .9 * g(np.linalg.norm(q * np.array([.75, .5, 1.1]), axis=1), .0235))
    nose = J['special04____head'] if 'special04____head' in J else mouth; red = np.maximum(red, .6 * g(np.linalg.norm(p - (mouth + np.array([0, -.018, .035])), axis=1), .016))
    if scalp:
        ey = (eye['L'] + eye['R']) / 2; front_line = ey[2] + .067; y = p[:, 1] - ey[1]; line = np.where(y < .045, front_line - np.clip((np.abs(p[:, 0]) - .03) * .35, 0, .012), np.where(y < .105, ey[2] + .018, ey[2] - .055 + .0 * y)); line = np.where((y >= .045) & (y < .075), ey[2] - .005, line)
        hair = np.maximum(hair, np.clip((p[:, 2] - line) / .012, 0, 1))
        ear = (np.abs(p[:, 0]) > .0715) & (p[:, 2] < ey[2] + .035) & (p[:, 2] > ey[2] - .05); hair[ear] = 0
    for k, v in dict(lips=lips, red=red, shade=shade, hair=hair).items(): paint(ob, k, v)


def eye_mat(h, iris=(.09, .13, .12)):
    m = Mat('oeil'); d = m.attr('pupil'); c = m.mix(m.ramp(d, .0066, .0059), (.62, .57, .52), iris); c = m.mix(m.math('MULTIPLY', m.ramp(m.noise(900, 3), .4, .7), m.ramp(d, .0062, .0058)), c, tuple(x * 2.4 for x in iris)); c = m.mix(m.ramp(d, .0025, .002), c, (.004, .004, .004)); c = m.mix(m.math('MULTIPLY', m.ramp(m.noise(260, 6, distort=2), .55, .75), m.ramp(d, .0075, .013)), c, (.5, .2, .17)); return m.done(c, .08)


def eyes(h, mat):
    out = []
    for g in ('helper-l-eye', 'helper-r-eye'):
        o = h.mesh(g, [g]); p = co(o); tip = p[p[:, 1] < p[:, 1].min() + .003].mean(0); tip[1] = p[:, 1].min(); apply(o, 'SUBSURF', levels=2); q = co(o); paint(o, 'pupil', np.hypot(q[:, 0] - tip[0], q[:, 2] - tip[2]) + (q[:, 1] > p[:, 1].mean()) * .1); o.data.materials.append(mat); out.append(o)
    return out


def rigid(ob, bone):
    ob.vertex_groups.clear(); ob.vertex_groups.new(name=bone).add(range(len(ob.data.vertices)), 1, 'REPLACE')


def box(name, loc, size, rot=(0, 0, 0), bevel=.006, mat=None, seg=3):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot); o = bpy.context.object; o.name = name; o.scale = size; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if bevel: apply(o, 'BEVEL', width=bevel, segments=seg, harden_normals=False)
    o.data.shade_smooth()
    if mat: o.data.materials.append(mat)
    return o


def join(obs, name):
    active(obs[0], *obs); bpy.ops.object.join(); o = bpy.context.object; o.name = name; return o


def fabric(name, a, b, weave=900, rough=.85, wear=(.5, .45, .38), dirt=.5, seams=None, decal=None):
    """Toile : armure fine, usure aux arêtes, salissures dans les plis."""
    m = Mat(name); n = m.noise(5, 7, .62); fine = m.noise(140, 4); w1 = m.wave(weave, 'DIAGONAL'); w2 = m.wave(weave, 'Z'); weft = m.math('MULTIPLY', w1, w2); c = m.mix(m.ramp(n, .35, .7), a, b); c = m.mix(m.math('MULTIPLY', weft, .22), c, tuple(x * .55 for x in a))
    if decal: c = decal(m, c)
    lines = None
    if seams: lines = seams(m); c = m.mix(m.math('MULTIPLY', lines, .55), c, tuple(x * .3 for x in a))
    c = m.mix(m.math('MULTIPLY', m.edge(.56, .72), m.math('MULTIPLY', m.ramp(fine, .45, .7), .22)), c, wear); ao = m.ao(.06); c = m.mix(m.math('MULTIPLY', m.ramp(ao, .85, .3), dirt), c, tuple(x * .25 for x in a)); c = m.mix(m.math('MULTIPLY', m.ramp(m.noise(3.1, 8, .7), .54, .72), dirt * .6), c, (.045, .034, .025))
    L = [(fine, .1, .004), (weft, .3, .0008)]
    if lines: L.append((m.math('MULTIPLY', lines, -1.), .8, .0025))
    m.bump(L); return m.done(c, m.math('ADD', rough - .1, m.math('MULTIPLY', n, .2)))


def text_decal(path, lines, size=(1024, 512), font='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', scale=130):
    from PIL import Image, ImageDraw, ImageFont
    im = Image.new('L', size, 0); d = ImageDraw.Draw(im); y = 60
    for s, k in lines: f = ImageFont.truetype(font, int(scale * k)); w = d.textlength(s, font=f); d.text(((size[0] - w) / 2, y), s, fill=255, font=f); y += int(scale * k * 1.25)
    im.save(path); return bpy.data.images.load(path, check_existing=True)


def project(m, img, center, size, axis_x=1., back=False):
    """Projette une image à plat (repère objet) ; masque nul hors du cadre."""
    s = m.n('ShaderNodeSeparateXYZ'); m.link(m.pos, s.inputs[0]); cx, cz = center; u = m.math('ADD', m.math('MULTIPLY', m.math('SUBTRACT', s.outputs[0], cx), axis_x / size[0]), .5); v = m.math('ADD', m.math('MULTIPLY', m.math('SUBTRACT', s.outputs[2], cz), 1 / size[1]), .5)
    k = m.n('ShaderNodeCombineXYZ'); m.put(k.inputs[0], u); m.put(k.inputs[1], v); t = m.n('ShaderNodeTexImage', extension='CLIP', image=img); m.link(k.outputs[0], t.inputs[0]); side = m.math('GREATER_THAN', s.outputs[1], .03) if back else m.math('LESS_THAN', s.outputs[1], -.03); return m.math('MULTIPLY', t.outputs[0], side)


def finish(name, arm, lows, highs, cage=.012, organic=(), **kw):
    """Assemble, déplie, cuit, relie au squelette et exporte."""
    for o in lows:
        if o not in organic: unwrap(o)
        a = o.data.attributes.new('peau', 'INT', 'FACE'); a.data.foreach_set('value', [int(o.name.startswith('peau'))] * len(o.data.polygons))
    low = join(lows, name); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=.003, rotate=True); bpy.ops.object.mode_set(mode='OBJECT')
    bake(low, highs, name, cage=cage, **kw)
    for hh in highs: bpy.data.objects.remove(hh)
    return low


def stretch(h, factors):
    """Allonge des os (axial, radial) par poids de peau ; articulations et aides suivent."""
    h.armature('_t'); B = h.arm.data.bones; n = len(h.v); acc = np.zeros((n, 3)); tot = np.zeros(n); moved = {}
    def walk(b, head):
        a, t = np.array(b.head_local), np.array(b.tail_local); ax = (t - a) / np.linalg.norm(t - a); k, r = factors.get(b.name.partition('.')[0], (1, 1)); S = lambda p: head + ((p - a) @ ax)[:, None] * ax * k + ((p - a) - ((p - a) @ ax)[:, None] * ax) * r
        d = h.w[b.name]; i = np.fromiter(d.keys(), int); w = np.fromiter(d.values(), float); acc[i] += S(h.v[i]) * w[:, None]; tot[i] += w
        for c in b.children: walk(c, S(np.array(c.head_local)[None])[0])
    walk(B['hips'], np.array(B['hips'].head_local)); v = np.where(tot[:, None] > 0, acc / np.maximum(tot, 1e-9)[:, None], h.v); v[:, 2] -= v[:13380, 2].min(); h.v = v
    h.joint = {k: v[i].mean(0) for k, i in h.b.skel['joints'].items()}; bpy.data.objects.remove(h.arm)


def bone_space(h, ob):
    """Coordonnées locales à l'os dominant (z le long de l'os) : les fibres suivent les membres."""
    B = h.arm.data.bones; p = co(ob); best = np.zeros(len(p)); out = np.zeros((len(p), 3)); end = np.zeros(len(p)); names = {g.index: g.name for g in ob.vertex_groups}
    for i, v in enumerate(ob.data.vertices):
        if not v.groups: continue
        g = max(v.groups, key=lambda g: g.weight); b = B[names[g.group]]; q = b.matrix_local.inverted() @ v.co; out[i] = (q.x, q.z, q.y); t = q.y / b.length; end[i] = math.exp(-(min(t, 1 - t) / .16) ** 2) if b.name.partition('.')[0] in ('upperarm', 'forearm', 'thigh', 'shin', 'hand', 'foot') else 0
    E = ob.data.edges; ix = np.empty(len(E) * 2, int); E.foreach_get('vertices', ix); ix = ix.reshape(-1, 2); deg = np.bincount(ix.ravel(), minlength=len(p))
    for _ in range(40): end = .5 * end + .5 * (np.bincount(ix[:, 0], end[ix[:, 1]], len(p)) + np.bincount(ix[:, 1], end[ix[:, 0]], len(p))) / np.maximum(deg, 1)   # insertion fondue
    for k, a in zip('uvw', out.T): paint(ob, 'b' + k, a)
    paint(ob, 'tendon', end)
