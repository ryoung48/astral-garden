# Astral Garden

A galaxy generator: shapes, sizes and hyperlanes, held in typed arrays.

```
pnpm install
pnpm dev
```

The generator, map and system screen are ported from [Starreach](https://github.com/ryoung48/starreach).

Stars, orbits, moons, belts and planet types are ported from [Genesis Engine](https://github.com/ryoung48/genesis-engine).

Climate zones follow the Pasta system and thresholds of [koppenpasta](https://github.com/hersfeldtn/koppenpasta) (GPL-3.0). The temperatures and rain they are judged on are estimates of our own.

Planets are drawn by shaders in `src/ui/workers/surfaces`, adapted from Genesis Engine. Each one is generated from its own diameter and mass, so it always looks the same and no two share a surface.
