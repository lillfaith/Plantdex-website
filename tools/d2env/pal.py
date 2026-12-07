"""Shared palette for the D2 environment asset system (32 colours + one shadow alpha)."""
P = {
 # plum / night
 'ink':'1a1030','plum9':'2a1a45','plum8':'3d2760','outline':'4a305c','plum5':'7a5a96',
 # dusk lavender
 'lav4':'a58bc8','lav3':'c9b3e0',
 # restrained pink
 'pink5':'d9709a','pink3':'f0a8b4','pink1':'ffd6dc',
 # warm yellow / ivory
 'gold5':'cd8027','gold4':'dea651','gold3':'e6c67b','cream2':'faeabf','ivory':'fff7e0',
 # leaf greens (sprite hues: a0ba48, 718935, cce164)
 'leaf1':'cce164','leaf2':'a0ba48','leaf3':'718935','leaf4':'4a6a2e','leaf5':'2f4a2a','leaf6':'1f3324',
 'teal3':'4f8a7a','teal5':'2f5a5e',
 # earth
 'earth1':'d8b078','earth2':'b88454','earth3':'8a5a3c','earth4':'5e3a3a','earth5':'3b2438',
 # stone
 'stone2':'a89fb0','stone4':'7a6f86',
 'sky3':'6fa6d8','sky2':'b4d8ea',
}
ROLE = {
 'ink':'deepest night / lamp-post & outline of darkest objects','plum9':'sky zenith, deep shadow','plum8':'sky upper, shade',
 'outline':'THE sprite outline colour (4a305c, measured from taraxacum still)','plum5':'haze, distant ridges',
 'lav4':'horizon haze, cool light','lav3':'cloud lit edge',
 'pink5':'restrained accent, cloud underlight, blossom shade','pink3':'blossom, cloud','pink1':'blossom highlight',
 'gold5':'lamp-light shade, bark warm','gold4':'dandelion/sun mid (sprite dea651)','gold3':'sprite e6c67b highlight','cream2':'sprite faeabf','ivory':'sprite fff7e0, paper, signs',
 'leaf1':'sprite cce164 highlight','leaf2':'sprite a0ba48 light','leaf3':'sprite 718935 mid','leaf4':'shade','leaf5':'deep shade','leaf6':'night foliage',
 'teal3':'water / blue-green foliage','teal5':'deep water','earth1':'path sand highlight','earth2':'path / wood light','earth3':'soil / wood mid','earth4':'soil dark','earth5':'soil deepest',
 'stone2':'stone light','stone4':'stone shade','sky3':'daylight sky top (habitats only)','sky2':'daylight sky low (habitats only)'}
def rgb(n): h=P[n]; return (int(h[0:2],16),int(h[2:4],16),int(h[4:6],16),255)
SHADOW=(42,26,69,120)  # plum9 @ ~47% -- the only alpha colour; used for grounded shadows
if __name__=='__main__':
    import json,sys
    out=sys.argv[1]
    json.dump({'pixelScale':{'artPxToCssPx':3,'spriteSheetFilePxPerArtPx':5,'tile':16,'screenWidthArtPx':130},
      'colours':{k:'#'+v for k,v in P.items()},'shadow':'rgba(42,26,69,0.47)','outline':'#'+P['outline'],
      'light':'upper-left, low dusk sun; highlights on up/left faces, shadows fall down-right'},open(out+'/palette.json','w'),indent=1)
    md=open(out+'/palette.md','w')
    md.write('''# D2 environment: palette, light, perspective, scale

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
''')
    for k,v in P.items(): md.write(f'| {k} | #{v} | {ROLE[k]} |\n')
