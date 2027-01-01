import sys
import tempfile
from pathlib import Path

import bpy
import numpy as np
from PIL import Image

WIDTH, HEIGHT = 1024, 512
SAMPLES = 4
QUALITY = 82
STEEPEST = 12


class Node:
    def __init__(self, tree, socket):
        self.tree, self.socket = tree, socket

    def _math(self, operation, other):
        node = self.tree.nodes.new("ShaderNodeVectorMath" if self.socket.type in ("VECTOR", "RGBA") else "ShaderNodeMath")
        node.operation = operation
        self.tree.links.new(self.socket, node.inputs[0])
        if isinstance(other, Node):
            self.tree.links.new(other.socket, node.inputs[1])
        else:
            node.inputs[1].default_value = (other,) * 3 if node.inputs[1].type == "VECTOR" and not isinstance(other, tuple) else other
        return Node(self.tree, node.outputs[0])

    def __add__(self, other):
        return self._math("ADD", other)

    def __sub__(self, other):
        return self._math("SUBTRACT", other)

    def __mul__(self, other):
        return self._math("MULTIPLY", other)


class Studio:
    def __init__(self):
        self.scene = bpy.context.scene
        self.scene.render.engine = "CYCLES"
        self.scene.cycles.samples = SAMPLES
        self.scene.cycles.use_denoising = False
        self.scene.cycles.use_adaptive_sampling = False
        self.scene.cycles.max_bounces = 0
        self.scene.render.threads_mode = "FIXED"
        self.scene.render.threads = 2
        self.scene.render.resolution_x, self.scene.render.resolution_y = WIDTH, HEIGHT
        self.scene.render.resolution_percentage = 100
        self.scene.render.image_settings.file_format = "OPEN_EXR"
        self.scene.render.image_settings.color_depth = "32"
        for item in list(self.scene.objects):
            bpy.data.objects.remove(item)
        lens = bpy.data.cameras.new("lens")
        lens.type = "PANO"
        lens.panorama_type = "EQUIRECTANGULAR"
        camera = bpy.data.objects.new("camera", lens)
        camera.rotation_euler = (np.pi / 2, 0, 0)
        self.scene.collection.objects.link(camera)
        self.scene.camera = camera
        self.file = Path(tempfile.mkdtemp()) / "field.exr"
        self.open()
        self.toward = self.render(self.at * 0.5 + 0.5)[..., :3] * 2 - 1
        self.toward /= np.linalg.norm(self.toward, axis=-1, keepdims=True)

    def open(self):
        self.scene.world = bpy.data.worlds.new("field")
        self.scene.world.use_nodes = True
        self.tree = self.scene.world.node_tree
        self.tree.nodes.clear()
        self.at = Node(self.tree, self.tree.nodes.new("ShaderNodeTexCoord").outputs["Generated"])

    def noise(self, at, scale, detail=12.0, rough=0.55, seed=0, color=False):
        node = self.tree.nodes.new("ShaderNodeTexNoise")
        self.tree.links.new((at + (seed * 7.31, seed * -3.17, seed * 5.53)).socket, node.inputs["Vector"])
        for name, value in (("Scale", scale), ("Detail", detail), ("Roughness", rough)):
            node.inputs[name].default_value = value
        return Node(self.tree, node.outputs["Color" if color else 0])

    def warped(self, at, scale, amount, seed, detail=5.0):
        return at + (self.noise(at, scale, detail, seed=seed, color=True) - 0.5) * amount

    def cells(self, at, scale, seed=0, edge=True):
        node = self.tree.nodes.new("ShaderNodeTexVoronoi")
        node.feature = "DISTANCE_TO_EDGE" if edge else "F1"
        self.tree.links.new((at + (seed * 7.31, seed * -3.17, seed * 5.53)).socket, node.inputs["Vector"])
        node.inputs["Scale"].default_value = scale
        return Node(self.tree, node.outputs["Distance"])

    def render(self, *channels):
        emit = self.tree.nodes.new("ShaderNodeBackground")
        out = self.tree.nodes.new("ShaderNodeOutputWorld")
        if len(channels) == 1 and channels[0].socket.type in ("VECTOR", "RGBA"):
            self.tree.links.new(channels[0].socket, emit.inputs["Color"])
        else:
            join = self.tree.nodes.new("ShaderNodeCombineXYZ")
            for slot, channel in enumerate(channels):
                self.tree.links.new(channel.socket, join.inputs[slot])
            self.tree.links.new(join.outputs[0], emit.inputs["Color"])
        self.tree.links.new(emit.outputs[0], out.inputs["Surface"])
        self.scene.render.filepath = str(self.file)
        bpy.ops.render.render(write_still=True)
        image = bpy.data.images.load(str(self.file))
        image.colorspace_settings.name = "Non-Color"
        pixels = np.empty(WIDTH * HEIGHT * image.channels, dtype=np.float32)
        image.pixels.foreach_get(pixels)
        pixels = pixels.reshape(HEIGHT, WIDTH, -1)[::-1].copy()
        bpy.data.images.remove(image)
        self.open()
        return pixels

    def fields(self, *channels):
        pixels = self.render(*channels)
        return [pixels[..., slot] for slot in range(len(channels))]


