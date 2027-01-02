# GPU generator trial

A WebGPU copy of the system generator, kept to measure speed and accuracy. The game does not use it.

- Covers ordinary systems. Nation capitals, rogue planets and young systems (about 4%) stay on the processor.
- `EVEN=1 npx vite build -c experiments/gpu/vite.config.ts` also settles exact ties, and seeds the carbon and chlorine rolls from the diameter alone, so both versions agree. Without it, the processor side is the game's own code.
- Load the built file in a page, then use `TRIAL.gpu()`, `TRIAL.onGpu()`, `TRIAL.pool()` and `TRIAL.compare()`.

Measured 2027-01-01 on an RTX 2070 SUPER with 16 processor threads, 2% capitals:

| Systems | Processor | GPU, with the rest on the processor |
| --- | --- | --- |
| 1,000 | 0.09 to 0.12 s | 0.05 to 0.07 s |
| 10,000 | 0.63 to 0.78 s | 0.09 s |
| 100,000 | 4.7 to 4.9 s | 0.5 to 0.6 s |

Of 97,769 ordinary systems, 97,535 were identical with `EVEN=1`. The shader took 47 to 71 s to compile the first time.
