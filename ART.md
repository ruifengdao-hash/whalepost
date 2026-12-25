# Art and sound for Whalepost

## In-game artwork

The character and fox, articulated whales, folding glider, train, villagers, wildlife, shrine, architecture and terrain are built with the game's own mesh code. The map uses the same survey as the terrain. Stamps, the compass, controls and the travel journal are drawn in Canvas 2D, SVG or CSS. The four views under `screenshots/` are browser captures of the running game.

The three painted texture sheets below were created for this game with GPT Image. Each WebP is embedded as a local data URL to support direct offline opening in a browser. The requests record the intended compositions. They are not specifications of the encoder output.

### Sky and distant peaks

The in-game file is [game/art/peaks.js](game/art/peaks.js).

```text
Use case: stylized-concept. Asset type: original seamless wide wraparound painted distant alpine SKY PANORAMA texture for a 3D exploration game. Generate a spectacular ultra-wide 3:1 landscape composition, 3072x1024. This is ONLY the far horizon and sky. Incredibly beautiful luminous summer day with towering fluffy three-dimensional sunlit white cumulonimbus clouds framing generous gaps of deep clean turquoise-blue sky, billowing stacks like islands, brilliant warm white tops and periwinkle lavender undersides, thin windswept clouds and delicate wisps, tiny glints of gold. The bottom QUARTER is a far distant continuous fantasy alpine mountain range, layered hazy blue and purple sawtooth peaks, distinctive icy snow cap silhouettes, deep valleys full of creamy sea of clouds, fading to pale aqua at the base. Tallest peaks rise no higher than 36% from bottom. No foreground at all. Art direction: exquisite painterly anime background art for a premium Japanese animated adventure, intricate crisp cut gouache strokes and fine edges, cinematic atmospheric depth, luminous, fresh cerulean, saturated sky at zenith. Crisp and colorful, not washed out. Sky fills 75% of the image. Even brightness from east to west, no sun disk. No ground close to camera, no grass, no tree, no ocean, no houses, no birds, no animals, no people, no lettering, graphics or borders. Flat full-bleed single image. Keep left and right edge colors similar so it can tile horizontally.
```

### Alpine trees and blossoms

The in-game file is [game/art/trees.js](game/art/trees.js).

```text
Use case: stylized-concept. Asset type: transparent texture atlas of FOUR individual trees for a painterly open-world game. VERY WIDE LANDSCAPE 3:1 aspect ratio. Exactly FOUR separate single trees arranged side by side in ONE straight horizontal row, each in its own equal-width quarter of the sheet, centers at 12.5%, 37.5%, 62.5%, 87.5%. Leave clear transparent vertical gaps between every tree. All isolated with their FULL silhouette from tip to bottom of trunk, exactly same relative height, no clipping. Left to right: 1 an elegant tall teal-blue alpine fir tree, windswept irregular feathery branches and luminous blue-green needles. 2 a slightly wider sunlit mountain pine with lime green tips shading into deep turquoise and indigo blue-green shadow. 3 a romantic rounded fluffy pink flowering cherry tree with a graceful twisted dark trunk, luminous coral blush pastel blossom tufts and lilac shadow. 4 a summer deciduous tree with a broad loose crown of glowing yellow-green leaves, green gold edges and deep turquoise shadow. Intricate crisp gouache brushwork of exquisite painted anime scenery, warm sunlight dappled on the leaves coming from upper left, clusters of expressive and detailed leaf shapes. Individually readable leaves at the edges. All in the same palette and same style. Genuine TRANSPARENT background, no cast shadows, no ground whatsoever, no grass, no pots, no labels, no lettering, no guidelines, no border.
```

### Meadow flowers

The in-game file is [game/art/flowers.js](game/art/flowers.js).

```text
Use case: stylized-concept. Asset type: transparent texture atlas for a sunlit alpine meadow. Ultra-wide landscape 3:1 composition. Four clearly separated small tufts of wildflowers floating on transparent. Exactly FOUR fully isolated loose botanical clumps in ONE horizontal row, each tuft fits cleanly into one quarter of the image, centers at 12.5%, 37.5%, 62.5%, 87.5% of width. Leave generous TRANSPARENT gaps between them! Full stems and leaves. Left to right: 1. white daisies with yellow centres at varying heights above thin leaves. 2. lilac, violet-blue and periwinkle tall lupine flower spikes with green foliage. 3. vivid orange red poppies, salmon cosmos and little peach buds with fine stems, scattered. 4. sun yellow buttercups and small golden flowers growing amidst fresh long green grass. Loose airy individual flowers rising from the same level, gaps between, standing naturally rooted in a field. Charming bright vivid hand-painted anime background illustration, bold readable silhouettes, lush brushy leaves, pale yellow sunlit tips and deeper teal green shadows, soft dappled sun. Front view at ground level, crisp. All four are fully visible and separated, no crops. No ground, no earth or shadow, no horizon or sky, no rocks, no pots, no labels or text. Transparent background.
```

## Original sound

The instrumental loop [game/audio/updraft.mp3](game/audio/updraft.mp3) was generated for this project using Sound. Wind, surf, birds, footsteps, the train whistle, camera and post bell are synthesized in [game/src/sound.js](game/src/sound.js).

```text
A completely original instrumental soundtrack loop for a gentle journey through mountain meadows and floating whales. Luminous and intimate, soaring wonder with nostalgic warmth. 84 bpm, lilting 6/8. Begin at once with soft fingerpicked nylon-string guitar arpeggios and felt piano with a clear distinctive rising motif. A breathy wooden flute answers, joined by quiet pizzicato low strings. Open into a wider middle section of legato chamber strings and harp, tender and optimistic, then settle back into the opening guitar figure. Lydian touches and warm major add-nine chords. Leave space for birds and footsteps in game. Gentle consistent dynamics, soft clean stereo room, warm acoustic human performance. No voice, drums, sound effects, or environmental sound. Seamless loop with a short natural tail that can flow into the first note.
```