def smooth(low, high, values):
    share = np.clip((values - low) / (high - low), 0, 1)
    return share * share * (3 - 2 * share)


def spread(values):
    low, high = np.percentile(values, (1, 99))
    return np.clip((values - low) / (high - low), 0, 1)


def tint(color):
    return np.array([int(color[slot : slot + 2], 16) for slot in (1, 3, 5)], dtype=np.float32) / 255


def ramp(values, *stops):
    places = [place for place, _ in stops]
    colors = np.array([tint(color) for _, color in stops])
    return np.stack([np.interp(values, places, colors[:, channel]) for channel in range(3)], axis=-1)


def mix(below, above, share):
    above = tint(above) if isinstance(above, str) else above
    return below * (1 - share[..., None]) + above * share[..., None]


def craters(studio, seed, count, largest, smallest=0.008, rays=0.0):
    rng = np.random.default_rng(seed)
    height = np.zeros((HEIGHT, WIDTH), dtype=np.float32)
    bright = np.zeros((HEIGHT, WIDTH), dtype=np.float32)
    places = rng.normal(size=(count, 3))
    places /= np.linalg.norm(places, axis=1, keepdims=True)
    sizes = np.minimum(largest, smallest * (1 - rng.random(count)) ** -0.62)
    rows = np.arcsin(studio.toward[:, 0, 2])
    grain = spread(studio.fields(studio.noise(studio.at, 8, 12, 0.7, seed + 9))[0])
    for place, size in sorted(zip(places, sizes), key=lambda row: -row[1]):
        reach = size * (9 if rays and size > 0.045 else 2.4)
        near = np.nonzero(np.abs(rows - np.arcsin(place[2])) < reach)[0]
        if len(near) == 0:
            continue
        band = slice(near[0], near[-1] + 1)
        away = np.arccos(np.clip(studio.toward[band] @ place, -1, 1)) / size
        inside = away < 1
        rim = np.exp(-(((away - 1) / 0.22) ** 2))
        floor = -0.9 * (1 - np.clip(away, 0, 1) ** 2.5)
        peak = 0.5 * np.exp(-((away / 0.14) ** 2)) if size > 0.05 else 0
        depth = min(1.0, (size / 0.06) ** 0.6)
        height[band] = np.where(inside, height[band] * 0.25, height[band]) + depth * (np.maximum(floor, -0.6) * inside + 0.55 * rim + peak)
        fresh = rng.random()
        if fresh > 0.72:
            bright[band] += 0.5 * np.exp(-((away / 1.5) ** 2))
            if rays and size > 0.045 and fresh > 0.86:
                side = np.cross(place, [0.3, 0.9, 0.2])
                side /= np.linalg.norm(side)
                angle = np.arctan2(studio.toward[band] @ np.cross(place, side), studio.toward[band] @ side)
                spokes = sum(np.cos(angle * beat + rng.random() * 6.3) for beat in (5, 9, 14, 23)) / 4
                bright[band] += rays * (0.25 + 0.75 * smooth(-0.2, 0.8, spokes)) * np.exp(-away / 2.2) * (away > 0.8) * grain[band]
    return height, np.clip(bright, 0, 1)


