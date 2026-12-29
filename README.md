# Urban Descent

A first-person downhill mountain bike game for the browser. Four rides, each with its own light: New York at night, Kyoto on an autumn evening, the Douro valley in the morning mist, and Porto's old town in the afternoon.

![The start screen: NEW YORK in tall neon letters on a steel boom high above the city at night, with the course as a falling line below](./docs/newyork-title.jpg)

[Watch the 42-second gameplay reel with sound effects](./docs/descent.mp4) · [Play offline](#play-offline) · [Deploy to Cloudflare](#deploy-to-cloudflare)

## Play offline

Download [Urban-Descent.html](./Urban-Descent.html) using **Download raw file** on GitHub. Open the saved file in a browser with WebGPU or WebGL 2. The game uses WebGPU when the browser offers it and falls back to WebGL 2 otherwise. The file includes the game, artwork, and fonts, so you can play without a server or internet connection.

The menus are in Japanese. Click **レース開始** (Start Race) or press **Enter**. The camera flies from the start screen down to your handlebars while the numbers 3, 2, 1 rise out of the lane. Hold **↑** to pedal, which you may do during the countdown already, and steer into every bend with **←** and **→**.

The name of the place on the start screen stands in the course itself. The white line below it is the profile of the course, from the start at the top left to the finish at the bottom right. The same line fills with light while a course loads, carries you as a yellow dot during the race, and opens into the results at the end. **Esc** leads back from the loading to the start screen.

## Courses

They stand here as on the start screen, from the one that is kindest to a beginner to the one that is not.

### New York

![Riding under neon signs whose light is mirrored in the wet asphalt of a square at night](./docs/newyork.jpg)

The 3.1 km night course drops 493 m through the layers of the city. It starts on the terraces of an Art Deco tower, crosses flat roofs between wooden water tanks, dives into brick alleys under fire escapes, follows the elevated railway, and passes a square full of neon and the subway on the way to the harbour. The jump at 976 m clears an avenue, a gap of 46 m. The last one, at 2,856 m, crosses an open drawbridge, 48 m wide.

Practice starts are at 880 m (avenue), 1,554 m (elevated railway), 2,040 m (neon square) and 2,718 m (drawbridge).

### Kyoto (京都)

![Riding through a tunnel of vermilion shrine gates in low evening sun](./docs/kyoto.jpg)

The 3.1 km course drops 557 m during one evening: golden light at a mountain shrine, sunset over the temple stage, lanterns in the blue hour by the river. In between are tunnels of vermilion gates, a bamboo grove, stone-paved lanes with wooden town houses, a lantern alley and a covered market. At 1,562 m the ramp leaves the wooden stage and flies 50 m over the maples. The last jump, at 2,976 m, crosses the river.

Practice starts are at 282 m (shrine gates), 1,462 m (stage), 2,254 m (lantern alley) and 2,892 m (river).

The buildings, shops and signs of New York and Kyoto are invented.

### Vale do Douro

![Riding along a ridge past an old white windmill above a sea of morning mist, clock and speed in view](./docs/valley-windmill.jpg)

The 3.2 km course drops 694 m from a white chapel on a granite summit to a wooden pier on the river. It follows a ridge of old windmills, dives into a misty cork oak forest, jumps from terrace to terrace through golden vineyards, and squeezes through a schist village and its wine cellar. The last of its twelve jumps, at 2,790 m, clears a 52 m railway cutting while a train passes below.

Practice starts are at 492 m (windmills), 1,360 m (three terrace jumps), 2,222 m (wine cellar) and 2,690 m (railway).

### Porto

![A rider descending a narrow stone staircase in Porto, seen from behind the handlebars](./docs/porto.jpg)

The 2.6 km course drops 650 m over 24 flights of stairs, three steel bridges, three tunnels, and eleven jumps. The final ramp at 2,430 m launches the rider across a 64 m gap above the Douro at sunset.

To try the last jump right away, select **区間練習 → ドウロ川越え** and hold **↑** through takeoff. The start at 2,378 m gives you a flying entry. Practice runs continue to the finish, and their times do not affect your personal best. The other practice starts are at 72 m, 478 m, and 742 m.

The narrowest alley is 1.18 m wide. With an 86 cm handlebar, riding down the center leaves just 16 cm on either side. Use short steering inputs on the stairs. Line up early and pedal into the first jump at 110 m. You cannot steer in midair.

## Riding the bends

The bike does not turn by itself. A bend pulls it outwards, and the faster you ride, the harder it pulls. Hold it in the lane by steering into the bend:

- Too little, and the bike runs wide with dust flying from the tire. The first touch of the outer wall is a warning. If your hands have not moved 0.45 seconds later, you crash. A fast hit is a crash at once.
- Too much, and the bike cuts to the inside.
- An arrow at the top of the screen announces every bend that takes more than a touch of the bars, also one that waits behind a landing. It stays until you are through. If another bend or a jump follows at once, its sign stands small below.

Holding **↑** alone does not get you to the finish on any course. **カーブ補助** (cornering assist) in settings makes the riding easier, but it never steers for you:

| | On (default) | Off |
| --- | --- | --- |
| Steering | You | You |
| Braking for a bend | Automatic | You |
| Steering too far | Softened | Takes you to the inside quickly |
| A run without mistakes | 2:09 to 2:14 | 2:02 to 2:07 |

## Modes

**タイムアタック** (time trial) is a race against your best time. Each course is divided into sections with a target time. Meet a target and that part of the line turns yellow. The yellow parts add up over several runs. The start screen shows the time to beat at the end of the line: the goal for the whole course, or your best time once you have one.

The second mode fills the same courses with something to eat, in boxes of six: **ナタ集め** (custard tarts) in Portugal, **ドーナツ集め** (doughnuts) in New York and **団子集め** (dango skewers) in Kyoto. Rows on the ground show a good line, and some hang along the arc of a jump. Eat all six to complete a box. Runs are ranked by boxes, then pieces, then time.

Both modes keep separate records for each course and assist setting.

![A row of custard tarts leading down the lane, with a partly filled box of six on screen](./docs/natas.jpg)

![Water fanning out on both sides as the front wheel hits a puddle in a stone alley](./docs/splash.jpg)

- Puddles from the last rain mirror the houses, lamps and sky. Riding through one throws up spray, but it never changes your speed or line.
- **BAM!** marks a glancing hit on the side where a grip clipped the wall, and sparks fly from the grip. A harder hit shows **KRAK!**. You lose speed and the bike kicks away from that side.
- **CRASH!** costs three seconds. After about a second you are back at the last gate, or at the start if you had not reached one, and the clock runs on.
- The timing gates, between 24 and 28 on each course, compare your splits with your best run. A negative split means you are ahead.
- For a close pass, ride within 14 cm of a wall at over 46.8 km/h without touching it. Each 20 m section can count once per run.
- At the finish the clock stops, the run is saved, and the bike rolls out in front of the crowd. The results open a second later. **Enter** opens them at once.

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Steer | ← / → or A / D | Hold an arrow and slide to the other, or drag on the left side |
| Pedal | ↑ or W | Hold 加速 |
| Brake | ↓, S or Space | Hold 減速 |
| Jump | Automatic at ramps | Automatic at ramps |
| Toggle camera motion | C | Settings → カメラの揺れ |
| Toggle the instruments and route notes | H | Settings → 走行情報を表示 |
| Pause | Esc or P | Pause button |
| Restart | R | Pause → リトライ |

The button with the sliders opens settings, and the question mark lists the controls. Choose **グラフィック → 軽量** for lower graphics quality, or turn off **カメラの揺れ** to reduce camera motion. The camera also starts in reduced-motion mode when your system requests it. Use the speaker button or **効果音** in settings to turn all sound effects on or off. **描画方式** in settings shows whether the game is drawing with WebGPU or WebGL 2.

Settings and personal bests stay in the browser. Records from earlier versions, in which the bike took the bends by itself, cannot be compared with yours. They stay in the saved data, but the game no longer shows them. The offline file and each hosted address keep separate records.

## Deploy to Cloudflare

Push the project to GitHub with `package.json`, `package-lock.json`, and `index.html` at the repository root. Keep `src/` and `public/` in the repository. Cloudflare builds the site from source, so you can leave `node_modules/` and `dist/` out of Git.

Choose **one** of the following deployment paths. Both serve the same static game. The game needs no database, API keys, or server-side code.

### Cloudflare Pages via GitHub

1. In the [Cloudflare dashboard](https://dash.cloudflare.com/?to=/:account/workers-and-pages), open **Workers & Pages → Create application**. Follow the **Get started** or **Continue to Pages** link for Pages.
2. Choose **Import an existing Git repository**, connect GitHub, and select your repository.
3. Enter these build settings.

   | Setting | Value |
   | --- | --- |
   | Production branch | `main` or your default branch |
   | Framework preset | None |
   | Root directory | Leave blank for the repository root |
   | Build command | `npm run build` |
   | Build output directory | `dist` |

4. Select **Save and Deploy**. Open the resulting `pages.dev` URL and start a race to check that the 3D course loads.

Cloudflare rebuilds the production site when you push to the production branch. See the [Pages Git integration guide](https://developers.cloudflare.com/pages/get-started/git-integration/).

### Cloudflare Workers with static assets

1. In **Workers & Pages → Create application**, select **GitHub** and choose the repository.
2. Use the repository root and set the Worker name to `urban-descent`. If you choose another name, update `name` in [wrangler.jsonc](./wrangler.jsonc) to match.
3. Set the build command to `npm run build` and the deploy command to `npx wrangler deploy`.
4. Select **Save and Deploy** and open the resulting `workers.dev` URL.

The [Workers configuration](./wrangler.jsonc) points to `./dist`. Workers does not tell the build its address, so also set `SITE_URL` as described in [Search and sharing](#search-and-sharing). For details, see [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/) and [static assets](https://developers.cloudflare.com/workers/static-assets/get-started/).

## Search and sharing

The build prepares the page for search engines, social networks and home screens. Some of that needs the address of the game, which only you know. Set it in one of two ways as soon as the game has the address it will keep, above all when that is a domain of your own:

- `homepage` in [package.json](./package.json), for example `"homepage": "https://your-game.pages.dev/"`
- or the build variable `SITE_URL` in Cloudflare, which overrides `homepage`

| | With an address | Without one |
| --- | --- | --- |
| Picture on shared links | Yes | On Cloudflare Pages only |
| `og:url`, canonical link and full addresses in the structured data | Yes | Left out |
| `sitemap.xml`, named in `robots.txt` | Yes | Left out |

Without an address the build prints a reminder. Everything else is in the project:

- [index.html](./index.html) holds the title, the description, the preview card and the structured data about the game. The card shows [og.jpg](./public/og.jpg), 1200 × 630.
- [404.html](./404.html) is what Cloudflare sends for an address that leads nowhere.
- [site.webmanifest](./public/site.webmanifest) is for installing the game. Browsers show the pictures in [public/screens](./public/screens/) when they offer it.
- [site-meta.mjs](./scripts/site-meta.mjs) fills in the address and writes `robots.txt` and `sitemap.xml`.

After publishing, check the page with the [Rich Results Test](https://search.google.com/test/rich-results) and submit the sitemap in [Search Console](https://search.google.com/search-console).

## Local development

Use Node.js 24 and npm. Run these commands from the project root.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. Add `?renderer=webgl` to the address to force the WebGL 2 fallback. Keep the terminal running while you play. The development URL only works on your machine while the server is running. Share the Cloudflare URL with other players.

| Command | Purpose |
| --- | --- |
| `npm test` | Test all four courses, physics, steering, recovery, practice, sections, natas, records, puddles, spray, camera, directions, lights, muting, timing, the loading, the profile line, the typeface, and what the page tells search engines and social networks. |
| `npm run build` | Generate the static site in `dist/`. |
| `npm run preview` | Serve the latest production build locally. |
| `npm run standalone` | Rebuild `Urban-Descent.html` after changing the game. |

## How it works

- [A course](./src/course.js) is built from a [plan](./src/courses/) of turns, widths, slopes, jumps, gates and natas. Physics, scenery and the [profile line](./src/profile.js) all read the same path.
- [The simulation](./src/descent.js) updates the bike at 120 steps per second. The physics are tuned for gameplay. In a bend it compares what the bend takes of the handlebars, curvature times speed squared, with what the rider gives.
- [A rider without mistakes](./src/rider.js) rides the courses in the tests, and shows the scenery of Kyoto how high people fly over it.
- [Three.js rendering](./src/render.js) draws the city and bike with the WebGPU renderer and falls back to WebGL 2. If the GPU device is lost, the game returns to the title with a new canvas.
- [The camera optics](./src/rush.js) run as one node pipeline: a depth-based motion blur that streaks nearby walls and keeps the distant city sharp, a glow around lamps and windows, the film grade, and dithering. WebGPU smooths edges with 4× multisampling. WebGL 2 multisamples only the handlebars and applies FXAA to the road.
- [Particles](./src/particles.js) for water, sparks and dust are moved by a compute shader, and [the emitter](./src/spray.js) decides how many each splash, scrape, slide or landing throws. WebGL 2 runs the same code with a quarter of the particles.
- [The puddles](./src/puddles.js) darken the paving. The optics pass then follows each reflected ray through the depth buffer to find what the water mirrors.
- [The cockpit](./src/cockpit.js) and [camera](./src/view.js) respond to steering, speed, and landings. The [rider pose](./src/ride.js) controls weight transfer, arm extension and fork compression. [Porto](./src/oldtown.js) with its [riverfront](./src/river.js), [the valley](./src/valley.js), [New York](./src/newyork.js) and [Kyoto](./src/kyoto.js) use batched geometry built in seeded [blocks](./src/stage.js) ahead of the rider. The browser only loads the scenery of the course you ride.
- [The start screen](./src/title.js) is the course itself, seen from an [opening view](./src/openings/). A photograph of that very view stands in the page until the course is built [behind the scenes](./src/backstage.js), then the live picture takes its place. The letters are [outlines](./src/outlines.js) of the interface typeface with a front, a back and sides.
- [The loading](./src/view.js) builds the scenery in small tasks and orders all shaders side by side before the first picture, so the page never stands still and nothing is left to compile during the ride.
- [The instruments](./src/instruments.js) show speed, clock and what comes next from the same path used by the simulation. In midair the route notes switch to a flight timer, unless a bend waits behind the landing.
- [Web Audio](./src/audio.js) generates wind, freewheel, braking, and impact sounds, and the [short sounds of a place](./src/calls.js) such as a train on the viaduct or a temple bell. In midair the tires fall silent, and the wind continues until touchdown.
- [The game loop](./src/main.js) handles input, timing, and saved records.

[Artwork and generation prompts](./ART.md) · [Third-party licenses](./public/licenses.txt) · [Test notes and limitations in Japanese](./docs/verification.md)
