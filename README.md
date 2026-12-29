# A Little Christmas in London 🎄

An interactive 3D Christmas world you walk through in the browser. It opens over a miniature London under snow. You walk to a red townhouse, go through its door into a living room you can decorate, and from there reach a winter village, a Christmas market, a photo studio, a memory gallery and a closing scene.

Everything is drawn in code with Three.js and React Three Fiber: the buildings, the people, the snow, the lights and the sounds that are not recorded. The site ships no video, no photographs and no stock 3D models.

It is built to be personal. The names, the messages, the photographs, the presents and the music all come from one file, `src/config/christmas-config.ts`, and the photographs and music live in folders you fill yourself.

---

## Contents

- [What the visitor does](#what-the-visitor-does)
- [Run it on your computer](#run-it-on-your-computer)
- [Make it yours](#make-it-yours)
- [How to add gifts](#how-to-add-gifts)
- [Project structure](#project-structure)
- [Checks](#checks)
- [Privacy](#privacy)
- [Put it online](#put-it-online)
- [Known limits](#known-limits)
- [Credits and licence](#credits-and-licence)

---

## What the visitor does

The journey runs in this order. Each step is reachable from the one before it, and every world has a way back.

| Stage | What happens |
|---|---|
| **Opening** | Little London from above, with the invitation "Christmas is waiting for you". Press **Walk to the Christmas home**, or **Skip to the front door**. |
| **Choosing a character** | Before the first walk, the visitor chooses **her** or **him**. The choice is saved on the device, and can be changed from the journal ("Change character"). |
| **The walk** | The character walks along Regent Street, steps onto the pavement, climbs the townhouse steps and opens the door. Keys, a thumb stick on phones, or a tap to walk. Cars and passers-by are avoided. |
| **The living room** | Decorate the tree (drag ornaments, photo baubles, satin ribbon, fairy lights in colours and flickers). Fill the four stockings, stoke the fire, light the candles, ring the bell, and open the presents. |
| **The presents** | Five presents, each with its own surprise: jokes, a heart made of photographs, a Christmas card, a film, or a trip to the winter village. |
| **Winter Village** | A village that builds itself block by block the first time, with shops, houses, people, a train, Santa's ride and a carousel. Twelve places to find. |
| **Christmas market** | Inside the village. Eight stalls with 64 products, a carousel and a skating rink. The coins are pretend. Nothing connects to a payment system. |
| **Little London** | Five levers each light a district of the miniature city. Also a bus, the London Eye, Big Ben, a telephone box, the photo studio and the memory gallery. |
| **The photo studio** | Hats, ears and a painted postcard over the visitor's own photograph, taken with the camera only if they press **Use camera**. |
| **The memory gallery** | Your photographs hung on fairy-light strings, with captions. Visitors can hang their own. |
| **The ending** | Once every present is open, **One last thing…** appears in the living room. A short scene shows the tree, the photographs and the presents, then the letter. |

A **progress journal** (the book icon) lists what has been done. Progress is saved in the browser, and **Start again** clears it.

---

## Run it on your computer

You need **Node.js 20 or newer**.

```bash
npm install
npm run dev
```

Open http://localhost:3000. Press **Walk to the Christmas home**.

| Command | What it does |
|---|---|
| `npm run dev` | Development server on port 3000. |
| `npm run typecheck` | TypeScript check. Must pass before you change anything else. |
| `npm run build` | Production build. |
| `npm run start` | Serves the production build. Run `npm run build` first. |
| `STATIC_EXPORT=1 npm run build` | Static copy in `out/`, for hosts that serve plain files. |

Address shortcuts for testing:

| Address | Opens |
|---|---|
| `/` | The opening, and the whole journey. |
| `/?world=home` | The living room. |
| `/?world=village` | The Winter Village. |
| `/?world=market` | The Christmas market (inside the village). |
| `/?world=london` | Little London. |
| `/?world=studio` | The photo studio. |
| `/?world=gallery` | The memory gallery. |
| `/?world=finale` | The ending. Only works once every present has been opened. |
| `/?quality=low` or `/?quality=high` | Forces a graphics quality level. Otherwise it is chosen for the device. |
| `/?debug` | Puts the scene objects on `window` for testing in the browser console. |

---

## Make it yours

Everything personal is in **`src/config/christmas-config.ts`**. Replace the placeholders, keep the structure, and the page updates.

| Setting | What it changes |
|---|---|
| `recipientName`, `senderName` | Who the gifts are for and from. Leave `FRIEND_NAME` and `YOUR_NAME` in place and the page hides the name line until you change them. |
| `intro` | The opening lines and the button labels. |
| `audio.music` | The song that plays in every world. Put your own licensed file in `public/audio/` and set its path, for example `"/audio/my-song.mp3"`. `null` uses a built-in music box. |
| `gifts` | The five presents. See [How to add gifts](#how-to-add-gifts). |
| `card` | The Christmas card inside the gold present: `title`, `coverLine`, `message` (a new line stays a new line, a blank line starts a new paragraph), `signature`, and an optional `photo` for the scrapbook page. |
| `finalMessage`, `signatureLine` | The letter at the ending, and its last line. |
| `finale` | The labels on the ending's buttons and captions. |
| `stockings` | The four stockings: name, colour, and the surprise that falls out when one is shaken. |
| `home` | Labels in the living room, and the names on the wrapped presents before they are opened. |
| `village`, `market`, `london`, `studio`, `gallery` | Names, lines, shop names, the houses, what passers-by say, the studio's postcards. |
| `avatar` | The question on the character card and the two descriptions. |
| `memories`, `PHOTO_COUNT`, `captions` | Your photographs for the blue present and the gallery. See below. |
| `photoCaptions` | Ready-made captions for photo baubles, by file name. Visitors can change them. |

### Your photographs

1. Put the original photographs in one folder on your computer.
2. Make web-sized copies. The script turns each picture upright, makes it smaller, and removes hidden data such as location and camera details. The originals are only read.

   ```bash
   node films/photos.mjs "/path/to/your/photos"
   ```

3. The script prints how many pictures it made, and writes them to `public/images/memories/` as `01.webp`, `02.webp`, and so on.
4. In `christmas-config.ts`, set `PHOTO_COUNT` to that number. To add a caption, put it in `captions` by number: `7: "That rainy day in Camden"` is for `07.webp`.
5. If a picture is lying on its side, or the face is off-centre, the script has two small tables at the top (`TURN` and `FACES`). Add the file name there.

`public/images/memories/` is in `.gitignore`, so your photographs are not committed by accident. See [Put it online](#put-it-online) before you publish them.

### Your film, for an animation present

1. Save a web copy as `public/film/your-film.mp4`, and a still picture as `public/film/your-film.jpg`. The still is shown before the film starts.
2. On an `animation` present, set `film: "film/your-film.mp4"` (no leading slash). The first line of `message` is the title, the second is shown when the film ends.

`public/film/` is in `.gitignore`.

---

## How to add gifts

### The five presents

The living room has five places for presents, and the presents take them in the order of the `gifts` list. The first entry is the first place. Each entry has these fields:

| Field | Meaning |
|---|---|
| `id` | One of `"red"`, `"blue"`, `"gold"`, `"silver"`, `"village"`. Each id must be used once. |
| `title` | The name shown when it is opened, and on the label in the room. |
| `type` | What opens: `funny`, `photos`, `card`, `animation` or `village`. See below. |
| `wrapColor`, `ribbonColor` | The colour of the paper and the ribbon. Use a hex colour such as `"#1f7f86"` or a colour from `palette`. |
| `message` | The words for that type. Its meaning changes with the type (below). |
| `film` | Only for `animation`: the path to the film. |

The current order is red, blue, gold, silver, village. Wrapped presents show their paper names from `home.papers` (for example "red" or "teal") until they are opened.

### What each type does

**`funny`**: the visitor opens a stack of notes, one at a time. Each line of `message` is one note.

```ts
{ id: "red", title: "A Little Surprise", type: "funny", wrapColor: palette.red, ribbonColor: palette.gold,
  message: `What do you call a snowman with a six-pack? An abdominal snowman.
What do you call a reindeer with no eyes? No idea.` },
```

**`photos`**: a heart made of the photographs in `memories` and the ones the visitor adds. The first line of `message` sits under the heart. The second line appears once every photograph has been seen. With no photographs, the heart is empty and invites the visitor to add some.

```ts
{ id: "blue", title: "Beautiful Memories", type: "photos", wrapColor: "#24407A", ribbonColor: palette.snow,
  message: "A few moments worth keeping.\nEvery one of these is my favourite." },
```

**`card`**: the Christmas card. Leave `message` empty and write the card in the `card` setting instead.

```ts
{ id: "gold", title: "A Special Letter", type: "card", wrapColor: "#C9973F", ribbonColor: palette.red, message: "" },
```

**`animation`**: a film in a velvet frame, which needs `film` (see [Your film](#your-film-for-an-animation-present)). The first line of `message` is the title and the second is the line shown when it ends.

```ts
{ id: "silver", title: "Something Magical", type: "animation", wrapColor: "#B9C0C9", ribbonColor: "#24407A",
  message: "Our little film\nThank you for watching.", film: "film/your-film.mp4" },
```

**`village`**: opens the Winter Village. `message` is the line shown before the trip.

```ts
{ id: "village", title: "Let’s go to the Christmas Winter Village", type: "village", wrapColor: "#1f7f86", ribbonColor: palette.snow,
  message: "Coats on! There is a little village in the snow that builds itself, block by block, just for you." },
```

### Change a present

- To change what is inside, edit its `message`, `film` or `card`.
- To change its look, edit `wrapColor`, `ribbonColor` or `title`.
- To change which present is which, reorder the entries. The room places them in order, so move an entry and its place in the room moves with it.
- Keep every present openable. The ending waits until all five are opened, so a present that cannot be opened blocks the ending.

### Add a sixth present

The room is built for five presents. The code has five places in several files, and a check tells you when they disagree. To add a sixth present:

1. **`src/config/christmas-config.ts`**
   - Add the new id to the `GiftConfig` type: `id: "red" | "blue" | "gold" | "silver" | "village" | "sparkle";`
   - Add its name for the wrapped state to `home.papers`: `sparkle: "green"`.
   - Add the entry to the `gifts` list.
2. **`src/worlds/ChristmasHome/plan.ts`**: add one position to `GIFTS`, `{ pos: [x, 0, z], size: [width, height, depth], rot: 0 }`. Choose clear floor, and check it against `SOLIDS` so it does not sit inside furniture.
3. **`src/film/room-view.ts`**: add one entry to its `GIFTS`, `{ x, y, w, turn }`. This is where the present stands in the filmed room, used by the ending.
4. **`src/film/three/tree3d.ts`**: add one `[x, z]` pair to both `AROUND` and `BESIDE`, the spots around the tree.
5. Check it: `node films/home-check.mjs` and `npm run typecheck`. Then open `/?world=home` and open the new present.

For a **new type** as well, add it to `GiftType` in the config and handle it in two places: `src/features/gifts/GiftReveal.tsx` (what opens) and `src/features/gifts/Surprise.tsx` (what the wrapped present shows).

---

## Project structure

```
src/
  app/                 Next.js entry point, page, global styles
  config/              christmas-config.ts: every name, message and setting
  components/          Shared pieces: the scene manager, transitions, journal, paper dialogs
  features/            Things the visitor uses: gifts, tree ornaments, stockings, photos, gallery, selfie studio, journal, avatar
  scenes/              One file per world, which puts its parts together
  store/               Zustand stores (saved progress and the state of each world)
  worlds/
    ChristmasHome/     The living room
    WinterVillage/     The village, its people, trains, cars and buildings
    ChristmasMarket/   The market and fairground (inside the village)
    MiniatureLondon/   Little London and the walk, including the characters
    Interiors/         The photo studio and memory gallery rooms
    Finale/            The ending
  film/                The archived filmed room (kept for reference, not reachable)
  lib/                 Audio, quality tiers, device checks, materials
films/                 Self-checks (*-check.mjs) and the photograph script
public/                Fonts, the face model, ornament pictures; your photographs, films and music go here too
docs/                  SPEC.md (the brief), ARCHITECTURE.md (how the code is organised) and
                       DIRECTION.md (movement, light, camera and sound for each sequence)
```

---

## Checks

Run these before publishing a change:

```bash
npm run typecheck
npm run build
node films/home-check.mjs      # the presents, their places, and the room
node films/heart-check.mjs     # the photographs in the hearts
node films/finale-check.mjs    # the ending can be reached
node films/journey-check.mjs   # the journey from the opening to the room
node films/london-check.mjs    # Little London, the walk and the house
node films/market-check.mjs    # the market and its goods
node films/village-check.mjs   # the village's building blocks
node films/avatar-check.mjs    # the characters' feet and stairs
node films/rooms-check.mjs     # the photo studio and the gallery
```

Each prints `ok` when it passes. They are small checks written as the code grew; they are not a full test suite.

---

## Privacy

- **Visitor photographs** stay in the visitor's browser (IndexedDB). They are never uploaded.
- **The camera** is used only after the visitor presses **Use camera**. It stops when they leave the studio, when the tab is hidden, or when they press **Turn camera off**. Nothing is saved until they press the save button.
- **Network**: the page's Content Security Policy only allows connections to the same site (`connect-src 'self'`), so the page cannot send data to another server.
- **This repository** ships no photographs, films or music. The `.gitignore` keeps the folders for them out of git.

---

## Put it online

1. Push this folder to a GitHub repository. A private repository is fine for storing it.
2. On [vercel.com](https://vercel.com), choose **Add New → Project**, import the repository and keep the defaults. Next.js is detected automatically.
3. Each later push redeploys.

Be aware: anything in `public/` is served to anyone who has the link. Only put a photograph, film or song there if you are happy for people with the link to see it. Visitors' own photographs are never uploaded, but yours would be.

---

## Known limits

- Tap to walk goes in a straight line; there is no path-finding. In the village and market, people and cars can be picked up with a pointer only.
- The ending still plays in its own older room (striped wallpaper and armchairs), not in the living room.
- The hidden star in the living room needs a pointer or a finger.
- Frame rate on a real phone has not been measured, and the sounds have not been listened to on every device.
- Not built yet: making hot chocolate, baking, letter-writing and the snowman.
- All geometry is procedural. There are no 3D model files.
- No pinch or scroll zoom on the tree page.

---

## Credits and licence

Built with Next.js, React, Three.js, React Three Fiber, Drei, postprocessing, Zustand, Motion, Howler and `@fontsource` (Cormorant Garamond, Inter and Great Vibes). The face-tracking model in `public/vision/` is Google MediaPipe's; check its licence before you reuse it.

The code is released under the MIT licence; see [LICENSE](LICENSE). The licence covers the code only: the face model in `public/vision/` keeps Google's licence, and any photographs, films or music you add are yours to license.