def rocky(studio, seed, colors, largest=0.22, count=1500, rays=0.7, maria=0.5):
    at = studio.warped(studio.at, 1.6, 0.5, seed)
    base, fine, patch = studio.fields(studio.noise(at, 1.7, 14, 0.58, seed), studio.noise(studio.at, 9, 12, 0.68, seed + 1), studio.noise(at, 1.1, 8, 0.5, seed + 2))
    base, fine, patch = spread(base), spread(fine), spread(patch)
    bowls, bright = craters(studio, seed, count, largest, rays=rays)
    plains = smooth(0.55, 0.72, patch) * maria
    tone = np.clip(0.55 * base + 0.3 * fine + 0.12 * np.clip(bowls, -1, 1) - 0.4 * plains + 0.1, 0, 1)
    color = ramp(tone, (0, colors[0]), (0.35, colors[1]), (0.7, colors[2]), (1, colors[3]))
    color = mix(color, colors[4], bright * 0.6)
    color = np.clip(color * (1 + 0.22 * np.clip(bowls, -1, 1))[..., None], 0, 1)
    height = 0.5 + 0.1 * (base - 0.5) * (1 - plains) + 0.06 * (fine - 0.5) + 0.15 * bowls
    return color, height, np.zeros_like(base)


def icy(studio, seed, colors, cracks, count=46, largest=0.1):
    at = studio.warped(studio.at, 1.3, 0.55, seed)
    base, fine, stain = studio.fields(studio.noise(at, 2.0, 14, 0.6, seed), studio.noise(studio.at, 7, 12, 0.65, seed + 1), studio.noise(at, 1.5, 12, 0.62, seed + 4))
    base, fine, stain = spread(base), spread(fine), spread(stain)
    bent = studio.render(studio.warped(studio.at, 1.6, 0.34, seed + 6, 9) * 0.25 + 0.5)[..., :3] * 4 - 2
    rng = np.random.default_rng(seed)
    lines = np.zeros_like(base)
    halo = np.zeros_like(base)
    for _ in range(count):
        pole, middle = rng.normal(size=(2, 3))
        pole /= np.linalg.norm(pole)
        middle -= pole * (middle @ pole)
        middle /= np.linalg.norm(middle)
        away = np.abs(bent @ pole - rng.uniform(-0.5, 0.5))
        width = 0.0035 + 0.008 * rng.random() ** 3
        along = smooth(-0.2, 0.5, bent @ middle - rng.uniform(-0.5, 0.4))
        strength = rng.uniform(0.35, 1)
        lines = np.maximum(lines, strength * along * np.exp(-((away / width) ** 2)))
        halo = np.maximum(halo, strength * along * np.exp(-away / (width * 5)))
    bowls, bright = craters(studio, seed, 260, largest, rays=0.35)
    color = ramp(np.clip(0.6 * base + 0.4 * fine, 0, 1), (0, colors[0]), (0.45, colors[1]), (1, colors[2]))
    mottle = smooth(0.55, 0.9, stain)
    color = mix(color, cracks, np.clip(0.7 * lines + 0.28 * halo + 0.4 * mottle * (0.5 + 0.5 * fine), 0, 0.85))
    color = mix(color, "#ffffff", bright * 0.5)
    return color, 0.5 + 0.06 * (fine - 0.5) + 0.06 * (base - 0.5) + 0.03 * lines + 0.1 * bowls, np.zeros_like(base)


