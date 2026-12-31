"""Renders tumbling 3D rose petals and glossy hearts with Blender (Cycles, transparent).

Needs Python 3.13 with `pip install bpy`, and Pillow for pack.py:
    python petals.py frames petal && python petals.py frames heart
    python pack.py frames ../public/effects/petals.webp
"""
import math
import sys
import bpy
from mathutils import Vector

out, kind = sys.argv[1], sys.argv[2]
FRAMES, SIZE = 24, 160

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 40
scene.render.threads_mode = 'FIXED'
scene.render.threads = 3
scene.render.film_transparent = True
scene.render.resolution_x = scene.render.resolution_y = SIZE
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'

material = bpy.data.materials.new('surface')
material.use_nodes = True
shader = next(n for n in material.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
shader.inputs['Base Color'].default_value = (0.62, 0.012, 0.045, 1) if kind == 'petal' else (0.8, 0.03, 0.09, 1)
shader.inputs['Roughness'].default_value = 0.42 if kind == 'petal' else 0.12

if kind == 'petal':
    # A cupped, slightly wavy sheet with a curled lip.
    n = 28
    verts, faces = [], []
    for i in range(n + 1):
        v = i / n
        half = 0.95 * math.sin(math.pi * min(1, v * 0.86 + 0.07)) ** 0.75
        for j in range(n + 1):
            u = j / n * 2 - 1
            x = u * half
            y = (v - 0.5) * 2.1 - 0.16 * (1 - abs(u)) * (v > 0.85) * (v - 0.85) / 0.15
            z = 0.5 * x * x + 0.35 * (v - 0.45) ** 2 - 0.45 * max(0, v - 0.75) ** 1.5 + 0.05 * math.sin(5 * u + 4 * v)
            verts.append((x, y, z))
    for i in range(n):
        for j in range(n):
            a = i * (n + 1) + j
            faces.append((a, a + 1, a + n + 2, a + n + 1))
    mesh = bpy.data.meshes.new('petal')
    mesh.from_pydata(verts, [], faces)
    obj = bpy.data.objects.new('petal', mesh)
    scene.collection.objects.link(obj)
    solid = obj.modifiers.new('solid', 'SOLIDIFY')
    solid.thickness = 0.035
else:
    # A puffy heart: the outline shrinks towards the middle as it rises.
    outline, rings = 96, 22
    verts, faces = [], []
    for side in (1, -1):
        start = len(verts)
        for r in range(rings + 1):
            angle = math.pi / 2 * r / rings
            scale, z = math.cos(angle) ** 0.8 if r < rings else 0.0005, side * 0.42 * math.sin(angle)
            for k in range(outline):
                t = 2 * math.pi * (k + 0.5) / outline
                x = 16 * math.sin(t) ** 3 / 18
                y = (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t) + 2.5) / 18
                verts.append((x * scale, y * scale, z))
        for r in range(rings):
            for k in range(outline):
                a, b = start + r * outline + k, start + r * outline + (k + 1) % outline
                quad = (a, b, b + outline, a + outline)
                faces.append(quad if side < 0 else quad[::-1])
    mesh = bpy.data.meshes.new('heart')
    mesh.from_pydata(verts, [], faces)
    obj = bpy.data.objects.new('heart', mesh)
    scene.collection.objects.link(obj)

obj.data.materials.append(material)
for poly in obj.data.polygons:
    poly.use_smooth = True


def area(location, color, energy, size):
    light = bpy.data.lights.new('area', 'AREA')
    light.color, light.energy, light.size = color, energy, size
    lamp = bpy.data.objects.new('area', light)
    lamp.location = location
    lamp.rotation_euler = (-Vector(location)).to_track_quat('-Z', 'Y').to_euler()
    scene.collection.objects.link(lamp)


# Same mood as the portrait: a soft key light and a hot red rim from behind.
area((-3, 3, 4), (1, 0.86, 0.78), 260, 2)
area((3.5, 1.5, -3), (1, 0.16, 0.05), 900, 2)
area((-3.5, -2, -2.5), (1, 0.3, 0.1), 420, 2)
world = bpy.data.worlds.new('world')
world.use_nodes = True
for node in world.node_tree.nodes:
    if node.type == 'BACKGROUND':
        node.inputs[0].default_value = (0.05, 0.01, 0.015, 1)
scene.world = world

camera = bpy.data.objects.new('camera', bpy.data.cameras.new('camera'))
camera.data.type = 'ORTHO'
camera.data.ortho_scale = 2.9
camera.location = (0, 0, 6)
scene.collection.objects.link(camera)
scene.camera = camera

for frame in range(FRAMES):
    turn = 2 * math.pi * frame / FRAMES
    if kind == 'petal':
        obj.rotation_euler = (turn, 0.55 * math.sin(turn), 0.6 + 0.5 * math.cos(turn))
    else:
        obj.rotation_euler = (0.18 * math.sin(turn), turn, 0.12 * math.sin(turn))
    scene.render.filepath = f'{out}/{kind}-{frame:02d}.png'
    bpy.ops.render.render(write_still=True)
print('done', kind)
