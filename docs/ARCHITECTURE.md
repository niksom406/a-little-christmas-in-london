# Architecture — A Little Christmas in London

Working notes for an interactive 3D Christmas website. **The full creative brief is `docs/SPEC.md` — read it before starting any phase.** It is the source of truth; this file explains how the code is organised and what is done.

## Commands

```bash
npm install
npm run dev          # http://localhost:3000
npm run typecheck    # tsc --noEmit — must pass before you finish a task
npm run build        # production build — must pass before you finish a task
STATIC_EXPORT=1 npm run build   # static export into out/ (optional)
```

Debug URL flags: `/?debug` exposes `window.__xmas` (experience store), `window.__decorate` (tree), `window.__stockings` and `window.__stage` (camera/light shot) for testing; `/?quality=high|low` forces a rendering tier.

## Stack (as built)

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind v4 · three **0.187.0** (pinned: `postprocessing` does not support 0.188 yet) · @react-three/fiber 9 · drei 10 · @react-three/postprocessing (bloom + vignette) · zustand (persisted to localStorage) · motion · howler · idb · @use-gesture/react · self-hosted fonts via @fontsource (Cormorant Garamond serif, Inter sans) · @mediapipe/tasks-vision (selfie studio only, loaded on demand).

Still to add when their phase starts: `@react-three/rapier`, `canvas-confetti`. (Photo upload uses the native file picker, so `react-dropzone` is not needed.) Don't add GSAP unless clearly needed.

## Architecture