def lava(studio, seed, crust, glow, scale=3.0, heat=0.4, bowls=0, lakes=0.0):
    at = studio.warped(studio.at, 1.8, 0.45, seed, 10)
    fold = studio.warped(at, 5, 0.12, seed + 2, 8)
    plate, small, warm = studio.fields(studio.cells(fold, scale, seed), studio.cells(fold, scale * 3.1, seed + 1), studio.noise(at, 1.4, 12, 0.58, seed + 3))
    base, fine, flow = studio.fields(studio.noise(at, 2.4, 14, 0.62, seed + 4), studio.noise(fold, 10, 12, 0.68, seed + 5), studio.noise(fold, 3.5, 14, 0.66, seed + 6))
    warm, base, fine, flow = spread(warm), spread(base), spread(fine), spread(flow)
    open_ = smooth(1 - heat - 0.18, 1 - heat + 0.22, warm)
    seams = np.exp(-plate / 0.02) * (0.25 + 0.75 * open_) + 0.75 * np.exp(-small / 0.045) * open_
    pools = smooth(0.66, 0.74, warm * 0.55 + flow * 0.45) * lakes
    molten = np.clip(np.maximum(seams, pools * (0.55 + 0.45 * smooth(0.3, 0.7, fine))) * (0.6 + 0.6 * flow), 0, 1)
    color = ramp(np.clip(0.55 * base + 0.45 * fine, 0, 1), (0, crust[0]), (0.5, crust[1]), (1, crust[2]))
    height = 0.5 + 0.1 * (base - 0.5) + 0.07 * (fine - 0.5) - 0.07 * molten
    if bowls:
        pits, _ = craters(studio, seed, bowls, 0.12)
        height = height + 0.12 * pits
        color = np.clip(color * (1 + 0.15 * np.clip(pits, -1, 1))[..., None], 0, 1)
    hot = ramp(molten, (0, glow[0]), (0.45, glow[1]), (0.8, glow[2]), (1, glow[3]))
    return mix(color, hot, smooth(0.06, 0.4, molten)), height, smooth(0.05, 0.75, molten)


def living(studio, seed, sea, land, water, ice=0.82, scale=1.25, deserts=0.5, reefs=1.0):
    at = studio.warped(studio.at, 1.5, 0.55, seed, 9)
    shape, ridge, moist = studio.fields(studio.noise(at, scale, 15, 0.56, seed), studio.noise(at, 3.2, 14, 0.6, seed + 1), studio.noise(at, 1.9, 12, 0.6, seed + 2))
    fine, edge = studio.fields(studio.noise(studio.at, 11, 12, 0.7, seed + 3), studio.noise(studio.at, 5, 12, 0.65, seed + 4))
    shape = shape + 0.035 * (edge - 0.5)
    level = np.quantile(shape, sea, method="linear")
    above = np.clip((shape - level) / (shape.max() - level), 0, 1)
    below = np.clip((level - shape) / (level - shape.min()), 0, 1)
    ridge = 1 - np.abs(2 * spread(ridge) - 1)
    peaks = ridge**3 * smooth(0.04, 0.35, above)
    fine, moist = spread(fine), spread(moist)
    north = np.abs(studio.toward[..., 2])
    dry = smooth(0.25, 0.7, deserts + 0.35 * np.exp(-(((north - 0.4) / 0.16) ** 2)) - 0.55 * (moist - 0.25) - 0.25 * np.exp(-((north / 0.14) ** 2)))
    ground = ramp(dry * 0.85 + 0.15 * fine, (0, land[0]), (0.4, land[1]), (0.75, land[2]), (1, land[3]))
    cold = smooth(0.55, 0.82, north + 0.18 * (fine - 0.5))
    ground = mix(ground, land[4], cold * 0.75)
    ground = mix(ground, land[5], smooth(0.35, 0.8, peaks + 0.2 * (fine - 0.5)))
    ground = ground * (0.82 + 0.36 * fine)[..., None]
    ocean = ramp(below ** 0.6, (0, water[0]), (0.14, water[1]), (0.5, water[2]), (1, water[3]))
    ocean = mix(ocean, water[0], reefs * 0.35 * (1 - smooth(0, 0.05, below)))
    wet = 1 - smooth(0.0, 0.006, above)
    color = mix(ground, ocean, wet)
    frost = smooth(ice, ice + 0.05, north + 0.16 * (edge - 0.5) + 0.07 * (fine - 0.5) + 0.12 * peaks)
    color = mix(color, "#eef3f7", frost)
    height = 0.4 + (1 - wet) * (0.12 * above**0.6 + 0.3 * peaks + 0.06 * (fine - 0.5)) + 0.03 * frost
    return np.clip(color, 0, 1), height, wet * (1 - frost)


