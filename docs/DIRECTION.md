# Direction sheet: the living room (Phase 2), the winter village (Phase 3) and the Christmas market (Phase 4)

Every moment in the room is directed on four tracks, following the Director skill. Shared tools:
`src/lib/motion.ts` (eases, wind-up, springs) and `src/store/stage-store.ts` (camera push-in, room dimming, key light).

Rules: things wind up before they go and settle after they stop. One bright spot, on the hero; the room drops to under
half around it. The camera arrives just after the action. Every hit has a sound on its own frame.

## Opening a present (hero: the box; change: something rises out of it)

| Time | Movement | Light | Camera | Sound |
|---|---|---|---|---|
| 0.00-0.55 | box shivers, three decaying shakes | room starts to dim, key comes up on the box | starts to push in | rustle |
| 0.55-1.25 | bow tails pull, loops shrink, bands slide off and fall | | closer | ribbon slide |
| 1.25-1.60 | lid presses down (the wind-up) | thin gold line under the lid | nearly there | music ducks |
| 1.60-2.40 | lid launches up and tips off the back; lands 2.40 | light floods out of the box | holds | pop at 1.60, thud at 2.40 |
| 1.75-3.00 | the surprise rises, overshoots, settles, keeps turning | brightest spot moves to it | holds | sparkle |
| 3.10 | the card opens | room stays low until the card closes | | |

Reduced motion: no shiver and no flying lid. The present is simply open, and its card comes 0.7 s later.

## The jokes (hero: the note on top; change: the pile grows)

The red present, up to 3.10 as above. The camera goes to the same view as for the Christmas card: fire and tree, dimmed and a
little out of focus. One note drops from above onto the pile (rustle, thud at 0.26) and leans a few degrees; "Next one" or a tap
on the pile drops the next. Reduced motion: each note fades in where it lies.

## The heart of photographs (hero: the photograph in front; change: the heart fills with light)

The blue present, up to 3.10 as above, then the same view of the room as for the card. The photographs fly up out of the box one
after another (0.045 s apart, from 0.25) and settle into a heart (sparkle). Bulbs round it glow in turn, 3.2 s; snow falls behind and
in front; the heart beats softly every 5 s. Pressing one brings it forward as a print; one that was looked at keeps a gold rim. Once a
whole heart was looked at, every bulb burns, it beats twice, and the second line appears (bell). Reduced motion: the heart is
simply there, without snow or beating.

## The film (hero: the film; change: the room becomes a cinema)

The silver present, up to 3.10 as above. The room goes dark in 0.8 s and the film starts, whole, with its own sound; the site's music
stops and comes back at every pause. At the end its last picture stays, and one line appears under it.

## The Christmas card (hero: the card; change: it is in your hands)

The gold present, up to 3.10 as above; what rises is a small folded card.

| Time | Movement | Light | Camera | Sound |
|---|---|---|---|---|
| 0.0 | the card leaves the box and springs up to the reader; gold sparks wind up round it, once | room to 0.8 and out of focus; at 0.9 one light passes across the cover | back to where fire and tree are both in view (upright screens: the tree) | |
| "Open card" | the bow's loops go slack, then ribbon and bow slip down and away (0.3 to 1.4); the card comes forward 4 % and goes back | | holds | ribbon |
| +0.3 | the seal warms, and parts in two at 0.85 | a glow behind the seal | | pop at 0.85 |
| +1.3 | the cover turns on its spine, 1.7 s, and rests a little lifted; the pages move over to the middle | gold light from the fold; the room steps back a little more | | rustle at 1.35 |
| +2.15 | 27 stars, snowflakes and hearts drift out and down, once | the light leaves the page by 4 | | sparkle at 2.2 |
| +3.3 | the snow globe shakes once and it snows inside | from now on the bulbs brighten one at a time | | |
| "Close card", Escape | the cover folds shut, 0.9 s | from 0.65 the room comes back | returns to where the visitor stood | rustle |

