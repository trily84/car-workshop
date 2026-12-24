# Car workshop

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
| `wiring.js` | Electrical circuits |
| `sound.js` | Sound effects and the voice player |
| `say.json`, `say-*.mp3` | Recorded voices. `say.json` finds a clip by a hash of its text, so changed text needs a new recording |

Progress is saved in the browser on each device.