def veiled(studio, seed, colors, bands=2.0, streak=3.4, contrast=1.0, storms=0.35):
    first = studio.warped(studio.at, 1.3, 0.5 * storms, seed, 6)
    slim = studio.warped(first * (1.0, 1.0, streak), 1.7, 0.75 * storms, seed + 1, 8)
    curl = studio.warped(slim, 4.0, 0.3 * storms, seed + 2, 8)
    broad, wisps, fine = studio.fields(studio.noise(slim, bands, 8, 0.5, seed + 3), studio.noise(curl, bands * 2.1, 14, 0.62, seed + 4), studio.noise(curl * (0.6, 0.6, 1.7), bands * 5, 12, 0.66, seed + 5))
    broad, wisps, fine = spread(broad), spread(wisps), spread(fine)
    tone = np.clip(0.5 + contrast * (0.55 * broad + 0.33 * wisps + 0.12 * fine - 0.5), 0, 1)
    color = ramp(tone, (0, colors[0]), (0.35, colors[1]), (0.65, colors[2]), (1, colors[3]))
    north = np.abs(studio.toward[..., 2])
    color = mix(color, colors[0], 0.45 * smooth(0.6, 1, north))
    return color, 0.5 + 0.05 * (wisps - 0.5), np.zeros_like(tone)


def clouds(studio, seed, cover):
    first = studio.warped(studio.at, 1.5, 0.9, seed, 4)
    second = studio.warped(first * (1.0, 1.0, 1.8), 3.2, 0.42, seed + 1, 7)
    third = studio.warped(second, 9, 0.1, seed + 2, 6)
    fronts, puffs, gaps = studio.fields(studio.noise(third, 1.9, 15, 0.6, seed + 3), studio.noise(third, 7, 12, 0.7, seed + 4), studio.noise(first, 1.3, 6, 0.5, seed + 5))
    north = studio.toward[..., 2]
    belts = 0.10 * np.exp(-((north / 0.13) ** 2)) + 0.12 * np.exp(-(((np.abs(north) - 0.68) / 0.2) ** 2)) - 0.10 * np.exp(-(((np.abs(north) - 0.36) / 0.14) ** 2))
    thick = 0.55 * spread(fronts) + 0.25 * spread(puffs) + 0.2 * spread(gaps) + belts
    level = np.quantile(thick, 1 - cover)
    return np.clip(smooth(level - 0.05, level + 0.24, thick) ** 0.8, 0, 1)


def facing(studio):
    return studio.toward[..., 1]