A tap beside the card does nothing. While it rests: foil and velvet catch a slow light (10 s and 13 s), stickers lean 1.3 degrees either way,
the heart beats every 5 s. Upright screens show one page at a time, the message first; a button goes to the other. Reduced motion: pages
fade over, everything is still, no sparks, confetti or shine.

## Hanging an ornament (hero: the ornament)

Drag: it trails the pointer and swings from its hook. Release: drops 4 cm onto the branch, chimes on contact, swings
out over two seconds; the branch around it lights for a moment.
Then the payoff (storyboard frame 8): gold dust races up and round the tree from skirt to star over 2.2 s, larger and
brighter at the middle of the run, and every fairy light gets a little brighter with each ornament (capped at 12).

## Stockings (hero: the stocking)

Hang: swings in from its hook and settles. Fill: each gift hops in an arc, lands with a soft thud, the stocking dips.
Shake: two swings back and forth, then the gifts tumble out one by one, 0.12 s apart, each with a tap on the hearth.
All four finished: bell rings three times, the fire roars, embers rise.

## Fireplace

Stoke: flames duck, then leap; a burst of embers. Candle: flame grows from nothing with a small flare. Bell: swings on
its bracket, clapper late. Log basket: jumps, a star climbs out.

## Into the snow globe (hero: the globe; change: we are inside it)

| Time | Movement | Light | Camera | Sound |
|---|---|---|---|---|
| 0.0 | the snow in the globe whirls | room dims (3D room) | starts to lean in | sparkle, whoosh |
| 0.6 filmed, 1.1 in 3D | | night-blue veil rises | still closing on the glass | |
| +0.95 | the world changes behind the veil | veil lifts once the village draws smoothly | high over the valley | |

Coming home is the same veil the other way. Reduced motion: no lean, the veil at once.

## The living room (hero: the room itself; change: you are in it, not looking at a picture of it)

| Way | Movement | Camera | Sound |
|---|---|---|---|
| First sight | fire, candle flames, snow outside and tree lights already going | half a step back, coming in, eye height 2.55 | crackle |
| Looking round | near things slide past far ones a little | follows mouse, drag or arrow keys, stops before the wall behind you | |
| Going to a thing | | glides from one clear standpoint to the next, never through furniture (`films/home-check.mjs`) | |
| Out of the front door | the door swings out over the snow | to the door, over the threshold while the veil closes (1.7 s) | thud 0.7, jingle 0.9 |
| Out of the window | | steps up to the glass, veil at 0.9 s | sparkle |

Coming back from London is the same door from the other side: the red one of the townhouse.

## The village builds itself (hero: the village; 42.5 s, plays on the first visit, R or the arrow button plays it again)

All times live in `src/worlds/WinterVillage/timeline.ts`; retime it there.

| Time | Movement | Light | Camera | Sound |
|---|---|---|---|---|
| 0-1.2 | an empty valley, the streets a faint drawing under the snow | day | far above | |
| 1.2-4.6 | roads and kerbs come up; foundations push out of the ground | day | sinks to the main street | |
| 4.6-19 | walls, then doors and windows floor by floor, then roofs and chimneys, main street first; each lands with one small hop and a puff | day | low over the shops, then slowly back | soft knocks, near ones louder |
| +1.5 per house | paint climbs the walls; two seconds later snow settles on roof and ledges in patches | day | | one brush stroke |
| 22-25.3 | the big tree climbs tier by tier and opens like an umbrella; the star lands at 25.3 | day | close on the tree | whoosh, bell on the star |
| 28.6-31.4 | the market square rises out of the snow in the west valley | day | | |
| 25.5-31 | railway, lamps, pines, stalls, lights on their strings, garlands, fences, benches, snowmen, then people | day | low by the square | knocks |
| 31-35 | life goes on | dusk falls | pulls back | |
| 35.5 | | every window, lamp and bulb comes on together | | sparkle |
| 37-42.5 | Santa crosses the whole village on a thin gold trail | night | rises to the whole valley and stays | |

