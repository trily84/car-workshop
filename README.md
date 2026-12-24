# Car Mechanic Garage

A 3D car mechanic game for the browser. Five cars (I4, I6, V6, V8, V12), 52 repairs, customers, a tool shop, wiring for the whole car and read-aloud on every paragraph.

- `public/` is the whole site. There is no build step; Netlify serves it as it is.
- `public/guide.html` is the repair guide for grown-ups.
- Run it locally: `npx serve public`

| File | What it holds |
| --- | --- |
| `app.js` | Scene, controls, info panel, main loop |
| `game.js` | Customers, jobs, money, tools, hands-on work |
| `jobs.js` | Every repair and its steps |
| `book.js` | Repair guide inside the game |
| `data.js` | Text for each part |
| `engine.js`, `bay.js`, `body.js`, `rear.js`, `cabin.js`, `garage.js`, `kit.js` | 3D models |
| `hands.js` | Repair work done on the car: wrench, torque wrench, brush, jug, plugs, lift and so on |
| `players.js` | First screen: list of players, avatar maker |
| `faces.js`, `badge.js` | Customer portraits and player avatars, and the badges of the made-up car makes |
| `wiring.js` | Electrical circuits |
| `look.css`, `icons.js` | The look of the game and every icon |
| `img/` | Landing page and tool pictures, drawn by the scripts in `art/` from the game's own 3D models |
| `cloud.js` | Sign-in by name, online saves, offline play, joining saves from two devices |
| `resume.js` | Loads the page again whenever the player comes back to the game, so the newest save and version are always on screen |
| `sound.js` | Sound effects and the voice player |
| `say.json`, `say-*.mp3` | Recorded voices. `say.json` finds a clip by a hash of its text, so changed text needs a new recording |

Progress is saved online by player name, in the Supabase table `carworkshop_players` (functions `carworkshop_list`, `carworkshop_load` and `carworkshop_save`; the login page lists every player's first name), with a copy on the device for offline play. There is no password: anyone with the address and a player's name can open that save. Any address other than car-workshop-game.netlify.app saves under `t~name`, apart from the real players. The key in `cloud.js` is Supabase's publishable key, which is meant to be public.

The hourly database backup includes this table. To restore one player: `select backup.restore_player('carworkshop', 'Name');`

## Older iPads

The family iPad runs iPadOS 16.2, so the game must not need import maps (16.4) or the CSS `light-dark()` function (17.5). Import files by relative path, and use the `--l*` color variables at the top of `index.html`.
