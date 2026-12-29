/**
 * ─────────────────────────────────────────────────────────────
 *  PERSONALISE EVERYTHING HERE
 *  Every name, message, caption, gift and asset path the experience
 *  uses comes from this file. Replace the placeholders with your own.
 * ─────────────────────────────────────────────────────────────
 */

export type GiftType = "funny" | "photos" | "card" | "animation" | "village";

export interface GiftConfig {
  id: "red" | "blue" | "gold" | "silver" | "village";
  title: string;
  type: GiftType;
  wrapColor: string;
  ribbonColor: string;
  /** "funny" gifts: one joke per line, shown one by one. "photos" gifts: the line under the heart, then the one for when every photo in it was opened. "card" gifts leave it empty: see `card` below. */
  message: string;
  /** "animation" gifts: the film to play (a file in /public, path without a leading slash; its poster is the .jpg of the same name). `message` is its title, then the line for when it has ended. */
  film?: string;
}

export type StockingSurprise = { title: string; text: string; image?: string };

export const palette = {
  midnight: "#101A32",
  pine: "#123C32",
  red: "#A92332",
  gold: "#E8BD75",
  champagne: "#F4D9A0",
  snow: "#F7F5F0",
  cream: "#F0E6D4",
  amber: "#FF9B45",
} as const;

/** Words under your photographs, by number (public/images/memories/07.webp is 7). Leave out the ones that need none. */
/** How many of your photographs are in public/images/memories (01.webp, 02.webp…). None are shipped: add your own. */
const PHOTO_COUNT = 0;

const captions: Record<number, string> = {
  // 7: "That rainy day in Camden",
};