Rules: blocks only fall straight down, and only ever hop upwards after landing. The same every time: all dice are seeded.
Reduced motion: the same order as soft fades in 8.5 seconds, the camera still. Skip goes straight to the finished night.

## Being there

| Way | Movement | Camera | Sound |
|---|---|---|---|
| Overview | the building under the pointer glows a little and names itself | glides to what you click, over any house in the way | |
| Walk | keys, thumb stick or a tap on the ground | 4.6 m behind, 1.6 cm of nod per step (none with reduced motion) | a soft crunch per step |
| Santa | exactly one round, then back to the overview | behind the sleigh | bells when he lands |
| Train | comes in, waits, one lap, back to the station card | on the platform, then over the carriages looking towards the village | whistle as it leaves |

## Arriving at the market (hero: Lantern Square; change: you are standing in it)

| Time | Movement | Light | Camera | Sound |
|---|---|---|---|---|
| 0-1.5 | the square already lives: skaters, train, carousel | hundreds of warm bulbs under a blue night | from wherever you were over the village | wind, music |
| 1.5-5 | the arch comes closer, the name of the square stands over it | brightest under the strings of light | sinks to the arch | |
| 5-6.5 | you, seen from behind | | settles 4.4 m behind you | |

Any key or tap goes straight to the end. Reduced motion starts there. On foot there is no arrival at all: you walk down the lane and through the arch, and nothing cuts.

## At a counter (hero: one product)

The camera steps up, the keeper waves and speaks. A product under the pointer brightens. Picked: it lifts 30 cm and comes
towards you, grows by 40%, turns slowly (pop). Bought: three coins ring, the keeper thanks you and waves; the card counts what you own.
Nothing else moves while something is in your hand.

## The fair

| What | Movement | Camera | Sound |
|---|---|---|---|
| Carousel | never stops; gathers speed when you sit down; two rounds, then lets you off | behind your horse, a little inwards, so the other horses stay in the picture | bell |
| Ice | pushes in strides, leans into the bend, glides on, the barrier sends a little back | 5.4 m behind, swings round late | a blade every stride |
| Train | slows for the platform and for anyone on the line, waits 5 s, whistles; a ride is one whole lap | from the first bench | whistle, bell |
| Big present | shivers 0.3 s, lid swings back and settles, a jack-in-the-box rises 0.45-1.25, sinks at 4.6, lid shuts | still | ribbon, sparkle |
| Snowmen | hats go up one after another, 0.25 s apart | still | swish |
| Wishing lanterns | one more rises each time, drifting | looks up a little | soft flare |
| Bandstand | the singers sway together | still | a verse of an old carol, music steps back |

Every finished ride and every lap pays 10 pretend coins.

## Little London (hero: a dark city under glass; change: the visitor lights it)

### The opening (hero: the city; change: you are standing at one red door in it)

| Time | Movement | Light | Camera | Sound |
|---|---|---|---|---|
| waits | buses, people, snow, the wheel; words come in one after the other | dusk, windows and trees lit, the town brighter than later | far above the river, drifting slowly | nothing before the first press |
| 0-5 | the city goes on | | one glide down to the pavement of Regent Street, behind the visitor | bell, whoosh, music starts |
| 5-23 | the visitor's character walks round the circus and up the path; slows, stops, turned to the door | street lamps pass over their coat; the house is the warmest thing in the street | follows 5.5 m behind, all of them in the picture | a step for every heel that lands |

### The front door (times are `KNOCK` in `London.ts`)

| Time | Movement | Light | Camera | Sound |
|---|---|---|---|---|
| before 0 | up the steps on their own feet, a boot on every tread (about 2 s) | | glides to the foot of the steps, a little to the left of them | steps |
| 0.1-0.65 | the right hand goes to the handle | | still | |
| 0.75 | handle and latch | | still | latch |
| 1.0-2.6 | the leaf swings in on its left hinge | warm light spills over the steps and the path | still | |
| 1.25-1.75 | the hand lets go | | | |
| 1.7-3.9 | they walk down the hall | hall fills the picture | after them, through the doorway | steps |
| 3.9 | from here there is no turning back | the veil closes | goes on | whoosh |

