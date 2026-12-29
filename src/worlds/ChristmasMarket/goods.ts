/** What the market sells, and how buying works. Coins are pretend: there is no real payment anywhere. No three.js, no DOM. */

export interface Product { id: string; name: string; line: string; price: number }
export interface Stall { id: string; name: string; keeper: string; tint: string; hello: string; thanks: string; goods: Product[] }

const p = (id: string, name: string, price: number, line: string): Product => ({ id, name, price, line });

export const STALLS: Stall[] = [
  {
    id: "bakery", name: "Christmas Bakery", keeper: "Mabel", tint: "#a92332", hello: "Fresh out of the oven, all of it. Mind the pudding, it’s warm.", thanks: "Lovely choice. Eat it before the robin does.",
    goods: [
      p("pudding", "Christmas Pudding", 9, "Steamed for six hours, with a sixpence hidden somewhere inside."),
      p("cake", "Christmas Cake", 12, "Royal icing, a red ribbon, and a small forest on top."),
      p("yule-log", "Yule Log", 10, "Chocolate bark round a chocolate swirl, dusted with sugar snow."),
      p("gingerbread-house", "Gingerbread House", 14, "Detached, one careful owner, entirely edible."),
      p("gingerbread-men", "Gingerbread Men", 4, "Baked this morning. One is already planning his escape."),
      p("mince-pies", "Mince Pies", 5, "Three on a plate, in case Father Christmas brings friends."),
      p("cupcakes", "Cupcakes", 6, "Vanilla sponge under a tall swirl of buttercream."),
      p("cookies", "Christmas Cookies", 4, "Stars, snowflakes and one that was meant to be a sheep."),
      p("donuts", "Iced Donuts", 5, "Still warm, with far too many sprinkles."),
      p("truffles", "Chocolate Truffles", 8, "Six in a box. Five by the time you get home."),
      p("fruit-cake", "Fruit Cake", 9, "Cherries, almonds, and a recipe nobody will hand over."),
    ],
  },
  {
    id: "decorations", name: "Decoration Shop", keeper: "Rupert", tint: "#1d5a49", hello: "Everything here has been tested on my own mantelpiece.", thanks: "That will look wonderful on you. On your tree, I mean.",
    goods: [
      p("baubles", "Glass Baubles", 6, "Four in a box, each one shinier than the last."),
      p("fairy-lights", "Fairy Lights", 7, "Guaranteed to come out of the box untangled. Once."),
      p("ribbons", "Velvet Ribbons", 4, "Three reels: red, gold and forest green."),
      p("tree-star", "Tree-top Star", 9, "Brass, and just heavy enough to lean a little."),
      p("wreath", "Holly Wreath", 8, "Fir, holly and a bow, for a door that likes visitors."),
      p("garland", "Evergreen Garland", 7, "Two metres of banister happiness."),
      p("candles", "Church Candles", 5, "Beeswax. They smell faintly of honey."),
      p("nutcracker", "Nutcracker", 11, "Hand-painted, very upright, slightly judgemental."),
      p("mini-houses", "Miniature Houses", 10, "A tiny London street with someone home in every window."),
      p("snow-globe", "Snow Globe", 12, "Shake gently. Somebody lives in there."),
      p("figurines", "Christmas Figurines", 8, "An angel and a reindeer who have become good friends."),
    ],
  },
  {
    id: "toys", name: "Toy Shop", keeper: "Tilly", tint: "#24548a", hello: "Go on, press it, spin it, wind it up. That’s what they’re for.", thanks: "Somebody is going to be very happy. Possibly you.",
    goods: [
      p("teddy", "Teddy Bear", 10, "Stuffed firmly for serious hugging."),
      p("toy-train", "Wooden Train", 11, "Goes round the tree leg exactly as you hoped."),
      p("drum", "Tin Drum", 7, "A present for the child. A challenge for the parents."),
      p("rocking-horse", "Rocking Horse", 14, "Named Biscuit. Has never lost a race."),
      p("jack-in-box", "Jack-in-the-Box", 8, "You know what happens. You will jump anyway."),
      p("blocks", "Alphabet Blocks", 5, "Enough letters to spell most of ‘Christmas’."),
      p("spinning-top", "Spinning Top", 4, "Hums a little when it gets going."),
      p("sailing-boat", "Sailing Boat", 9, "Fully seaworthy, as far as the bath."),
    ],
  },
  {
    id: "chocolate", name: "Hot Chocolate Stall", keeper: "Ambrose", tint: "#7a4a24", hello: "Two hands on the mug, that’s the rule.", thanks: "Careful, it’s hot. Careful, it’s also very good.",
    goods: [
      p("classic-cocoa", "Classic Hot Chocolate", 4, "Dark, thick and stirred for exactly as long as it needs."),
      p("marshmallow-cocoa", "Marshmallow Mountain", 5, "There is a drink under there somewhere."),
      p("peppermint-cocoa", "Peppermint Cocoa", 5, "Stirred with its own candy cane."),
      p("cream-cocoa", "Whipped Cream Cocoa", 6, "Cream, chocolate curls and a cherry. No regrets."),
      p("mulled-apple", "Mulled Apple", 4, "Cinnamon, star anise and a slice of orange."),
      p("cocoa-tin", "Tin of Cocoa", 8, "To take home, for the evenings that need it."),
    ],
  },
  {
    id: "flowers", name: "Christmas Flower Shop", keeper: "Fern", tint: "#8a2d4a", hello: "They like it cold. I’m learning to.", thanks: "A little water, not too much sun, and a kind word.",
    goods: [
      p("poinsettia", "Poinsettia", 6, "Red leaves pretending, very well, to be petals."),
      p("holly", "Bunch of Holly", 4, "Berries included. Gloves advised."),
      p("mistletoe", "Mistletoe", 5, "Hang it anywhere. Stand under it bravely."),
      p("amaryllis", "Amaryllis", 8, "Tall, dramatic, and in bloom exactly on time."),
      p("white-roses", "Winter Roses", 9, "White as the first proper snow."),
      p("little-fir", "Little Potted Fir", 7, "A whole Christmas tree for a very small flat."),
      p("cone-basket", "Pinecone Basket", 5, "Gathered on Hampstead Heath before breakfast."),
    ],
  },
  {
    id: "wrapping", name: "Gift Wrapping Stall", keeper: "Percy", tint: "#5a3a78", hello: "Whatever it is, I can wrap it. I once did a bicycle.", thanks: "Corners like that take years, you know.",
    goods: [
      p("paper-rolls", "Wrapping Paper", 4, "Three rolls: stars, stripes and snow."),
      p("gift-box", "Gift Box", 5, "Beautiful enough to be the present."),
      p("gift-bag", "Gift Bag", 3, "For when there really is no time left."),
      p("bows", "Box of Bows", 4, "Six perfect bows that you will say you tied."),
      p("gift-tags", "Gift Tags", 2, "So nobody opens the cat’s present by mistake."),
      p("parcel", "Brown Paper Parcel", 6, "Tied up with string. One of somebody’s favourite things."),
    ],
  },
  {
    id: "sweets", name: "Christmas Sweet Shop", keeper: "Mr Humbug", tint: "#b8466a", hello: "One for the bag, one for the walk home.", thanks: "I’ve slipped an extra one in. Don’t tell the dentist.",
    goods: [
      p("candy-canes", "Candy Canes", 3, "A jar of stripes, peppermint all the way through."),
      p("lollipops", "Giant Lollipops", 4, "As big as your face. Lasts until Twelfth Night."),
      p("humbugs", "Jar of Humbugs", 5, "Black, white, and older than the stall."),
      p("fudge", "Butter Fudge", 5, "Cut into squares, more or less."),
      p("sugar-mice", "Sugar Mice", 3, "String tails. Traditional, and slightly alarmed."),
      p("gumdrops", "Gumdrops", 4, "Every colour, all sugared."),
      p("chocolate-coins", "Chocolate Coins", 4, "Coins you can buy with coins."),
      p("turkish-delight", "Turkish Delight", 7, "Rose and lemon. Worth following a witch for."),
    ],
  },
  {
    id: "collectibles", name: "Christmas Collectibles", keeper: "Edith", tint: "#b07a26", hello: "Every one of these has a story. Some are even true.", thanks: "Keep it on a high shelf and look at it often.",
    goods: [
      p("london-bus", "Little London Bus", 9, "Number 25, terminating at Christmas."),
      p("big-ben", "Pocket Big Ben", 12, "Right twice a day, handsome all of it."),
      p("phone-box", "Red Telephone Box", 8, "The line to the North Pole is engaged."),
      p("handbell", "Brass Handbell", 7, "Rung every Christmas Eve since 1911."),
      p("music-box", "Music Box", 13, "Lift the lid and somebody starts to dance."),
      p("biscuit-tin", "Victorian Biscuit Tin", 6, "Contains, as is the custom, sewing things."),
      p("pocket-watch", "Pocket Watch", 11, "Runs a few minutes slow, for longer evenings."),
    ],
  },
];

export const GOODS = new Map(STALLS.flatMap((s, i) => s.goods.map((g) => [g.id, { ...g, stall: i }] as const)));

export interface Purse { coins: number; bag: Record<string, number> }
export const START_PURSE: Purse = { coins: 60, bag: {} };
/** What one ride, one train trip or one lap of the ice pays. */
export const TIP = 10;

/** Pays for one thing and puts it in the bag, or null when it does not exist or costs more than you have. */
export function purchase({ coins, bag }: Purse, id: string): Purse | null {
  const g = GOODS.get(id);
  if (!g || g.price > coins) return null;
  return { coins: coins - g.price, bag: { ...bag, [id]: (bag[id] ?? 0) + 1 } };
}
export const stallsVisited = (bag: Purse["bag"]) => new Set(Object.keys(bag).flatMap((id) => (GOODS.has(id) ? [GOODS.get(id)!.stall] : []))).size;
/** Whoever hands out the skates: the ninth keeper, who sells nothing. */
export const RENTAL_KEEPER = { name: "Skate Hire", text: "Any size you like. They all wobble the same." };