export const christmasConfig = {
  recipientName: "FRIEND_NAME",
  senderName: "YOUR_NAME",

  intro: {
    line1: "Somewhere in London…",
    line2: "Christmas is waiting for you.",
    enterLabel: "Enter the Christmas World",
    /** Over Little London, when the site opens. */
    walkLabel: "Walk to the Christmas home",
    skipLabel: "Skip to the front door",
  },

  /** Buttons on the filmed walk: after each clip ends, the visitor takes the next step. */
  walkSteps: ["Turn into the quiet street", "Walk up to the house", "Open the door"],

  finalMessage:
    "Merry Christmas!\n\nI wanted to create something a little different this Christmas. A little world filled with memories, surprises and magical moments.\n\nI hope this brings a smile to your face and makes your Christmas a little more special.",
  signatureLine: "A little Christmas, made just for you.",

  enableCamera: true,
  enablePhotoUploads: true,
  enableMusic: true,

  /**
   * Audio files. Drop files into /public/audio and set the paths.
   * Leave a path as null to use the built-in procedural (synthesised) sound.
   * Use only original or properly licensed audio.
   */
  audio: {
    music: null as string | null, // e.g. "/audio/christmas-songs.mp3": your own licensed file, plays in every world, round and round
    bell: null as string | null, // e.g. "/audio/bell.mp3"
    ornament: null as string | null,
    fireplace: null as string | null,
  },


  gifts: [
    { id: "red", title: "A Little Surprise", type: "funny", wrapColor: palette.red, ribbonColor: palette.gold,
      message: `What do you call a snowman with a six-pack? An abdominal snowman.
Why are Christmas trees so bad at relationships? They are always pine-ing.
What did the ornament say to the tree? Nothing, it just hung around.
What do you call a reindeer with no eyes? No idea.` },
    { id: "blue", title: "Beautiful Memories", type: "photos", wrapColor: "#24407A", ribbonColor: palette.snow,
      message: "A few moments worth keeping.\nEvery one of these is my favourite." },
    { id: "gold", title: "A Special Letter", type: "card", wrapColor: "#C9973F", ribbonColor: palette.red, message: "" },
    { id: "silver", title: "Something Magical", type: "funny", wrapColor: "#B9C0C9", ribbonColor: "#24407A",
      message: `Why did the cookie go to the doctor? It felt crummy.
What do you call a fake noodle in the snow? An impasta.` },
    { id: "village", title: "Let’s go to the Christmas Winter Village", type: "village", wrapColor: "#1f7f86", ribbonColor: palette.snow,
      message: "Coats on! There is a little village in the snow that builds itself, block by block, just for you." },
  ] as GiftConfig[],

  /**
   * YOUR CHRISTMAS CARD, inside the gold present. Write between the ` marks: a new line stays a new line, and an empty line
   * starts a new paragraph. It can be as long as you like; a long message scrolls inside the card.
   */
  card: {
    title: "A little note for you",
    coverLine: "Open when you are ready",
    message: `Merry Christmas!

Thank you for being part of my year. I hope this Christmas is warm, a little silly, and full of the people you love.

There is always one more light.`,
    signature: `With love,
YOUR_NAME`,
    /** A photograph for the scrapbook page, from /public/images. While it is null, a little cottage in the snow is shown. */
    photo: null as { src: string; caption: string } | null, // e.g. { src: "images/us.jpg", caption: "Us" }
  },

  /** The ending, behind the button that comes once every present is open. The letter itself is `finalMessage`; the last words are `signatureLine`. */
  finale: {
    tree: "Here is your tree, just as you dressed it.",
    photos: "With everyone you hung on it.",
    gifts: "And everything you unwrapped.",
    fold: "Look up from the letter",
    again: "See it once more",
    home: "Back to the living room",
    /** The button in the living room, once every present has been opened. */
    begin: "One last thing…",
  },

  /** The living room. */
  home: {
    name: "The Christmas living room",
    what: "What to do",
    straight: "Look straight ahead again",
    back: "Step back",
    next: "Open the next present",
    labels: { tree: "Decorate the tree", stockings: "Fill the stockings", fire: "Stoke the fire", gifts: "Open the presents", globe: "Winter Village", window: "Explore Little London", door: "Back to Little London" },
    /** What the wrapped presents are called before anybody knows what is in them. */
    papers: { red: "red", blue: "blue", gold: "gold", silver: "silver", village: "teal" } as Record<string, string>,
  },

  /** The Christmas winter village inside the teal present. */
  village: {
    name: "Mistletoe Halt",
    line: "Change here for the North Pole.",
    shops: [
      { name: "The Flour Fairy", line: "Baker. Today’s special vanished at breakfast." },
      { name: "Tock & Tinsel", line: "Clocks and baubles. Both run slightly fast in December." },
      { name: "Paper Robin", line: "Wrapping paper, ribbon, and no scissors ever where you left them." },
      { name: "Humbug’s Sweets", line: "Named after the mints, not the owner. Mostly." },
      { name: "The Woolly Sock", line: "Sold singly, because that is how they come home." },
      { name: "Cocoa & Co", line: "Hot chocolate deep enough to need a lifeguard." },
      { name: "Pine & Dandy", line: "Trees, wreaths, and needles until July." },
      { name: "Toys by Tilly", line: "Every toy tested thoroughly. Tilly is forty-six." },
    ],
    places: {
      chapel: { name: "Bellwether Chapel", line: "The choir knows four carols and sings nine." },
      inn: { name: "The Sleepy Reindeer", line: "Rooms for people below, stables with a view above." },
      workshop: { name: "Santa’s Workshop", line: "Hiring elves. Must reach the bottom shelf." },
      station: { name: "Mistletoe Halt Station", line: "The train goes all the way round and comes straight back." },
      stall: { name: "Market Stall", line: "Roast chestnuts, warm hands, no refunds." },
    },
    homes: [
      "Holly Cottage", "Robin’s Rest", "Snowdrop House", "The Old Sledge", "Clementine Cottage", "Bramble Lodge", "Two Chimneys", "Nutmeg House", "The Crooked Gate", "Juniper Cottage",
      "Mince Pie Manor", "Lantern House", "Frostbite Cottage", "The Warm Corner", "Ivy End", "Button House", "Marmalade Cottage", "Owl’s Porch", "The Last Mitten", "Cinnamon Lodge",
      "Kettle Cottage", "Starling House", "Pudding Lane End", "The Blue Door", "Acorn House", "Tumbledown", "Sugarplum Cottage", "Badger’s Nook", "The Long Nap", "Thimble House",
      "Fern Cottage", "Icicle View", "The Spare Key", "Hazel House", "Dumpling Cottage", "Foxglove Lodge", "The Quiet One", "Partridge House", "Cracker Cottage", "Muffin House",
      "Woodsmoke", "Pinecone Cottage", "The Lost Glove", "Honeypot House", "Wren Cottage", "Toast House", "Snowed Inn", "Feather Cottage", "The Far Hill House", "Barley Lodge",
      "Pocket Cottage", "Crumpet House", "The Second Helping", "Willow End", "Twinkle House", "Mossy Step", "Paddle Cottage", "The Early Bird", "Chestnut House", "Bobble Cottage",
      "Halfway House", "Silver Birch", "The Good Biscuit Tin", "Drift Cottage", "Goodnight House",
    ],
    /** What you can do at each kind of building: a line about it, the button, and what happens when somebody answers. */
    activities: {
      station: { about: "The next train is on its way.", button: "Ride the train", answer: "" },
      workshop: { about: "Santa is taking passengers tonight.", button: "Ride with Santa", answer: "" },
      chapel: { about: "The bell rope is within reach.", button: "Ring the bells", answer: "They heard that at the North Pole." },
      inn: { about: "There is a light on in the hall.", button: "Knock at the inn", answer: "Room for one more, and a mince pie." },
      stall: { about: "Something smells wonderful.", button: "Say hello", answer: "A warm chestnut, on the house." },
      shop: { about: "Open late until Christmas Eve.", button: "Ring the shop bell", answer: "Somebody waves from behind the counter." },
      home: { about: "Someone is in.", button: "Knock on the door", answer: "“Merry Christmas!” from an upstairs window." },
    },
    /** Handed round the houses in turn. */
    homeLines: [
      "Decorations went up in October. No regrets.",
      "The cat has already opened three presents.",
      "Someone in here is learning the trombone.",
      "Still arguing about when to eat the big dinner.",
      "Has never once lost a snowball fight. Has never been in one.",
      "Keeps a chair by the fire for whoever knocks.",
      "The snowman outside pays no rent.",
      "Hides the good chocolates behind the sprouts.",
      "Sings the wrong words, beautifully.",
      "Left out two mince pies and a very polite note.",
      "Owns forty jumpers. Wears the same one.",
      "Has been ‘nearly ready’ since Tuesday.",
      "The dog believes the postman is Santa.",
    ],
  },

  /** The Christmas market and its fairground. What each stall sells is in src/worlds/ChristmasMarket/goods.ts. */
  market: {
    name: "Lantern Square",
    line: "Eight stalls, a carousel, and ice until late.",
    /** What people say when you say hello to them. Handed round in turn. */
    chatter: {
      visitor: [
        "I only came for a wreath. This is my fourth pudding.",
        "Have you tried the peppermint cocoa? Go. Go now.",
        "We come every year. It gets bigger, or I get smaller.",
        "Mind the little train, it thinks it’s an express.",
        "I’m hiding presents from someone. You haven’t seen me.",
        "Merry Christmas! Lovely evening for it.",
        "The carousel gives you coins back. Nobody knows why.",
        "My mittens are on a string. I’m forty-three.",
      ],
      skater: ["Can’t stop! No, really, I can’t stop!", "It’s all in the knees!", "Merry Christmas! Sorry! Merry Christmas!"],
      singer: ["Any carol you like, as long as it’s this one.", "We know the second verse as well. Almost."],
      rider: ["Best seat in London!", "Again! Again!", "I could sit here until spring."],
    },
  },

  /** London inside the snow globe. */
  /** Who walks through London. How the two of them look is in `src/worlds/MiniatureLondon/avatar/clothes.ts`. */
  avatar: {
    question: "Who is walking through London tonight?",
    her: { do: "Walk as her", about: "Long dark wavy hair, a cream teddy coat and a cranberry scarf." },
    him: { do: "Walk as him", about: "Short dark hair and a beard, a charcoal overcoat and a festive scarf." },
    change: "Change character",
  },

  london: {
    name: "Little London",
    line: "Five levers will light its Christmas lights.",
    finale: "London is alight",
    finaleLine: "Every street, every window, all the way down the river.",
    districts: {
      regent: { name: "Regent Street", lit: "The angels have opened their wings." },
      carnaby: { name: "Carnaby Street", lit: "Every colour in the box, all at once." },
      covent: { name: "Covent Garden", lit: "The big tree is awake, and so is everybody under it." },
      westminster: { name: "Westminster", lit: "Now everyone can see what time it is." },
      southbank: { name: "The South Bank", lit: "The great wheel is glowing over the water." },
    },
    /** `do` is what the button says. `line` is shown when it happens. */
    places: {
      ben: { name: "Big Ben", do: "Hear the great bell", line: "It keeps your own time. Go on, check your watch." },
      eye: { name: "The London Eye", do: "Ride the wheel", line: "" },
      bus: { name: "The red bus", do: "Ride upstairs at the front", line: "" },
      phone: { name: "Telephone box", do: "Pick up the telephone", line: "“Hello? Yes, this is London. Could somebody turn the lights on?”" },
      studio: { name: "The Winter Studio", do: "Go into the photo studio", line: "" },
      gallery: { name: "The Memory Gallery", do: "Go into the gallery", line: "" },
      home: { name: "The Christmas home", do: "Open the door", line: "" },
    },
    phoneAfter: "“Hello? Whoever did the lights: they can see it from the North Pole.”",
    huts: ["Hot Chestnuts", "Mulled Things", "Warm Gloves", "Gingerbread"],
    shops: [
      "Thimble & Thread", "The Paper Moon", "Merriweather Toys", "Candle & Clove", "Pudding Lane", "The Umbrella Room", "Fig & Fable", "Hat upon Hat", "The Tea Chest", "Little Drummer",
      "Bramble Books", "Sugar & Soot", "The Velvet Mouse", "Penny Whistle", "Buttons Galore", "The Glass Robin", "Nutmeg & Co", "Two Left Mittens", "The Brass Bell", "Holly & Sons",
    ],
  },

  /** The photo studio on Regent Street. `cards` are the painted postcards for visitors who would rather not use a camera. */
  studio: {
    title: "Say Christmas pudding",
    words: "Merry Christmas from London",
    cards: { clock: "A snowman under Big Ben", robin: "A robin and the last bus home", bear: "A bear with cocoa by Tower Bridge" },
  },

  /** The memory gallery, two doors down. */
  gallery: {
    empty: "The walls are waiting",
    emptyLine: "Hang your own photographs here. They stay on this device and are never sent anywhere.",
  },

  /**
   * Your photographs for the heart in the blue present and the memory gallery: 01.webp, 02.webp… in /public/images/memories,
   * made by `node films/photos.mjs "<folder>"`. Their captions are at the top of this file. Photos the visitor adds come after these.
   */
  memories: Array.from({ length: PHOTO_COUNT }, (_, i) => {
    const file = `images/memories/${String(i + 1).padStart(2, "0")}`;
    return { src: `${file}.webp`, small: `${file}_s.webp`, caption: captions[i + 1] ?? "" };
  }) as { src: string; small?: string; caption: string }[],

  /** Ready-made captions for uploaded photo ornaments, by file name. Visitors can edit them. */
  photoCaptions: {} as Record<string, string>, // e.g. { "beach.jpg": "Our first trip" }

  /** One per hook on the mantelpiece. `surprise` tumbles out when the finished stocking is shaken. */
  stockings: [
    { name: "", color: palette.red, surprise: { title: "A little joke", text: "What do snowmen eat for breakfast? Frosted flakes!" } },
    { name: "", color: "#1d5a49", surprise: { title: "A little message", text: "You make every room feel warmer than this fireplace." } },
    { name: "", color: "#24407A", surprise: { title: "A little promise", text: "Good for one hot chocolate, made exactly how you like it." } },
    { name: "", color: "#8a5a1f", surprise: { title: "A little secret", text: "Something is hiding in the log basket. Shh." } },
  ] satisfies { name: string; color: string; surprise: StockingSurprise }[] as { name: string; color: string; surprise: StockingSurprise }[],
};

export type ChristmasConfig = typeof christmasConfig;
