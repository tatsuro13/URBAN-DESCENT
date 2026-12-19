# Urban Descent

A downhill mountain bike game for the browser. Race the clock through Porto's old town in first person, or chase five computer-controlled riders through San Francisco.

![A rider descending a narrow stone staircase in Porto, seen from behind the handlebars](./docs/porto.jpg)

[Watch 10 seconds of gameplay with sound](./docs/descent.mp4) · [Play offline](#play-offline) · [Deploy to Cloudflare](#deploy-to-cloudflare)

## Play offline

Download [Urban-Descent.html](./Urban-Descent.html) using **Download raw file** on GitHub. Open the saved file in a browser with WebGL 2 support. The file includes the game, artwork, and fonts, so you can play without a server or internet connection.

The menus are in Japanese. Leave **タイムアタック** (Time Trial) selected for Porto, or choose **6人レース** (Six-Rider Race) for San Francisco. Click **レース開始** (Start Race) or press **Enter**. Hold **↑** to pedal after the countdown.

## Courses

| Course | Distance | Descent | Goal |
| --- | ---: | ---: | --- |
| Porto | 2.4 km | 551 m | Beat your best time through 24 flights of stairs, three bridges, and ten jumps. |
| San Francisco | 1.8 km | 270 m | Dodge the red-and-white barriers and finish ahead of five rivals. |

### Porto

The narrowest alley is 1.18 m wide. With an 86 cm handlebar, riding down the center leaves just 16 cm on either side. Use short steering inputs on the stairs. Line up early and pedal into the first jump at 112 m. You cannot steer in midair.

- **BAM!** means a grip clipped a wall. You lose speed and the bike kicks away from that side.
- **CRASH!** lets you restart at the last gate with a three-second penalty. Before the first gate, you return to the start.
- The 24 timing gates compare your splits with your best run. A negative split means you are ahead. Cornering assist is on by default, and each assist setting has its own personal best.
- For a close pass, ride within 14 cm of a wall at over 46.8 km/h without touching it. Each 20 m section can count once per run.

### San Francisco

Use the orange ramps for automatic jumps, or press **Space** to jump over a barrier. Check your split times at 600 m and 1,200 m. Press **C** to switch between the chase camera and first-person view.

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Steer | ← / → or A / D | Tap the arrows, or drag on the left side in Porto |
| Pedal | ↑ or W | Hold 加速 |
| Brake | ↓ or S, also Space in Porto | Hold 減速 |
| Jump | Space in San Francisco, automatic in Porto | Tap ジャンプ in San Francisco |
| Camera motion in Porto or view in San Francisco | C | Camera button |
| Show or hide the Porto timing display | H | Settings → タイムと速度を表示 |
| Pause | Esc or P | Pause button |
| Restart | R | Pause → リトライ |

The gear button opens settings. Choose **グラフィック → 軽量** for lower graphics quality, or turn off **カメラの揺れ** to reduce camera motion. Settings and personal bests stay in the browser. The offline file and each hosted address keep separate records.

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

The [Workers configuration](./wrangler.jsonc) points to `./dist`. For details, see [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/) and [static assets](https://developers.cloudflare.com/workers/static-assets/get-started/).

## Local development

Use Node.js 24 and npm. Run these commands from the project root.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. Keep the terminal running while you play. The development URL only works on your machine while the server is running. Share the Cloudflare URL with other players.

| Command | Purpose |
| --- | --- |
| `npm test` | Test steering, jumps, collisions, recovery, timing, and race results. |
| `npm run build` | Generate the static site in `dist/`. |
| `npm run preview` | Serve the latest production build locally. |
| `npm run standalone` | Rebuild `Urban-Descent.html` after changing the game. |

## How it works

- [Porto](./src/descent.js) and [San Francisco](./src/race.js) simulate the bike at 120 steps per second. The physics are tuned for gameplay.
- [Three.js rendering](./src/render.js) draws the city, riders, and bike. [The cockpit](./src/cockpit.js) and [Porto camera](./src/porto-view.js) respond to steering, speed, and landings.
- [Web Audio](./src/audio.js) generates wind, freewheel, braking, and impact sounds. [The game loop](./src/main.js) handles input, timing, and saved records.

[Artwork and generation prompts](./ART.md) · [Third-party licenses](./public/licenses.txt) · [Test notes and limitations in Japanese](./docs/verification.md)