Changing your mind before 3.9: they walk back down to the path, the door swings shut from wherever it is, and a soft thud. Reduced motion: they stand at the open door at once, one still view, the veil at 1.7.

### Who is walking (hero: the two of them; change: one of them is you)

The city goes dim, a gold-lined card with two open windows. They breathe, blink and look about; one takes a few steps on the spot, and after 4.5 s the other, or whoever the pointer is on. Choosing: sparkle, the card goes, and what the visitor was about to do goes on. Reduced motion: both stand.

### Walking (hero: the visitor's character)

Heel first, the foot stays where it landed, the heel lifts, the toe pushes off, the knee bends through. Hips sink and rise 2 to 6 cm and shift over the standing leg; the chest turns against them, the head stays level. Coat, scarf, hair and bag come a moment later. Setting off takes half a second and stopping about 0.4 s, on two feet. Standing: breath, weight from one leg to the other, a look round. At a lever the right hand goes to it for the first second.

### Arriving through the window

The globe on its wooden foot in a dark room, soft lights far behind; the camera goes in through the glass and settles over the city. Skippable. Reduced motion starts over the city.

| A lever is pulled | Movement | Light | Camera | Sound |
|---|---|---|---|---|
| 0-0.45 | the arm swings down, the light column over it shrinks away | still dark | beside the lever, looking up its street | thud, then whoosh |
| 0.45-6.2 | gold is thrown up where the light arrives | a ring of light runs outwards from the lever, faster and faster: windows, strings, shops, water | holds, so the street does the moving | sparkle |
| 6.2 | you can walk on | the district stays lit, the glass glows a little more | hands back control | |

| After the fifth (10.5 s, once, skippable) | Movement | Light | Camera |
|---|---|---|---|
| 0-0.9 | a breath | five lit districts | begins to rise |
| 0.9-9 | gold all over the city, snow swirls in the globe | one last ring from the middle: river, landmarks, bus, everything together | slowly back to the whole city |
| 10.5 | | all on, and stays on | the visitor's again |

## The photo studio (hero: the mirror)

The visitor comes in past the old camera and steps up to the mirror (3.4 s). The mirror shows the picture as it is being dressed.
Taking it: with a camera 3-2-1, one knock each; the flash dish and the whole window go white for a blink (much fainter with reduced motion), pop, sparkle; the mirror holds still.

## The memory gallery (hero: one photograph)

First the whole room and the fire. A picture is walked up to in 1.7 s and fills the space above its caption; the next one is a walk along the wall, not a cut. Swish for each step, a bell when something new is hung.

## The ending (hero: the visitor's own room; change: it turns out to be inside the globe)

Opens out of the dark. The visitor can skip to the letter, or from the flight to its end. A beat for something they never made is left out.

| Beat | Movement | Light | Camera | Sound |
|---|---|---|---|---|
| Warm, 0-9.5 | the flames grow at 1.2 | embers and tree only; fire 1.0-2.6; a ring of warmth runs out from the hearth 2-6.6, candle by candle; the city outside 4.6-9 | on the dark window, from 2.2 back until the whole room is there at 8.6 | flare and crackle 1.2, small sparkles 3.0, bells as the city lights 5.6 |
| Tree, 7 s | turns once, slowly | its own bulbs | drifts past it | swish |
| Photos, 2.7 s each, up to 3 | the tree turns each to the front | | close | sparkle for each |
| Presents, 5.6 s | opened ones have their lids up | a soft light inside them | low, between tree and fire | swish, jingle 1.6 |
| Letter, waits | paper rises | | the whole room | swish |
| Away, 19 s | snow, buses, people | room, street, city, then the dark room round the globe | one unbroken move out through the open front, over the roofs, through the glass; the distance grows by the same share each second | whoosh, then the carol; a glass note at 14.2 |
| Last, waits | the globe turns slowly, or by hand | | the globe on its foot | three bells |

Reduced motion: one held picture for each part, each out of the dark, and no flight. The light still comes up slowly.
