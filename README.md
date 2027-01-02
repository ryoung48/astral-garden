# Astral Garden

A galaxy generator: shapes, sizes and hyperlanes, held in typed arrays.

```
pnpm install
pnpm dev
```

`pnpm test` runs every check, and opens the built game in Chrome. To run the simulation without a browser, write a task like `headless/census.ts` and run it with `name=value` settings. Its jobs are spread over every processor core:

```
pnpm headless headless/census.ts seed=starreach systems=100000
```

`headless/economy.ts` runs every empire's economy for a few hundred years over several galaxies. Any number in `src/model/economy/rules` can be changed from the command line, and `blight=150` empties every stockpile and silences every station for 20 years from year 150:

```
pnpm headless headless/economy.ts galaxies=8 years=300 goodsPerBillion=2
pnpm headless headless/economy.ts marginalRoom=0.25
```

The generator, map and system screen are ported from [Starreach](https://github.com/ryoung48/starreach).

Stars, orbits, moons, belts and planet types are ported from [Genesis Engine](https://github.com/ryoung48/genesis-engine).

Planet subclass names follow the classification in Astrometrics: A GM's Guide to Exoplanets, a fan guide for Eclipse Phase. The rules and descriptions here are our own.

Temperature words follow the season thresholds of the Pasta climate system in [koppenpasta](https://github.com/hersfeldtn/koppenpasta) (GPL-3.0).

Planets are drawn by shaders in `src/ui/workers/surfaces`, adapted from Genesis Engine. Each one is generated from its own diameter and mass, so it always looks the same and no two share a surface.
