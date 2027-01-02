# Astral Garden

A galaxy generator: shapes, sizes and hyperlanes, held in typed arrays.

```
pnpm install
pnpm dev
```

The game needs a browser with WebGPU. Star systems are built on the graphics card by the shaders in `src/model/system/generator/program`, and nowhere else, so every rule about what a system holds is changed there.

```
pnpm test
```

The tests run the same shaders without a graphics card, on Mesa's software Vulkan driver. In Claude Code's cloud sessions the first run installs that driver by itself. On another Linux machine without a Vulkan driver, install `mesa-vulkan-drivers`. Use `src/test/gpu.ts` to build systems in a test.

The galaxy generator, map and system screen are ported from [Starreach](https://github.com/ryoung48/starreach).

Stars, orbits, moons, belts and planet types are ported from [Genesis Engine](https://github.com/ryoung48/genesis-engine).

Planet subclass names follow the classification in Astrometrics: A GM's Guide to Exoplanets, a fan guide for Eclipse Phase. The rules and descriptions here are our own.

Temperature words follow the season thresholds of the Pasta climate system in [koppenpasta](https://github.com/hersfeldtn/koppenpasta) (GPL-3.0).

Planets are drawn by shaders in `src/ui/workers/surfaces`, adapted from Genesis Engine. Each one is generated from its own diameter and mass, so it always looks the same and no two share a surface.