def vesperian(studio, seed):
    color, height, wet = living(studio, seed, 0.5, ("#4d6b3a", "#77813f", "#b08a4f", "#c8a468", "#8b8871", "#8a7a66"), ("#4fa0a8", "#2b7494", "#174d76", "#0c2f54"), ice=2, deserts=0.3)
    edge, fine = studio.fields(studio.noise(studio.at, 2.6, 13, 0.62, seed + 7), studio.noise(studio.at, 10, 12, 0.68, seed + 8))
    day = facing(studio) + 0.5 * (edge - 0.5) + 0.12 * (fine - 0.5)
    color = mix(color, ramp(spread(fine), (0, "#b98a4c"), (1, "#dfbd80")), smooth(0.66, 0.9, day) * 0.9)
    frost = 1 - smooth(-0.12, 0.08, day)
    sheet = ramp(0.5 * spread(edge) + 0.5 * spread(fine), (0, "#a9c4d8"), (0.6, "#d6e5ee"), (1, "#f4f8fa"))
    return mix(color, sheet, frost), height + 0.05 * frost * spread(fine), wet * (1 - frost) * (1 - smooth(0.66, 0.9, day))


def janilithic(studio, seed):
    hot, height, glow = lava(studio, seed, ("#1d1513", "#3a2721", "#5c3d31"), ("#7a1c08", "#d8430d", "#ff8a24", "#ffe08a"), 2.6, 0.75, lakes=1)
    cold, far, _ = rocky(studio, seed + 20, ("#1f1b1c", "#39312f", "#574a45", "#77675f", "#8c7d74"), rays=0.2)
    (edge,) = studio.fields(studio.noise(studio.at, 2.4, 13, 0.62, seed + 9))
    day = smooth(0.05, 0.5, facing(studio) + 0.55 * (edge - 0.5))
    return mix(cold, hot, day), far * (1 - day) + height * day, glow * day


EARTH = (("#2f4d22", "#5d6b33", "#a88a55", "#c9a871", "#6f6a50", "#8d8272"), ("#3f8fa0", "#1f5f86", "#103a63", "#081f3f"))