- `src/app/page.tsx` → always loads `SceneManager` (client only), which opens over **Little London**; `/?world=<name>` goes straight to one of `WORLDS` (`experience-store.ts`: home, village, market, london, studio, gallery, finale). The veil (`TransitionManager`) lives here, above it. There is no film, picture or `?world=3d` route any more.
- `src/components/SceneManager.tsx` owns **one** `<Canvas>` and switches worlds by `useExperience().scene`. To add a world: create `src/scenes/XScene.tsx`, add the `SceneId` in the store, render it in `SceneManager` (use `next/dynamic` / `React.lazy` for heavy worlds so they code-split), and add any HTML overlay beside the canvas.
- `src/components/TransitionManager.tsx` → `transitionTo(sceneId)` fades through plain night blue with one small snowflake (the user had the old golden glow taken out: don't bring it back) and `LiftVeil` (in `SceneManager`) lifts it once the new world is drawing smoothly, or after 4 s of drawing on a slow device. Always navigate through it. The veil can never stay for good: after 2.5 s it says so, after 25 s in view, or at once when `broken` is set (a world failed to load or build: `Mend`; the graphics context was lost), it offers "Try again". Without WebGL it lifts over the plain letter.
- `src/store/experience-store.ts` — single persisted zustand store: scene, audio settings, progress (`completed`, `stars`, `openedGifts`), tree state. Opening every present completes `presents`, which is what lets the visitor into the ending. Transient per-activity state lives in small feature stores (e.g. `features/ornaments/ornament-store.ts`).
- `src/store/stage-store.ts` — **directed close-ups**. `setShot({ at, from, dim, key })` pushes the camera in, dims the room and puts one spotlight on the hero; `setShot(null)` returns to the room. `magic` is the single roaming warm light (moving one is free, mounting a new light recompiles every shader).
- `src/lib/motion.ts` — timing helpers for authored animation: `beat` (eased 0→1 between two times), `windUp`, `settle` (decaying swing). `docs/DIRECTION.md` is the movement / light / camera / sound sheet for every sequence; update it first when retiming one.
- `src/features/photos/` — visitor photos in IndexedDB (`usePhotos`), shrunk to 1200 px, never uploaded; used by photo ornaments and the blue gift.
- `src/config/christmas-config.ts` — **all personal content** (names, messages, gifts, audio paths, palette). Never hard-code personal text in components.
- `src/lib/audio.ts` — audio engine. Effects are synthesised with Web Audio, or Howler plays a file if its path is set in config. Music is `christmasConfig.audio.music` (`public/audio/christmas-songs.mp3`, 27 minutes, loops): one `<audio>` element, **streamed** into `musicGain`, never decoded whole (that would take 500 MB). It keeps its place through every world, pauses while the tab is hidden and while the silver present's film plays, and falls back to the music box when the path is `null`. Nothing plays before `audio.unlock()` from a press; `useFirstTouchSound` in `Navigation` does that in every world. The note button there mutes the songs only; effects and volume are behind the speaker button.
- `src/lib/device.ts` — `detectQuality()` ("high" | "low"), WebGL detection, reduced-motion. Every scene takes `quality` and must scale particles, shadows, reflections by it.
- `src/lib/materials.ts` — seeded `rng`, `glow(hex, k)` (HDR colours > 1 that bloom), procedural wood texture, gradient sky.
- `src/worlds/LondonChristmas/StreetProps.tsx` — reusable procedural London: terraced buildings, instanced lit windows, string lights, lamp posts, street trees, double-decker bus, clock tower. Reuse these for the World 3 miniature London and the snow-globe interior.

### Conventions
- Assets are procedural for now (no GLB files yet). When real GLB/GLTF models are added, put them in `public/models`, load with drei `useGLTF` (+ Draco/KTX2 where useful), and keep the procedural version as a fallback.
- Bloom is threshold-based (`luminanceThreshold={1}`): anything meant to glow uses `toneMapped={false}` and a colour from `glow()`.
- Repeated objects (snow, bulbs, windows) are instanced or a single `points` draw call.
- Interactive objects: `onPointerOver` sets `setPrompt("…")` + pointer cursor; `onPointerOut` clears both; `onClick` calls `e.stopPropagation()` and gives sound + visual feedback.
- No fake buttons: never render a control whose action isn't implemented.
- Palette: midnight `#101A32`, pine `#123C32`, red `#A92332`, gold `#E8BD75`, champagne `#F4D9A0`, snow `#F7F5F0`, cream `#F0E6D4`, amber `#FF9B45`.

## Status

### ✅ Phase 1 — done (working vertical slice)
- Cinematic London opening: snowy street, lit terraces and shop fronts, string lights, lamp posts, trees, two red buses (keeping left), clock tower with moving hands, wet reflective road (high tier), stars, moon, fog, layered GPU snowfall, slow dolly + mouse parallax.
- “Somewhere in London… / Christmas is waiting for you.” + glowing lantern-style Enter button; bell + whoosh, music starts only after the click; cinematic curved camera move to the townhouse door; golden transition; skip-intro; sound panel (music, sfx, volume).
- Living room: pine-panelled room, sconces, draped fairy lights, window onto snowy London (clickable → star), marble fireplace with shader flames and flickering light (click to stoke ×3), mantel garland, candles, wreath, stockings (decorative), sofa, floor lamp, coffee table with steaming hot chocolate (decorative), rug, hidden collectible star.
- **Interactive tree**: click to enter decorate mode → tray with 8 ornament types → tap glowing slots to hang (swing + hover glow), tap an ornament to remove, star, fairy lights (wave switch-on + twinkle), clear; shake + falling snow on click; completion (10 ornaments + star + lights) → room dims, gold sparkle fountain, bells, `complete("tree")`.
- Presents: 5 configurable gifts (red, blue, gold, silver, teal); shake → lid lifts → gold burst → reveal card; opening all 5 → `complete("presents")`. The spec's locked mystery gift and the hidden-bells gift were taken out at the user's wish: don't bring them back. A present's place comes from its order in the config (`GIFTS` in `ChristmasHome/plan.ts` and `film/room-view.ts`, `AROUND`/`BESIDE` in `tree3d.ts`).
- Progress journal (storybook style), localStorage persistence, WebGL fallback, quality tiers, portrait camera framing + swipe-to-look on phones.

### ✅ Phase 2 — done
- **Tree**: drag-and-drop from the tray onto the branches (or tap a glowing spot), drag to move, drag off to remove, tap to turn, satin ribbon in several colours, photo ornaments (bauble / polaroid / gold frame, captions, delete). Old slot-based saves migrate (`persist` version 1).
- **Presents**: directed opening (shiver → ribbon slides off → lid flies → burst → surprise rises → card). Red = five jokes on notes that drop one by one over the live room (`Jokes.tsx`; one line of the gift's `message` each), blue = a heart made of the photographs (`HeartOfPhotos.tsx`, layout in `heart.ts`; at most 36 in one heart, the rest on further hearts; test: `node films/heart-check.mjs`), gold = the Christmas card (below), silver = the couple's own film (`Cinema.tsx`, your own film in `public/film/`; the site's music is silent while it plays).
- **Stockings**: four hooks; name, wool colour, pattern, treats; shake a finished one to tumble the treats and reveal its config surprise. All four → fire roars, `complete("stockings")`.
- **Fireplace**: stoke ×3 with embers, five lightable candles (star), ringable bell, log basket (star), quiet crackle.
- **Room**: softer furniture, velvet curtains, bookcase, woven rug, painting, fuller tree, MSAA, resolution that steps down by itself on slow machines (`PerformanceMonitor`).
- A pointer drag of more than 8 px never counts as a click on the canvas (`SceneManager`).
- `films/last-lantern/` holds the source of the first film, which is no longer shown. Your own film, if you add one, goes in `public/film/`, which is kept out of git.

### ✅ Storyboard pass (after Phase 2)
Matched frames 1–8 of the user's storyboard:
- **Street**: Big Ben and the London Eye now visible at the end of the street (lighter fog, landmark lights ignore fog), a big lit tree at the vanishing point, red phone boxes, parked black cabs, warm wet-road streaks (`WetGlow`), buses hidden behind the tree.
- **Invitation**: white serif line, large glowing gold italic "Christmas…" (`.xmas-gold`), snowflake divider, red pill button with gold rim, lush SVG garland with baubles/bows/twinkling bulbs, snowy branch in the corner on wide screens.
- **House**: sprig garlands over the portico, down the columns and along the railings (reuses `Sprigs`/`Bulbs`/`Wreath` from the fireplace), panelled glossy red door with a real wreath, swings open onto a warm hallway with a lit tree.
- **Room**: warm amber plaster and wood instead of pine green, oak beams with garlands, chandelier, more fairy lights, tartan cushions and throw, snow globe and hot chocolate on the table, a decorative gift pile, tree softly lit before "Fairy lights".
- **Labels**: gold-rimmed glowing pills with icons over the tree, stockings, fire, gifts, hot chocolate (toggle in the top bar).
- **Decorating**: right-hand "Decorations" panel with a 2-column grid on screens ≥ 768 px (bottom bar on phones), new **bow** and **pinecone** ornaments, drawn tray icons; every ornament placed sends a gold sparkle spiral up the tree.

### 🗄 Filmed walk-through (archive, not part of the live site)
**Nothing the visitor can reach uses this.** `FilmExperience`, `WalkRoom`, `FilmRoom`, `LiveTree`, `IntroScene`, `public/scenes/*` (clips, `room*.webp`, `fire.mp4`) are kept for reference only; `node films/journey-check.mjs` fails if the live site reaches them again. Still alive and shared with the 3D room: the tree model (`src/film/three/`), the `FilmTree` panel, `tree-lights.ts`, `Ornament.tsx` and `film-store.ts`. What follows describes how it worked.
The look came from the user's Veo clips instead of procedural 3D.
- `public/scenes/` is made by `films/recut.sh` (re-run it after replacing a clip): clips keep their original colours; the walk clips are sped up at one steady speed with every frame kept (street and side street 1.5× at 36 fps, to the door 1.3×); `4_door_opens`; still `1_street.jpg`.
- The room is **one sharp picture** and never moves by itself: `films/scenes-source/hub_4x.png` (first frame of the tree clip through Real-ESRGAN x4, 5120 px) → `node films/room.mjs` → `room.webp` (candles unlit, a fourth hook, painted tree dimmed), `room_small.webp` (phones), `room_soft.webp` (tree page backdrop), `candle_*.webp`, `src/film/room-spots.json`. `fire.mp4` is the clip's fire as an upscaled loop. Don't bring back video for the room: it was rejected as blurry and shaky.
- `src/film/WalkRoom.tsx`: hub, window, fire, tree are camera moves on that one picture. Everything sits inside a single transformed "world" div, so nothing can slide against anything else; `will-change` is on only while walking (a kept layer goes soft when enlarged). Buttons, scroll, arrows/WASD, clicks and swipes walk; the mouse looks around.
- `src/film/room-view.ts`: the camera the picture was "taken" with (`floorAt`, `widthAt`), and where the presents stand.
- `src/film/three/tree3d.ts` + `models.ts`: the 3D tree (instanced boughs, each lit by its own bulb), ornaments, presents, stockings. `LiveTree.tsx` shows it both in the room (room camera, transparent canvas over the picture) and on its own page, so decorations always match. `quality` scales boughs and resolution.
- `src/film/tree-lights.ts`: light colours (7), flickers (6) and speed; `bulbLevel()` is the only place flicker is defined.
- `src/film/Candles.tsx`: six candles, click on, click off, saved.
- `src/film/FilmExperience.tsx`: scenes `intro → walk → room → tree`; Enter plays the first walk clip, then each clip holds on its last frame until the visitor presses the next step button (`christmasConfig.walkSteps`, ending with "Open the door"); each clip fades in over the frozen last frame of the one before; skip buttons; the invitation reuses `components/Invitation.tsx`.
- `src/film/Stage.tsx`: a 16:9 box that covers the window and keeps a focus point in view on phones; overlays use % so they stay pinned to the picture.
- `src/film/FilmRoom.tsx`: labels, buttons for the 3D presents, stockings (baked pictures `stocking-<colour>-<pattern>.webp` hung by their loop from the painted hooks, name on the cuff), stoking the fire.
- `src/film/FilmTree.tsx`: the tree's own page. Drag the tree to turn it, tap a branch or drag from the panel to hang, drag an ornament to move it, off the tree to remove, "Hang it" and arrow keys for keyboards; Decorations and Lights tabs; 10 ornaments → fountain + `complete("tree")`. Ornaments are stored as angle + height (`christmas-in-london:film`, version 3, older saves migrate; `node films/check.mjs` tests it). `sideForRoom()` picks the side the room sees.
- `public/ornaments/*.webp` (tray icons, stockings, `tree.webp` poster shown until the live tree draws or without WebGL) are baked from the same models: `node films/ornaments/bake.mjs`, open localhost:3900. Bake again after changing models, the tree, present places or colours.

### ✅ Phase 3.0 + 3.1 — Winter Village world and its building kit
A toy village, "Mistletoe Halt", inside the snow globe. It builds itself block by block the first time. Everything is geometry made in code: no models, images or video.
- Way in: the snow globe on the coffee table, or the teal present (`type: "village"`), or `/?world=village`. All go through `transitionTo("winterVillage")`; the home button does `transitionTo("livingRoom")`.
- It is a normal scene in the shared canvas: `src/scenes/WinterVillageScene.tsx` creates the engine in R3F's renderer and scene, and draws it with `useFrame(…, 1)`. `Village.dispose()` hands the renderer back unchanged. `SceneManager` leaves out the shared effects there, because the village has its own.
- `src/store/village-store.ts`: world state (`opening`, `build` 0..1, `mode` look/walk/ride/train, `night`, `close`, `lot`, `hover`), plus saved `built` and `found`. Standing at a shop or landmark finds it; all 12 (`PLACES`) → `complete("village")`.
- `src/worlds/WinterVillage/`: `plan.ts` (the only layout: roads, crossings, rail, Santa's flight, platform, lots, hills, places) · `timeline.ts` (the only clock: when each building and each kind of thing arrives) · `kit.ts` (geometry collector, colours, snow shapes; `Kit.light` = the phone version, about half the triangles) · `buildings.ts` (every kind as pieces, each with a `stage`) · `props.ts` · `terrain.ts` (ground, kerbs, crossings, rails, mountains; `set(clock)`) · `scenery.ts` (big tree and `growTree(clock)`, places the props, returns `solids` for collisions; carousel, cable car) · `look.ts` (block shader, bulbs, light pools, sky, snowfall, puffs, gusts) · `moving.ts` (shadows, bodies you can pick up, dust, seeded `chance()`) · `people.ts` · `cars.ts` · `train.ts` · `santa.ts` · `life.ts` (ticks them all) · `Village.ts` (engine: opening, camera, input, modes) · `VillageOverlay.tsx` (HTML controls and cards). Names, card lines and what each building's button says are in `christmasConfig.village`.
- Blocks only ever move straight down, and no two faces may share a plane, at rest or falling. After changing a building or the plan, run `node films/village-check.mjs [kind] [--light]` (both with and without `--light`).
- `?debug` exposes `window.__villageState` and `window.__village`: `finish()`, `step(dt)`, `debug.at(seconds)`, `debug.see(pose)`, `debug.info()`, `debug.cost()`.

### ✅ Phase 3.2, 3.3 and 3.4 — the village builds itself, can be explored, and is alive
- **Building itself** (3.2): 42.5 s, authored in `timeline.ts` (see `docs/DIRECTION.md`). Special masks in `kit.ts`: `SNOW` (settles after the paint) and `DRESS` (garlands). Finished houses are swapped for one shape per kind as early as possible. Same show every replay; Skip and R work at any time; reduced motion gets 8.5 s of fades with a still camera.
- **Exploring** (3.3): overview, walk (keys, thumb stick on touch, or tap/click where to go), Santa ride (one guided round, not before he has arrived), train ride. Pointing at a building makes it glow (`U.uHover`) and sets the shared `setPrompt`. Paper cards have a real action each (`act()` in the overlay). Escape or "Whole village" goes back from anywhere.
- **Alive** (3.4): reindeer with nodding heads, ears, tails, blinking eyes and two-part legs; train with turning wheels and rods, rideable from the station card (`complete("train")`); residents with different sizes, children, stallholders, shoppers, waving, snowball fights. People farther than 58 m (30 m on phones) are one simple shape moved every third frame. Stall steam, gusts, window flicker, `audio.ambience()` (procedural, only after unlock, follows the sound-effects switch).
- Cost of a whole frame, all passes: high about 400 draw calls and 1.8 M triangles, low about 200 and 0.9 M; while the houses are going up, up to about 1,000 calls on frames that redraw the shadows.
- A surface without a direction (zero normal) turns the whole picture black through the bloom: `terrain.ts` repairs the kerbs for this reason.

### ✅ Phase 4.1 and 4.2 — Christmas market and fairground
**The square now stands inside the winter village** (see the room migration below); what this section says about its own scene and its London backdrop is history.
"Lantern Square": a walkable market square, once in London, drawn in the shared canvas. Everything is geometry made in code.
- Way in: the window (filmed room and 3D room, label "Christmas Market"), the stall button in the village bar, or `/?world=market`. Its bar leads back to the living room or the village (`goTo` in `components/WorldControls.tsx`, which also holds the bar buttons and thumb stick shared with the village).
- `src/scenes/MarketScene.tsx`: sky, moon, houses, bus, Big Ben and the wheel round the square (`Merged` turns their many small meshes into two); creates the engine and steps it with a normal `useFrame`.
- `src/store/market-store.ts`: snapshot (`mode` arrive/walk/stall/carousel/train/seat, `skating`, `stall`, `product`, `near`, `hover`, `says`) plus saved `coins`, `bag`, `rides`. Start 60 coins; each finished ride or lap pays 10. **Pretend coins only: never connect real payments.** Something from all 8 stalls → `complete("market")`; carousel + train + lap → `complete("fairground")`.
- `src/worlds/ChristmasMarket/`: `goods.ts` (stalls, 64 products, prices, `purchase()`; no three.js) · `plan.ts` (the only layout: stalls, track, rink, walks, collisions `settle()`, `FAIR` spots) · `surface.ts` (surfaces, colours, small shapes) · `products.ts` (a model per product) · `material.ts` (still things have lamplight baked per vertex by `bake()`, moving things get a soft key light; `pack()` halves memory) · `stalls.ts` · `square.ts` · `fair.ts` (carousel, rink, train, big present, hats, lanterns) · `shop.ts` (all products in two `BatchedMesh` draws, near and far versions, picking, portraits for the bag) · `Market.ts` (engine: camera, input, walking, skating, rides, people) · `MarketOverlay.tsx`.
- People are the village's `People` with a `Cast` (`people.ts`): who is there and how high the ground is. Without a cast it is exactly the village.
- Anything not meant to glow is held below 1 in `material.ts`, so white icing does not bloom. Glowing parts use `lit(k)`.
- Every canvas place is also in the "Where to go" list, and every product in the stall's list, so nothing needs a pointer. What passers-by say is in `christmasConfig.market`.
- After changing the plan, goods or a model run `node films/market-check.mjs`. `?debug` exposes `window.__market` (`visit(id)`, `use(id)`, `browse(stall, product)`, `step(dt)`, `debug.see(eye, aim)`) and `window.__marketState`.
- Cost of a whole frame: high about 160 draw calls and 1.7 M triangles, low about 155 and 0.7 M.

### ✅ Phase 5.0 — Little London
A miniature London under glass, and where the site opens (see "The journey" below). Everything is geometry made in code.
- Way in: the opening at `/`, the living room's front door or window, or `/?world=london`. It has no link to the village.
- **Light Up London**: five levers (`DISTRICTS`: Regent Street, Carnaby Street, Covent Garden, Westminster, South Bank). Each lights its own district from the lever outwards. The fifth is followed once by the whole city (skippable), and only then `complete("lightUpLondon")`. `lit` is saved; "Put the lights out and start again" replays it and never takes the finished activity away.
- Also: the bus (one lap upstairs), the London Eye (one turn), Big Ben (tells the visitor's own time), the telephone box, and the doors of the photo studio and gallery.
- `src/worlds/MiniatureLondon/`: `plan.ts` (the only layout: river, streets, plots, levers, places) · `lighting.ts` (rules, no three.js) · `city.ts` (material, light zones, ground, water, globe) · `houses.ts` · `landmarks.ts` · `street.ts` · `traffic.ts` · `London.ts` (engine) · `LondonOverlay.tsx`. `src/store/london-store.ts`, `src/scenes/LondonScene.tsx`.
- **Every light belongs to a zone** (`ZONE`): `L.uZone[i]` is (x, z of the lever, radius, strength); radius −100 is dark, `LIT` is all on. A mesh drawn with `cityMaterial` must be `pack()`ed, or it burns out white. A zero normal turns the picture black through the bloom.
- After changing the plan run `node films/london-check.mjs`. `?debug` exposes `window.__london` (`visit(id)`, `use(id)`, `step(dt)`, `debug.see`, `debug.light(all)`) and `window.__londonState`.

### ✅ Phase 5.1 — Photo studio and memory gallery
Two real rooms behind doors in Little London (also `/?world=studio`, `/?world=gallery`). Leaving puts the visitor back at that door (`useLondon.from`).
- The user's own photographs are in `public/images/memories/`, made by `node films/photos.mjs "<folder>"` (upright, small, no hidden data); captions by number at the top of `christmas-config.ts`. They are private: ask before committing, pushing or publishing them.
- **Privacy rules, do not weaken**: `openCamera()` is called in one place, by the "Use camera" button. The camera stops on leaving, when the tab is hidden, on "Turn camera off", and if the answer comes too late. Nothing is uploaded; `layout.tsx` sets a Content-Security-Policy (`connect-src 'self'`) so the page cannot talk to any other server. A picture is saved or put in the gallery only when its button is pressed.
- **MediaPipe reports usage statistics to Google by itself** (`odml.pa.googleapis.com`); that policy is what blocks it. If a feature ever needs another server, allow that one address only.
- `src/features/selfie/`: `draw.ts` (three painted postcards, hat, ears, snow, fairy lights, holly frame, words; one `compose()` for the mirror and the finished 1080×1350 PNG) · `camera.ts` · `tracker.ts` (MediaPipe, on demand, files from our own server) · `studio-store.ts` · `StudioOverlay.tsx`. Taking a picture, with or without a camera → `complete("selfie")`.
- **Face tracking** uses Google's `face_landmarker.task` (3.8 MB, from storage.googleapis.com/mediapipe-models, float16/1), served from our own `public/vision/` and fetched only once the camera is on. If it is missing or fails, the hat is dragged into place or set with sliders.
- `src/features/gallery/` + `src/worlds/Interiors/Gallery.ts`: shows `christmasConfig.memories`, then the visitor's own photos from the existing `usePhotos`. 19 places (`SPOTS`: one over the fire, eight frames, ten prints on two strings); more photos are hung a roomful at a time. Captions, arrow keys, swipe, delete, empty frames that open the picker. First visit → `complete("gallery")`.
- `src/worlds/Interiors/`: `Interior.ts` (room engine: baked lamps, camera glides, `frame()` keeps a thing clear of the panels, input) · `joinery.ts` (walls, windows, floor, drapes, parcels) · `Studio.ts` · `Gallery.ts`.
- `node films/rooms-check.mjs` tests the hat's arithmetic, the camera's single way in, and that no frames touch. `?debug` exposes `__studio`, `__gallery` and their states.

### ✅ Phase 6.0 — One journey, and the ending
- **The way in**: once every present is open, the button "One last thing…" (`finale.begin`) stands in the living room for good (`HomeOverlay.tsx`). Nothing else has to be done first. List an activity in the journal only once something in the code calls `complete()` for it (`finale-check` enforces this).
- `src/features/journal/activities.ts`: every built activity and `suggestions()`. `ProgressJournal` is a two-page storybook.
- Doors between the worlds: see "The journey" below. The freestanding doors and the globe in the village are gone.
- **The ending** (`finale` scene; `/?world=finale` only works once every present was opened). `src/worlds/Finale/`: `timeline.ts` (beats, light, camera path; no three.js) · `home.ts` (the living room as a real 3D house in Little London, open at the front, built from `Interiors/` parts) · `Finale.ts` (director: drives the `London` engine with `film: true`) · `keepsakes.ts` (the visitor's tree, from the filmed or the 3D room) · `FinaleOverlay.tsx`. Words are in `christmasConfig.finale`, the letter is `finalMessage`, the last line `signatureLine`.
- Beats for things the visitor doesn't have (ornaments, photos, opened gifts) are left out. The room is a small 3D house of its own, open at the front.
- `TreeScene` can now stand in another scene (`host`); then it has no renderer of its own and `pose(t)` moves it. The house is lit through its own light zone (`ZONE.home`), whose circle grows from the hearth.
- After changes run `node films/finale-check.mjs`. `?debug` exposes `__finale` (`debug.at(beat, seconds)`, `debug.plan()`) and `__finaleState`.

### ✅ The journey (canonical, since the video opening was taken out)
`/` → **Little London from above** → "Walk to the Christmas home" → on foot along Regent Street → the red townhouse → "Open the door" → **3D living room** → front door → outside the same house, facing the street. From the room: window or door → Little London; snow globe → winter village, which has the market in it; both lead back to the room.
- Opening: `useLondon.from = "welcome"` → `London.welcome()`; the invitation is `MiniatureLondon/Welcome.tsx` (HTML over the live city). `WELCOME` / `WELCOME_TALL` are its two camera views. `walkHome()` glides down and leads the visitor along `WAY_HOME` (`plan.ts`); any key, stick or tap takes over. "Skip to the front door" at every point.
- House: `MiniatureLondon/townhouse.ts`, with a real hall behind the door. In `plan.ts`: `TOWNHOUSE`, `STEPS` (walkable), `HOUSE_BOX` and yards (collisions), the spot `home`, and `DOORSTEP`, where visitors come out.
- Door: `KNOCK` in `London.ts` is its timing. Until `KNOCK.enter` it can be cancelled (Escape, S/down, "Step back") and closes by itself; it can be reopened halfway. Reduced motion: the door is simply open and the camera stands still.
- The room's own front door (`FrontDoor` in `Things.tsx`) opens outwards, then `leaveByDoor()` sets `from: "home"`.
- `L.uBase` (`city.ts`) is how bright the unlit city is: brighter at the opening, darker once you may pull the levers.
- Other worlds use their own camera, so `CameraRig` sets the room camera's `aspect` itself (the screen may have been turned meanwhile).
- Checks: `node films/london-check.mjs` (way home, steps, doorstep) and `node films/journey-check.mjs` (no film, no pictured room). When testing in a browser, a tab that is not in view draws nothing, so the veil waits.

### ✅ The 3D Christmas home, and the market inside the village
- `src/worlds/ChristmasHome/`: `plan.ts` (the only layout: furniture, standpoints `VIEWS`/`TALL`, `SOLIDS`) · `surfaces.ts` · `architecture.ts` · `furniture.ts` · `greenery.ts` · `outside.ts` (the street behind the glass) · `House.tsx` · `Lighting.tsx` · `CameraRig.tsx` · `Things.tsx` · `HomeTree.tsx` · `Signs.tsx` + `HomeOverlay.tsx` · `actions.ts` (`useAction`: a button does exactly what a click on the thing does) · `home-store.ts`. `src/scenes/LivingRoomScene.tsx` only puts them together. All geometry and textures are made in code; the picture is never loaded.
- `/?world=home` opens it. "What to do" lists every activity, so nothing needs a pointer except the hidden star. Arrow keys look round, Escape steps back.
- Fire on the left and tree on the right, as the brief says; the old picture has the fire on the right.
- One set of progress: the room uses `film-store` (ornaments, lights, candles); `adoptOldTree()` moves an older 3D tree over once.
- **Market in the village**: `MARKET`, `toMarket`, `fromMarket`, `inMarket` in `WinterVillage/plan.ts` place it in the west valley, inside the railway. `Market` is a guest of the `Village` engine (`village.market`), which hands the visitor over at the arch in both directions without a cut; camera mode `market` means the market has the controls. `winterVillage` and `christmasMarket` are two places in one world and `useExperience.scene` follows the visitor. `MarketScene.tsx` is gone. 64 houses now.
- Thinning: from inside the market the far side of the village is left out (`spread()` in `look.ts`), and from far above the market's small things are (`Market.detail`).
- After changing the room's plan run `node films/home-check.mjs`. `?debug` exposes `__home`, and `__market` is `__village.market`.
- Whole frame, measured: village overview high about 340 calls and 2.6 M triangles, low 230 and 1.2 M; inside the market high up to about 330 calls and 2.9 M (before the last trim), low about 160 and 1.1 M; room on low about 360 calls and 1.0 M.

### ✅ Two characters who walk through Little London
The visitor is one of two people, "her" or "him", seen from behind in the streets. They were modelled by hand from private photographs: **those photographs must never be put in the project, shown or uploaded.**
- Choice: `src/features/avatar/avatar-store.ts` (`who`, saved on the device). Asked once, before the first walk, whatever leads to it: `London.known(then)` stops, asks, and goes on with `then` afterwards. "Change character" is in the journal. Words: `christmasConfig.avatar`.
- `src/worlds/MiniatureLondon/avatar/`: `builds.ts` (their measures) · `avatar-animation.ts` (`Gait`, no three.js: where feet, hips, arms and head are) · `avatar-rig.ts` (the bones; legs and right arm by IK; springs for coat, scarf, hair, bag) · `tailor.ts` (collects surfaces and bone weights) · `body.ts` (head, hands, trousers, boots) · `clothes.ts` (`him()`, `her()`: coats, scarves, hair) · `avatar-material.ts` (one shader for skin, hair and cloth; `LIGHT` is the lamplight on them) · `Avatar.ts` · `AvatarChooser.tsx` (HTML card with two open windows; `London.present()` stands the live characters behind them).
- **No walk is ever played back.** `Gait.step()` gets where the person really is. A planted foot stays where it is; stride and rhythm follow from the speed. Move the person any way you like, and the feet keep up. The ground for a sole is `footing()` in `plan.ts` (real stair treads), for everything else `ground()`.
- `London.advance()` is the only thing that moves them: turning speed, setting off, stopping, walls (`settle`), cars (`Traffic.keepOff`), stepping aside for people. Speeds are `PACE`: walk 1.65 m/s, led home 2.05, Shift or a far click 3.5. `People.me` is still the visitor for the crowd, but is never drawn.
- After changes run `node films/avatar-check.mjs` (`-v` for numbers): slipping, sinking, knees, hips, stairs, stopping. High about 105,000 triangles, phones about 20,000, one draw call.

### ✅ The Christmas card, in the gold present
- Words: `christmasConfig.card` (`title`, `coverLine`, `message`, `signature`, `photo`), read straight from the config and never saved. The gift itself is `type: "card"` (it replaced `"letter"`) with an empty `message`. `Letter` in `GiftReveal.tsx` now belongs to the ending only.
- `src/features/gifts/ChristmasCard.tsx` (structure, sounds) · `card-art.tsx` (every sticker, the bow, the seal, the bulbs, as inline SVG) · "the Christmas card" in `globals.css` (sizes and all movement). Real text on two CSS 3D panels, velvet → foil → paper. Sizes follow `--w` / `--h` on `.card-room`.
- **The opening is CSS set off by `data-open`**; its times are in `docs/DIRECTION.md`. Rules that belong to the opening sit under `[data-open="true"]`, so closing is only a short fold. Never animate opacity on `.card-book` or `.card-cover`: it flattens the 3D.
- From 720 px wide both inside pages show; below that one at a time (`data-side`), the message first, with a button for the other. Only "Close card" and Escape close it, never a tap beside it. `photo: null` shows a drawn cottage. Handwriting is Great Vibes (`@fontsource/great-vibes`), on the card only.
- `useDialog` (`PaperDialog.tsx`) holds the focus and Escape behaviour that the card and the paper dialogs share.
- The room stays live behind it: `useGiftReveal.show()` sets the `READING` shot (`ChristmasHome/plan.ts`: `wide`, `tall`), and `show(null)` returns to where the visitor stood. The little 3D card is `Surprise` type `card`.
- For every present: with reduced motion the opening skips to the open box (`skip` in `Gift.tsx`); a present beyond the front of the sofa is filmed from beside it, because the sofa hid the gold one.
- In `globals.css` write only the standard `backdrop-filter`: with the `-webkit-` line beside it the build dropped the standard one.

### Known gaps
- The ending still plays in its own older room (striped wallpaper, armchairs), not in the new living room.
- The hidden star needs a pointer or a finger.
- The ending: nobody has listened to its sounds or watched it at full speed on a real phone. It is the heaviest scene: high about 320 draw calls and 3.6 M triangles, low about 175 and 1.0 M.
- Little London, studio, gallery: a real camera and a real person's face have not been tried (tests used a stand-in camera showing a drawn face), nobody has listened to the sounds, and the frame rate on a real phone has not been measured. Tap-to-walk goes in a straight line. The gallery has no slideshow or rearranging yet (§8 of the spec).
- The characters walk only in Little London; the village and the market still have the older walker.
- Market: tap-to-walk goes in a straight line (no path-finding); saying hello to people needs a pointer. Its sounds have not been listened to and its frame rate on a real phone has not been measured.
- Winter village: people and cars can only be picked up with a pointer; buildings have a keyboard "Visit" list. Its frame rate on a real phone has not been measured, and nobody has listened to its sounds yet. Tap-to-walk goes in a straight line (no path-finding).
- Real frame rate on a mid-range phone has not been measured.
- `christmas-config.ts` still has placeholder names, a placeholder message in `card`.
- No GLB assets; all geometry is procedural.
- No pinch or scroll zoom on the tree page. The hot chocolate can be tried in the room, but making it is not built.

### ⏭ Next
Follow §20 of `docs/SPEC.md`. Left: rest of Phase 3 (baking, hot chocolate, letter-writing, snowman), then the performance pass on real phones and Vercel.

After each phase: `npm run typecheck && npm run build`, test desktop and a phone-sized viewport, update the Status section above, and commit.
