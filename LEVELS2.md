# Level design brief, chapter 2 (levels 11-20)
Read in this order: CHAPTER2.md (your level's idea and rooms), SPEC.md (all pieces, "Chapter 2 additions" at the end), LEVELS.md (rules for fair levels; all still apply),
tools/bot.js, src/sim.js (the truth), and one good example such as src/levels/level10.js with its solution.
You own `src/levels/levelNN.js` and `src/levels/levelNN.solution.js` only (now placeholders: replace them completely). Work files go outside the project
(a temporary folder of your own).

## What it has to be
- Hard through thinking: 4-8 minutes for two new players who talk to each other. At least two real "aha" moments, each needing both people. Follow the plan's key insight; you may improve the rooms.
- Stands alone: the first room is safe and teaches the new piece by its layout alone. No knowledge of other levels needed.
- Use the whole 36x22 map: 3-4 connected rooms. 4-5 red, 4-5 blue, 1-3 white gems, one heart both can reach together.
- 1-2 lanterns, at places both must pass, after a room is solved. After a death at any later point the level must be finishable from the lantern.
- No lengthy waiting (15 s at most), no tight jumps (12+ frame window, 4 empty rows above a required jump, pools to jump at most 2 wide), no split-second teamwork.
- No soft locks. Every crate room has a bell that BOTH can reach from wherever they can be stuck, or crates that can't get stuck. Think about: partner on the wrong side of a gate, crate in a corner,
  crate left in the wrong room, lever thrown at the wrong time, one player gone ahead.
- No shortcuts past the puzzle: try to beat your own level alone, without the crate, with a jump from the partner's crate, by riding things the wrong way.
- Keep it readable: at most 10 channels, related things near each other, room for the characters (60 units tall, ~45 wide).
- `hint`: one line about the new idea, may name Ishir (fire) and Lia (water), no spoiler. `par` = 3x the bot's time rounded up to 5 s.

## Proof (all must pass before you report)
1. `node tools/play.js NN`: won, no deaths, every gem and the heart. In scripts look entities up by type and position, not by index.
2. `node tools/robust.js NN`: 40/40.
3. `mistakes` in the solution file: at least 3 plausible mistakes, one of them a death after the lantern, one a crate or lever in a bad state. `node tools/mistakes.js NN`: all recovered.
4. Online play adds an input delay of 2-4 frames: scripts and timing must not depend on exact frames.
5. If you want to see it: src/render/preview.html?level=NN through your own http server (port 81NN) and headless Chrome; the art for new pieces is being drawn right now and may be missing at first. Look once before you finish.
## Machine etiquette
12 cores are shared by about 13 agents: one process at a time, `nice -n 10` for searches, 60 s limit each, no worker pools. Kill only by pid. Use bounded searches or reasoning, and say honestly what wasn't checked.
If you find a bug in src/sim.js or the tools: don't edit; SendMessage to "main" with a minimal repro, and work around it. Aim to finish in 20-25 minutes. Report in at most 12 lines: solution walk-through, results, known weak spots.
