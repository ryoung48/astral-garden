# Astral Garden

A galaxy generator: shapes, sizes and hyperlanes, held in typed arrays.

```
pnpm install
pnpm dev
```

The generator, map and system screen are ported from [Starreach](https://github.com/ryoung48/starreach).

Stars, orbits, moons, belts and planet types are ported from [Genesis Engine](https://github.com/ryoung48/genesis-engine).

The planet surface maps are drawn with Blender's noise by `scripts/planet_textures.py`. To redraw them, run `pip install bpy pillow`, then `python scripts/planet_textures.py src/ui/workers/surfaces/maps [name ...]`. Each map stacks four 1024x512 panels: color, slope to the east, slope to the north, and a mask of water or glow.

The gas giant textures come from Genesis Engine, which adapted the [Planet Texture Pack](https://screamingbrainstudios.com/dl-planet-texture-pack-1/) by Screaming Brain Studios ([CC0](https://creativecommons.org/publicdomain/zero/1.0/)).
