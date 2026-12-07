# D2 environment: palette, light, perspective, scale

## Pixel scale (measured, not assumed)
- Real sprites: frame 230x160 file px, authored at **5 file px per art pixel** (build_sprites.py `SCALE = 5`) = **46x32 art px** per frame. Outline `#4a305c` (measured on taraxacum-officinale still), 13 colours per still.
- **All environment art is authored on the same art-pixel grid. 1 art px = 3 CSS px** everywhere (a sprite shown at 138x96 CSS px). Never 1x/2x mixed: scenery is exported at `@1x` (native art px) and `@3x` (= CSS size, nearest-neighbour). A real sprite is composited by taking every 5th pixel (lossless) so it sits on the identical grid.
- Phone screen = **130 art px** wide (390 CSS). Terrain tile = **16x16 art px** (48 CSS). Every layer repeats at 130 px wide (horizontally seamless).
- Hard pixels only: no smoothing, no blur, no gradients. Banding is broken only by hand-placed 2-row ordered dither at sky transitions.

## Light
One light: **low dusk sun, upper-left**. Highlights on top/left faces, shade on bottom/right, cast shadows fall **down-right**, drawn as one flat plum alpha shadow (`rgba(42,26,69,.47)`, the only translucent colour). Habitats keep the same direction but change time/colour (daylight warm, woodland dappled, etc).

## Perspective rule (per family)
- **Garden terrain + objects: 3/4 oblique.** Ground plane is seen from above at about 40 degrees: tiles are flat squares, objects are drawn front-on with their base ellipse touching the ground, taller things lower on screen are nearer. Sprites (front-facing creatures standing on a ground line) match this.
- **Sky / far hills / tree line / near meadow (parallax scenery): side view**, receding bands: far = low contrast and plum-lavender; near = saturated green.
- **Habitat illustrations: 3/4 front view with receding ground** (horizon ~38% down; foreground big, background small), same object grammar as the garden.

## Colours (32 + shadow)
| key | hex | role |
|---|---|---|
| ink | #1a1030 | deepest night / lamp-post & outline of darkest objects |
| plum9 | #2a1a45 | sky zenith, deep shadow |
| plum8 | #3d2760 | sky upper, shade |
| plum7 | #563a68 | far silhouettes |
| outline | #4a305c | THE sprite outline colour (4a305c, measured from taraxacum still) |
| plum5 | #7a5a96 | haze, distant ridges |
| lav4 | #a58bc8 | horizon haze, cool light |
| lav3 | #c9b3e0 | cloud lit edge |
| lav2 | #e6d4f0 | star / highlight cool |
| pink5 | #d9709a | restrained accent, cloud underlight, blossom shade |
| pink3 | #f0a8b4 | blossom, cloud |
| pink1 | #ffd6dc | blossom highlight |
| gold5 | #cd8027 | lamp-light shade, bark warm |
| gold4 | #dea651 | dandelion/sun mid (sprite dea651) |
| gold3 | #e6c67b | sprite e6c67b highlight |
| cream2 | #faeabf | sprite faeabf |
| ivory | #fff7e0 | sprite fff7e0, paper, signs |
| leaf1 | #cce164 | sprite cce164 highlight |
| leaf2 | #a0ba48 | sprite a0ba48 light |
| leaf3 | #718935 | sprite 718935 mid |
| leaf4 | #4a6a2e | shade |
| leaf5 | #2f4a2a | deep shade |
| leaf6 | #1f3324 | night foliage |
| teal3 | #4f8a7a | water / blue-green foliage |
| teal5 | #2f5a5e | deep water |
| earth1 | #d8b078 | path sand highlight |
| earth2 | #b88454 | path / wood light |
| earth3 | #8a5a3c | soil / wood mid |
| earth4 | #5e3a3a | soil dark |
| earth5 | #3b2438 | soil deepest |
| stone2 | #a89fb0 | stone light |
| stone4 | #7a6f86 | stone shade |