MAPS = {
    "rockball-0": lambda s: rocky(s, 3, ("#4a4440", "#6f6760", "#928a80", "#b3aba0", "#d9d3c8")),
    "rockball-1": lambda s: rocky(s, 14, ("#3f3632", "#665850", "#8b7a6c", "#ab9a88", "#cfc2b0"), largest=0.3),
    "rockball-2": lambda s: rocky(s, 25, ("#4b3a32", "#765a4b", "#9a7c68", "#b99f8a", "#dac9b6"), maria=0.3),
    "snowball-0": lambda s: icy(s, 5, ("#a5bccb", "#cfdde5", "#f1f6f8"), "#8a6a55"),
    "snowball-1": lambda s: icy(s, 17, ("#8fabbf", "#bdd3df", "#e6f0f5"), "#557894", 26, 0.16),
    "asteroid": lambda s: rocky(s, 31, ("#35302c", "#58504a", "#7b7168", "#9f9488", "#b8aea1"), largest=0.42, count=900, rays=0.1, maria=0.2),
    "stygian": lambda s: rocky(s, 42, ("#171416", "#2c2628", "#433a3b", "#5f5350", "#7c6e68"), rays=0.25),
    "meltball": lambda s: lava(s, 8, ("#1c0d08", "#3a180d", "#5e2a16"), ("#8f1f06", "#e8500c", "#ff9a2b", "#ffe79a"), 3.2, 0.85, lakes=1),
    "hebean": lambda s: lava(s, 19, ("#3b3430", "#6a5d52", "#94826f"), ("#611608", "#c43c0e", "#ff7c20", "#ffc860"), 2.4, 0.3, bowls=260, lakes=0.8),
    "acheronian": lambda s: lava(s, 27, ("#241c1b", "#45332e", "#6d4f43"), ("#4f1208", "#a82c0c", "#ea5a18", "#ffa84a"), 2.0, 0.34, bowls=500),
    "chthonian": lambda s: lava(s, 36, ("#141214", "#2b2628", "#4c4444"), ("#6b1006", "#d6330d", "#ff6c26", "#ffc27a"), 1.5, 0.5, bowls=300),
    "proto-dwarf": lambda s: lava(s, 45, ("#2a100a", "#52200f", "#7c3517"), ("#a32a07", "#f06410", "#ffab38", "#fff0b0"), 4.2, 0.95, bowls=200, lakes=1),
    "proto-terrestrial": lambda s: lava(s, 54, ("#230e0a", "#471b10", "#743019"), ("#a82b08", "#f0600f", "#ffa834", "#fff0b4"), 2.6, 1.0, lakes=1),
    "proto-helian": lambda s: lava(s, 63, ("#3a170d", "#6b2c15", "#a04b22"), ("#b93a0a", "#f57a1c", "#ffbc50", "#fff4c6"), 1.9, 1.05, lakes=1),
    "tectonic": lambda s: living(s, 11, 0.64, *EARTH),
    "oceanic": lambda s: living(s, 23, 0.975, *EARTH, ice=0.93, scale=3.0),
    "arid": lambda s: living(s, 37, 0.03, ("#7a5a38", "#a97a48", "#c99a5f", "#dcb67c", "#b08d68", "#7d5638"), EARTH[1], ice=0.93, deserts=0.55),
    "geo-tidal": lambda s: living(s, 48, 0.5, ("#6b6a4a", "#927a4a", "#b08550", "#c79d66", "#9a9684", "#6f5a48"), ("#7fb0ae", "#4b8896", "#2d5f74", "#17394c"), ice=0.74, scale=1.9),
    "geo-cyclic": lambda s: living(s, 59, 0.16, ("#6d6c3e", "#948050", "#a8623a", "#b98258", "#a39a80", "#6e4634"), ("#8fa58a", "#5b8a83", "#37656b", "#1f444f"), ice=0.9, deserts=0.42),
    "vesperian": lambda s: vesperian(s, 66),
    "jani-lithic": lambda s: janilithic(s, 71),
    "panthalassic": lambda s: living(s, 82, 1.0, EARTH[0], ("#1d6a93", "#17567f", "#0f3f69", "#092a4d"), ice=0.95, reefs=0),
    "telluric": lambda s: veiled(s, 15, ("#9a7440", "#c29a5c", "#dfc187", "#f4e4ba"), 1.5, 2.6, 0.95, 0.6),
    "helian": lambda s: veiled(s, 29, ("#3f7f95", "#64a5b5", "#90c6cd", "#d8eeec"), 1.5, 5.0, 1.0, 0.3),
    "asphodelian": lambda s: veiled(s, 44, ("#4a3a46", "#74596a", "#9c7f8c", "#c9b1b4"), 1.9, 2.4, 1.1, 0.7),
}
CLOUDS = {"clouds-0": (91, 0.5), "clouds-1": (102, 0.62)}


def relief(height):
    north = np.linspace(np.pi / 2, -np.pi / 2, HEIGHT)
    east = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) / (4 * np.pi / WIDTH) / np.maximum(0.15, np.cos(north))[:, None]
    up = -np.gradient(height, np.pi / HEIGHT, axis=0)
    return 0.5 + 0.5 * east / STEEPEST, 0.5 + 0.5 * up / STEEPEST


def save(path, *panels):
    stack = np.concatenate([panel if panel.ndim == 3 else np.repeat(panel[..., None], 3, axis=-1) for panel in panels])
    Image.fromarray((np.clip(stack, 0, 1) * 255 + 0.5).astype(np.uint8)).save(path, quality=QUALITY, method=6)


def main():
    folder = Path(sys.argv[1])
    folder.mkdir(parents=True, exist_ok=True)
    names = sys.argv[2:] or [*MAPS, *CLOUDS]
    studio = Studio()
    for name in names:
        if name in CLOUDS:
            save(folder / f"{name}.webp", clouds(studio, *CLOUDS[name]))
        else:
            color, height, mask = MAPS[name](studio)
            save(folder / f"{name}.webp", color, *relief(height), mask)


if __name__ == "__main__":
    main()
