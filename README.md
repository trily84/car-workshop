# Car Mechanic Garage

A 3D car mechanic game for the browser. Twelve cars, three motorcycles and two semi trucks (I4, I6, V6, V8, V12, the GT8 and GT12 sports cars, and the T8 and T6 four-door pickups, the MV4 and MV6 minivans, and the mid-engine X12 supercar, the SB4 sport bike, the CR2 cruiser the DB1 dirt bike, and the BR15 long-hood and BR13 aero semi trucks with sleepers), 105 repairs, customers, a tool shop, wiring for the whole car and read-aloud on every paragraph.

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
| `mid.js`, `cockpit.js` | The mid-engine car: its body, layout and own part descriptions (`MIDINFO`), and its dashboard |
| `moto.js`, `motokit.js`, `mototext.js`, `motojobs.js` | The motorcycles: the three models, the shapes they share, their part descriptions and wiring, and their repairs. A step's hands-on work is set by `MARKS` in `motojobs.js` |
| `truck.js`, `truckkit.js`, `diesel.js`, `truckcab.js`, `trucktext.js` | The semi trucks: the two bodies, the shapes they share, the engines and gearboxes, the cab and bed, and their part descriptions and wiring. `reflect` in `truck.js` photographs the garage once so the chrome mirrors it. `truckjobs.js` holds their 30 diesel repairs (batteries, fuel, air brakes, turbo, EGR, exhaust filter, DEF and so on); new or changed words need a recording (see `say.json`), or the device's own voice reads them |
| `hands.js` | Repair work done on the car: wrench, torque wrench, brush, jug, plugs, lift and so on |
| `players.js` | First screen: list of players, avatar maker |
| `faces.js`, `badge.js` | Customer portraits and player avatars, and the badges of the made-up car makes |
| `wiring.js` | Electrical circuits |
| `look.css`, `icons.js` | The look of the game and every icon |
| `img/` | Landing page and tool pictures, drawn by the scripts in `art/` from the game's own 3D models |
| `cloud.js` | Sign-in by name, online saves, offline play, joining saves from two devices |
| `resume.js` | Picks up the newest save when the player comes back to the game, without loading the page again |
| `lite.js` | Light version of the 3D for weak tablets |
| `sound.js`, `sound-worker.js` | Sound effects and the voice player. `ENG` holds the exhaust note of every car; the worker makes the engine loops in the background |
| `say.json`, `say-*.mp3` | Recorded voices. `say.json` finds a clip by a hash of its text, so changed text needs a new recording |

Progress is saved online by player name, in the Supabase table `carworkshop_players` (functions `carworkshop_list`, `carworkshop_load` and `carworkshop_save`; the login page lists every player's first name), with a copy on the device for offline play. There is no password: anyone with the address and a player's name can open that save. Any address other than car-workshop-game.netlify.app saves under `t~name`, apart from the real players. The key in `cloud.js` is Supabase's publishable key, which is meant to be public.

The hourly database backup includes this table. To restore one player: `select backup.restore_player('carworkshop', 'Name');`

## Older iPads

The family iPad runs iPadOS 16.2, so the game must not need import maps (16.4) or the CSS `light-dark()` function (17.5). Import files by relative path, and use the `--l*` color variables at the top of `index.html`.

## Weak tablets (Kindle Fire)

`lite.js` turns on a light version by itself on Fire tablets, on Android devices with 2 GB of memory or less, and on Android devices that stay slow at the lowest setting. It keeps every part, tap and repair, with fewer triangles, one shared material for most parts, simple reflections and shadows that refresh once things stand still. Open the game with `?lite=1` or `?lite=0` to compare the two on any device. When adding models, use the helpers in `kit.js` and take `THREE` from there, never from the library file, so the light version covers them too.
