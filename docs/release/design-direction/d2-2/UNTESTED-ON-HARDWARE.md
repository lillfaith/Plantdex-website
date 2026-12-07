# D2.2: behaviour NOT tested on real hardware

Everything in D2.2 is a static HTML mockup rendered in headless Google Chrome with mobile + touch emulation. The
measurements in `mobile-verification.md` are MOCKUP measurements. Nothing below has been observed on a phone, and
none of it should be reported as verified until it is checked on real devices against the implemented app.

| Area | Why the mockup cannot answer it | What to check on hardware |
|---|---|---|
| iOS Safari software keyboard | D2.1's keyboard is a grey rectangle; Safari resizes the visual viewport, not the layout viewport, and fixed elements behave differently while it is open | sign-in, Journal note editing, search: does the action bar dock above the keyboard, does the focused field stay visible, does the nav hide |
| Safe-area insets | `--d2-safe-b` was set to 0 or 34px by hand; `env(safe-area-inset-bottom)` never ran | iPhone with home indicator, iPhone SE (no inset), landscape insets, Android gesture bar vs 3-button nav; `viewport-fit=cover` present |
| Collapsing Safari toolbar | the URL bar shrinking on scroll changes `100vh` vs `100dvh` and moves fixed bars | that the last item still clears bar + nav with the toolbar expanded and collapsed |
| Camera | no camera in mockups; capture screens are drawings | permission prompt, denial and recovery copy, torch/focus, two-to-three photo flow, HEIC refusal path |
| Haptics | not representable in HTML | whether any haptic is used on collect / reveal, and that it is optional and not the only feedback |
| Motion performance | reveal and Garden transitions are storyboards and CSS, not measured on a GPU | frame rate of the reveal on a low-end Android and an older iPhone; no jank on the light pool or particles |
| Reduced motion | only proven that the CSS media query applies in Chrome emulation | iOS "Reduce Motion" and Android "Remove animations" actually reach the page; reveal lands on its final frame |
| Text scaling | tested as 200% page zoom (195px CSS viewport), which is reflow, not Dynamic Type | iOS Dynamic Type (largest accessibility sizes), Android font scale 2.0, Safari "Page Zoom"; px-based type will not follow Dynamic Type unless the app maps it |
| Screen readers | focus order, names and `aria-current` exist in markup only | VoiceOver and TalkBack: tab names when labels are icon-only, card state announced in words, destructive confirmation order |
| Touch accuracy | target sizes measured, not tapped | the raised Scan key next to Collection and Garden at 320px; corner-bracket selection on Garden beds |
| Colour on real panels | contrast computed from hex values | OLED black crush on plum-950, outdoor glare on the ivory and lavender surfaces, Night Shift / True Tone |
| Image decoding and memory | thumbnails are local files | real card art loading on a slow network, pixel sprites staying crisp (no smoothing) at DPR 2 and 3 |
| Fonts | Fraunces and Outfit loaded from local files | FOUT/FOIT on first load, fallback metrics, Outfit at 500 vs 700 on small Android screens |
