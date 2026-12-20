# Word Match (Phoenix)

Tap the clue that matches the word. Ten rounds share one 60 second clock. Your best rounds and your fastest clear stay in this app's data folder. Nothing is sent off the robot.

Tap **Exit** for a thank-you screen with the Social Play Systems mark and a
code for SocialPlaySystems.com. Tap **Exit** again to leave, or wait and the
skill closes. Swipe down leaves right away.

This is a Phoenix skill-kit project, scaffolded the same way as Letter Pop
Lite. `screen.js` is the same face as the 5x1 skill, including that Exit
screen. `rules.js` is the game. `game.js` is the Phoenix host adapter.

From the skill kit folder (the unzipped download or a Phoenix checkout),
with this folder as the project:

```sh
node tools/skill-kit/cli.mjs check <path-to-this-folder>
node tools/skill-kit/cli.mjs pack <path-to-this-folder> --out out/word-match
node tools/skill-kit/cli.mjs info --robot <your-jibo>
node tools/skill-kit/cli.mjs install <path-to-this-folder> --robot <your-jibo>
```

Use Node 20+ for the kit. `NODE_6_5` is an optional trusted local Node
6.5.0 executable; for the exact robot parser add
`--syntax-node "$NODE_6_5"` to check and pack. To try it on your Jibo,
turn on Allow test builds on Jibo (Settings, Developer testing), run
install, and physically tap **Install full-access test** after reviewing
the permissions. When it is running, open Home by touch and choose
**LOCAL / Test — Word Match**.

Phoenix note: JavaScript skills cannot be published to the Phoenix Skill
Store yet (it accepts themes and data-only packages). To share this with
another Phoenix owner, send them this project folder (without any
`.skill-kit/` folder) and they install it with the kit the same way.
