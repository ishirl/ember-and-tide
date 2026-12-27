# Ember & Tide

A co-op puzzle platformer for two people in two places. Ishir walks through lava, Lia walks through water, and neither gets home alone.

**Play:** https://ishirl.github.io/ember-and-tide/

1. Choose **Play together online** and send the link to your partner.
2. They open it in a browser and tap to enter. No install, no account.
3. Pick a level.

Move with the arrow keys or A/D, jump with up, W or space. Keys 1-5 send a reaction.

## How it works
- Plain ES modules and canvas, no build step, no dependencies, no server of its own.
- `src/sim.js` is a deterministic simulation; `src/net/session.js` keeps two copies in step with rollback.
- Players connect directly over WebRTC. Free public MQTT brokers introduce the two browsers and carry the game when a direct link is impossible. Everything sent through them is encrypted with a key that exists only in the invite link.
- Every level has a scripted solution that collects everything: `npm test`.

Run it locally with `npm run serve` and open http://localhost:8123.
