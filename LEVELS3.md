# Level design brief, chapter 3 (levels 21-30)
Read in this order: CHAPTER3.md (your level's idea), SPEC.md (all pieces; "Chapter 2 additions" and "Chapter 3 additions" at the end), LEVELS.md (fair levels), LEVELS2.md
("What it has to be" and "Proof" apply unless changed here), tools/bot.js, src/sim.js (the truth), and one finished level with its solution (16 or 17 are good).
You own `src/levels/levelNN.js` and `src/levels/levelNN.solution.js` only (now placeholders: replace them completely). Work files go in your own folder outside the project.

## The point of this chapter: hard, but never opaque
Level 12 is the example to avoid: in play it took far too long because nobody could tell what it wanted. Two people who have never seen your level, and no other level,
must be able to look at a room and say within about 20 seconds: what is in our way, what would open it, and what each thing here does. Only the HOW should take thought.
1. **Three rooms: show, use, twist.** In the first room the new idea is the only thing that can be done, nothing kills, nothing can be stuck. Never use something in a hard room that wasn't shown in an easy one.
2. **The goal is in view.** From where the players stand, the blocked way on and the thing that opens it are both on the same floor or directly above/below. One switch does one thing. At most 7 channels in a level, at most 3 per room.
   A switch that does two opposite things is allowed once per level, and only with a note.
3. **No hidden rules.** Anything you can't see by looking goes into a `note` at the spot where it matters (e.g. "Ice never melts under your feet, but it does while you jump"). Don't build on side effects of the physics.
4. **Notes**: 3-5 per level, one per room at least, at most ~60 characters each, plain words, on free wall near eye level in the room they are about. They state the rule or the goal, never the solution.
   Good: "Crates block light. People don't." Bad: "Now it gets interesting..." (says nothing) or "Push the crate to the 2nd beam, then..." (gives it away).
5. **Mistakes are cheap and visible.** A lantern after every room except the last (2-3 in all). Undoing a mistake takes under 10 s. A wrong attempt fails right away, where they can see why.
6. **Set `links: true`.** Lines between a switch and what it works appear when somebody is near one of them, so keep switch and target where a straight line makes sense.
7. One clear route. Dead ends only if they hold a gem. Things that are not needed for anything are left out.

## Same difficulty as chapter 2
4-8 minutes for a first try: three to six steps of real planning in rooms 2 and 3 that need both people, some neat platforming on the way (fair, no split-second timing). Not a tutorial.
If a room is solved by simply doing the only possible thing, it is too easy (except room 1). If you'd need to explain a trick, it is too opaque.
Everything else as in LEVELS2.md: whole 36x22 map, 4-5 red, 4-5 blue, 1-3 white gems, one heart, no soft locks (bells for crates that can be reached from wherever one can be stuck), no shortcuts, `par` = 3x the bot's time rounded up to 5 s.
`hint`: one line that states the level's rule in plain words.

## Proof (all must pass before you report)
1. `node tools/play.js NN` won with every gem and the heart, no deaths. 2. `node tools/robust.js NN` 40/40. 3. at least 3 `mistakes` (one death after a lantern, one crate or switch in a bad state), `node tools/mistakes.js NN` all recovered.
4. `node tools/lag.js NN` 4/4 (online play: late keys, guessed partner). 5. Look at it: `src/render/preview.html?level=NN&me=none&t=1.5` (`t` = seconds to play before the still picture; without it headless pictures may be black; `i0`/`i1` = keys for Ishir/Lia, e.g. `i0=2x60,0x20`) through your own http server (port 82NN) with headless Chrome
(`"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --user-data-dir=<your folder> --window-size=1400,900 --virtual-time-budget=3000 --screenshot=<your folder>/a.png URL`). Check that notes don't cover anything or get covered and that nothing is ambiguous. Fix what you'd have to explain.
6. Cheat search: try by reasoning and a few short scripts to finish without the intended steps. Say honestly what you didn't check.
## Machine etiquette
12 cores shared by 11 agents: one process at a time, `nice -n 10`, 60 s limit each. Stop only processes you started, by pid. Don't commit. If src/sim.js, the renderer or the tools have a bug, don't edit them: SendMessage to "main" with a minimal repro and work around it.
Aim for 20-25 minutes. Report in at most 14 lines: for each room what the players see, the steps of the solution and why it isn't obvious yet fair; results of the six checks; weak spots.
