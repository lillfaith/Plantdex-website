'use client';

import type { CSSProperties } from 'react';

import { assetPath } from '@/lib/asset-path';
import { spriteFor } from '@/lib/plant-sprites';
import { observeSprite } from '@/lib/sprite-visibility';
import { CompanionPlaceholder } from './CompanionPlaceholder';
import type { SpriteStage } from '@/lib/plant-sprites';

/**
 * A herb's animated pixel-art portrait.
 *
 * The sheet is one horizontal row of frames. The animation walks it with `steps()` so
 * each frame SNAPS into place — a smooth slide would look like the sprite was gliding
 * sideways, which is the opposite of a low-frame handheld idle. Combined with
 * `image-rendering: pixelated` the authored pixels stay square at any size, with no
 * blur and no anti-aliasing.
 *
 * No JavaScript runs after paint and no animation library is involved: this is one div,
 * a background image, and a keyframe. `prefers-reduced-motion` freezes it on frame 0,
 * which every sprite authors as a complete resting pose (see `globals.css`, and
 * `build_sprites.py` for why frame 0 carries that responsibility).
 *
 * Every animating (non-`frozen`) sprite registers with the page's single shared observer
 * (`sprite-visibility.ts`) and so pauses while offscreen or while the tab is hidden.
 *
 * All 45 cards have an authored portrait at all three growth stages. It still renders
 * nothing for an id with no sprite, so pages can mount it unconditionally without
 * guarding.
 */
export function PlantSprite({
  herbId,
  alt,
  stage = 'flowering',
  scale = 1,
  frozen = false,
  fit = false,
  once = false,
  onAnimationEnd,
  className = '',
  style,
}: {
  herbId: string;
  /** Describes the plant, not the animation — screen readers gain nothing from "bouncing". */
  alt: string;
  /** Growth stage. Every species has its own art for each — see `plant-sprites.ts`. */
  stage?: SpriteStage;
  /** Multiplier on the sheet's own size. Keep to whole or half steps to stay crisp. */
  scale?: number;
  /**
   * Hold frame 0 instead of playing. Frame 0 is authored as a complete resting pose — the
   * same guarantee `prefers-reduced-motion` depends on — which is what makes it usable as
   * the still botanical shadow inside a locked card.
   */
  frozen?: boolean;
  /**
   * Fill the width of whatever contains it, keeping the frame's aspect ratio, instead of
   * rendering at a multiple of the authored pixel size.
   *
   * Works with or without `frozen`: the fitted sprite animates through
   * `plant-sprite-play-fit`, which walks the sheet in percentages rather than pixels, so a
   * responsive sprite is no longer forced to hold frame 0. That is what lets a row of
   * creatures shrink to fit four across a phone and still perform.
   */
  fit?: boolean;
  /**
   * Walk the sheet ONCE and stop on the resting frame, instead of looping.
   *
   * Reuses the idle's own keyframes and `steps()` class — see `.plant-sprite-once` in
   * globals.css. Ignored when `frozen`, because a sprite told both to hold frame 0 and to
   * play once has been given two orders and holding is the safer one to obey.
   *
   * It carries no timing of its own: the caller decides WHEN a pass starts, and the pass
   * itself is the same length the loop's would be.
   */
  once?: boolean;
  /**
   * Fired when a `once` pass finishes. The caller uses it to put the sprite back to rest;
   * it is the only signal that a one-shot is over, because the animation carries no
   * duration the caller knows — each species sets its own from its frame count and fps.
   */
  onAnimationEnd?: () => void;
  className?: string;
  /**
   * Extra style, merged over the sizing this component computes.
   *
   * The avatar badge uses it to carry a `transform` that frames the plant rather than its
   * canvas (see `contentFit`). Deliberately merged LAST and deliberately not a `transform`
   * prop of its own: the geometry belongs to the caller that knows what frame the sprite is
   * going into, and this component stays a renderer.
   */
  style?: CSSProperties;
}) {
  const sprite = spriteFor(herbId, stage);
  if (!sprite) return <CompanionPlaceholder alt={alt || 'Companion coming soon'} className={className} />;

  const width = sprite.frameWidth * scale;
  const height = sprite.frameHeight * scale;

  /*
   * Only when there is a still to use: a stage whose art predates this field falls back to
   * the sheet and holds frame 0 exactly as it did, rather than rendering nothing.
   */
  const still = frozen && Boolean(sprite.still);

  return (
    <div
      ref={frozen ? undefined : observeSprite}
      role="img"
      aria-label={alt}
      onAnimationEnd={onAnimationEnd}
      className={`plant-sprite plant-sprite-${sprite.frames}${fit ? ' plant-sprite-fit' : ''}${
        frozen ? ' plant-sprite-frozen' : once ? ' plant-sprite-once' : ''
      } ${className}`}
      style={{
        /*
         * A FROZEN SPRITE LOADS ONE FRAME, NOT THE WHOLE SHEET.
         *
         * Pixel art compresses so well that the sheets looked free: all 54 adult sheets are
         * ~254 KB on disk. Decoded they are 70 MB of RGBA, because the browser holds the
         * entire bitmap however little of it is on screen — one sheet is 3680x160, or 2.3 MB
         * resident, to show a 170px square. The signed-out collection is 54 face-down tiles,
         * every one a frozen sprite showing frame 0, and it was pulling all 54 sheets.
         *
         * `still` is that one frame, written by the same generator from the same bytes. It
         * is what `frozen` means, so the two travel together and no caller has to remember.
         * Anything that animates — the locked card page, the garden, the hero — still takes
         * the sheet, unchanged.
         *
         * This is invisible to a bytes-on-the-wire audit, which is why it survived the last
         * performance pass: the network panel shows 254 KB and says nothing is wrong.
         */
        ...(fit
          ? {
              width: '100%',
              aspectRatio: `${sprite.frameWidth} / ${sprite.frameHeight}`,
              // A percentage background-size measures against the element, so the sheet
              // scales with the box: `frames × 100%` puts exactly one frame in view.
              backgroundSize: still ? '100% 100%' : `${sprite.frames * 100}% 100%`,
              // How far the percentage walk travels. See `plant-sprite-play-fit`: 100% is
              // the LAST frame rather than one past it, so the range has to overshoot by
              // frames/(frames-1) for every step to land on a whole frame.
              ['--sprite-travel' as string]: `${(sprite.frames / (sprite.frames - 1)) * 100}%`,
            }
          : {
              width,
              height,
              // The sheet is `frames` wide; height auto-scales with it.
              backgroundSize: still ? `${width}px ${height}px` : `${width * sprite.frames}px ${height}px`,
            }),
        // `?v=` is the asset's content hash — see `PlantSpriteEntry.version`. The still
        // carries its own, so a redrawn sprite busts both and they cannot disagree.
        backgroundImage: still
          ? `url(${assetPath(sprite.still!)}?v=${sprite.stillVersion})`
          : `url(${assetPath(sprite.src)}?v=${sprite.version})`,
        // Custom properties rather than literals so one keyframe serves every sprite.
        // `steps()` is the one thing that cannot read a variable, hence the class above.
        ['--sprite-sheet-width' as string]: `${width * sprite.frames}px`,
        ['--sprite-duration' as string]: `${sprite.frames / sprite.fps}s`,
        ...style,
      }}
    />
  );
}
