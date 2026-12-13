'use client';

import { isFileSuspect } from '@/lib/screen-signal-browser';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ScanSteps } from './ScanSteps';
import { ACCEPT_ATTRIBUTE } from '@/lib/photo-input';
import { PlantdexIcon } from '../icons/PlantdexIcon';
import { isCameraCaptureEnabled } from '@/lib/scan-capture';
import { CameraCapturePanel } from './CameraCapturePanel';
import { IDENTIFY_ONLY_LABEL, captureCounter, captureInstruction, isIdentifyOnly, modeFor, slotRequired } from '@/lib/scan-stage';
import { ADD_ANGLE, LIBRARY_PATH } from '@/lib/scan-first-find';
import { type ObservationPhoto } from '@/lib/scans';
import { loadNativeCameraDeps, nativeCaptureEnabled, pickLibraryWithNativePicker, NATIVE_DEBUG_ON } from '@/lib/native-wrapper/native-camera';

/**
 * TWO TO THREE PHOTOGRAPHS OF ONE INDIVIDUAL PLANT.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * WHY MORE THAN ONE. Both providers take a set of images and treat them as a single plant;
 * PlantNet additionally wants to know which organ each one shows. A whole-plant shot and a
 * leaf close-up answer different questions about the same specimen, and together they narrow
 * an identification far more than either does alone. The count is therefore part of the
 * method rather than a preference about forms.
 *
 * THE SLOTS ARE NAMED, NOT NUMBERED, because the name is the instruction. "Photo 2" tells
 * somebody standing in front of a plant nothing; "Leaf + stem" tells them what to point the
 * camera at, which is the only thing that improves the answer. The prose under each was
 * shortened to one line for the same reason the names exist: it is read standing up, outdoors,
 * on a phone, and a sentence that has to be parsed is a sentence that gets skipped.
 *
 * THE THIRD IS OPTIONAL AND SAYS SO. A flower, fruit or bark shot is the single most useful
 * addition when the plant has one — and many plants, in many seasons, have none of them.
 * Requiring it would block real finds for a feature that does not exist that week.
 *
 * ONE SCAN, NOT THREE. All three photographs are one observation and cost one identification.
 * ─────────────────────────────────────────────────────────────────────────────
 */

interface Slot {
  readonly key: string;
  readonly label: string;
  readonly instruction: string;
  readonly organ: ObservationPhoto['organ'];
  readonly required: boolean;
}

const SLOTS: readonly Slot[] = [
  {
    key: 'whole',
    label: 'Whole plant',
    instruction: 'Step back. Show its overall shape and how it grows.',
    organ: 'habit',
    required: true,
  },
  {
    key: 'close',
    label: 'Leaf + stem',
    instruction:
      'Get close and fill the frame with one leaf and where it joins the stem. Other '
      + 'plants in the shot will confuse the result.',
    organ: 'leaf',
    required: true,
  },
  {
    key: 'feature',
    label: 'Detail',
    instruction: 'A flower, fruit or the most distinctive feature you can find.',
    // `auto` rather than a guess: this slot is deliberately whatever the plant offers, and
    // naming one organ here would mislabel every other thing somebody legitimately shoots.
    organ: 'auto',
    required: false,
  },
];

interface Held {
  readonly file: File;
  readonly url: string;
  readonly source: 'camera' | 'import';
  readonly suspect?: boolean;
}

/** Cheap identity, at pick time. Catches the real case: the same file chosen twice. */
const fingerprint = (file: File): string => `${file.name}:${file.size}:${file.lastModified}`;

/** A recognisable camera, drawn as a chunky pixel-ish glyph so it reads as an action before any label is read. */
function CameraGlyph({ large }: { large: boolean }) {
  const size = large ? 56 : 32;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="photo-glyph" shapeRendering="crispEdges">
      <path d="M8 5h8l1.5 2H21v12H3V7h3.5L8 5Z" fill="currentColor" opacity="0.14" />
      <path d="M8 5h8l1.5 2H21v12H3V7h3.5L8 5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="miter" />
      <circle cx="12" cy="13" r="3.6" stroke="currentColor" strokeWidth="1.8" />
      <rect x="17.5" y="9" width="1.8" height="1.8" fill="currentColor" />
    </svg>
  );
}

export function ObservationPhotos({
  onChange,
  disabled = false,
  scope = null,
  onCameraOpen,
  footer,
}: {
  onChange: (photos: ObservationPhoto[]) => void;
  disabled?: boolean;
  /** Account id for the remembered camera decline; null signed out. */
  scope?: string | null;
  /** Called when the live-camera screen opens (the capture session is opened then). */
  onCameraOpen?: () => void;
  /** Rendered directly under the primary camera panel, attached to it (the XP bar and the daily limit). */
  footer?: ReactNode;
}) {
  /*
   * LIVE CAMERA PREVIEW, OFF BY DEFAULT. `cameraOn` is a build-time literal, so with the flag off
   * none of the capture UI is reachable and the slots behave exactly as before (the OS camera
   * hand-off via `capture="environment"`, or the library).
   */
  const cameraOn = isCameraCaptureEnabled();
  const [capturingSlot, setCapturingSlot] = useState<string | null>(null);
  const [held, setHeld] = useState<Record<string, Held | undefined>>({});
  const [duplicate, setDuplicate] = useState<string | null>(null);
  const [duplicateKey, setDuplicateKey] = useState<string | null>(null);
  const [anglesOpen, setAnglesOpen] = useState(false);
  const inputs = useRef<Record<string, HTMLInputElement | null>>({});

  /*
   * Object URLs are revoked when the slot stops showing them. They cost no decode and no
   * round trip, which is why the photograph is on screen before any work starts — but each
   * one is a live handle and leaving them behind leaks for the life of the page.
   */
  useEffect(() => {
    return () => {
      for (const one of Object.values(held)) if (one) URL.revokeObjectURL(one.url);
    };
    // Intentionally on unmount only; `replace` revokes the URL it is displacing itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const publish = useCallback(
    (next: Record<string, Held | undefined>) => {
      const photos = SLOTS.flatMap((slot) => {
        const one = next[slot.key];
        return one ? [{ file: one.file, organ: slot.organ, source: cameraOn ? one.source : undefined, suspect: cameraOn && one.source === 'camera' ? one.suspect : undefined }] : [];
      });
      onChange(photos);
    },
    [onChange, cameraOn],
  );

  const put = useCallback(
    (slot: Slot, file: File | undefined, source: 'camera' | 'import' = 'import') => {
      setHeld((current) => {
        const previous = current[slot.key];
        if (previous) URL.revokeObjectURL(previous.url);
        const next = { ...current };
        if (file) {
          next[slot.key] = { file, url: URL.createObjectURL(file), source };
        } else {
          delete next[slot.key];
        }
        /*
         * A WARNING, NEVER A BLOCK. Two shots of one leaf a second apart are different files
         * and legitimately similar; only an exact re-pick is detectable cheaply, and even that
         * is sometimes deliberate. Refusing would cost real observations to prevent a mistake
         * the player can see for themselves in the previews.
         */
        const seen = new Map<string, string>();
        let later: string | null = null;
        for (const slotItem of SLOTS) {
          const one = next[slotItem.key];
          if (!one) continue;
          const mark = fingerprint(one.file);
          if (seen.has(mark)) later = slotItem.key;
          else seen.set(mark, slotItem.key);
        }
        setDuplicate(later ? 'Two of these look like the same photo. Remove one, or replace it with a different angle.' : null);
        setDuplicateKey(later);
        publish(next);
        return next;
      });
      // ADVISORY, OFF THE HOT PATH: the photograph is already held and published; a suspicious result
      // republishes it flagged. A failure leaves it unflagged. See src/lib/screen-signal.ts.
      if (file && source === 'camera') {
        void isFileSuspect(file).then((suspect) => {
          if (!suspect) return;
          setHeld((current) => {
            const one = current[slot.key];
            if (!one || one.file !== file) return current;
            const next = { ...current, [slot.key]: { ...one, suspect: true } };
            queueMicrotask(() => publish(next));
            return next;
          });
        });
      }
    },
    [publish],
  );

  const count = SLOTS.filter((slot) => held[slot.key]).length;
  /** The focused review stage: something is held and the live camera path is on. */
  const reviewing = cameraOn && count > 0;
  const clearAll = () => {
    setHeld((current) => {
      for (const one of Object.values(current)) if (one) URL.revokeObjectURL(one.url);
      return {};
    });
    setDuplicate(null);
    setDuplicateKey(null);
    setCapturingSlot(null);
    setAnglesOpen(false);
    onChange([]);
  };
  /*
   * THE FLOOR FOLLOWS THE CHANNEL. Every photograph from the in-app camera is a collect
   * observation, which needs ONE; add a library photo and it is a lookup, which keeps two.
   * Extra angles on a collect are optional and help accuracy only - never proof of presence.
   */
  const heldPhotos = Object.values(held).flatMap((one) => (one ? [{ source: one.source }] : []));
  /* ONE SOURCE OF TRUTH: the mode, the floor and the ceiling come from scan-stage.ts, which reads the same constants the request builder and the function use. */
  const mode = modeFor(cameraOn, heldPhotos);
  const isRequired = (slot: (typeof SLOTS)[number]): boolean => slotRequired(mode, SLOTS.indexOf(slot));
  const readsOptional = (slot: (typeof SLOTS)[number]): boolean => !isRequired(slot);

  const firstEmpty = SLOTS.find((slot) => !held[slot.key]);
  /* PROGRESSIVE DISCLOSURE (camera on): one required whole-plant shot first; the optional angles appear after the first shot or on request. Hidden slots stay mounted so their inputs and state survive. */
  const showAngles = !cameraOn || count > 0 || anglesOpen;
  /* With the live camera on, an EMPTY extra slot stays mounted but out of sight once a photo is held: the add-angle pill inside the preview is the way to fill it. */
  const slotHidden = (index: number): boolean => index > 0 && (!showAngles || (cameraOn && !held[SLOTS[index]!.key]));

  const identifyBadge = isIdentifyOnly(mode) && (
    <span data-identify-only="true" className="pd-badge mr-2 !min-h-0 !px-2 !py-0.5 !text-[0.72rem]">
      {IDENTIFY_ONLY_LABEL}
    </span>
  );

  return (
    <div className="space-y-3">
      {/*
        THE ONE SENTENCE THAT MAKES THE SET MEAN ANYTHING. Both providers blend the images
        into a single answer, so photographs of two different plants produce a confident
        result about neither. It sits above the slots because it governs all of them.
      */}
      {reviewing ? (
        <div data-review-header="true" className="flex items-start justify-between gap-3" data-capture-mode={mode}>
          <div className="min-w-0">
            <h2 className="font-display text-xl leading-tight font-extrabold text-violet-50">Your discovery</h2>
            <p className="mt-0.5 text-xs leading-snug font-semibold text-violet-200">
              {identifyBadge}
              One photo is enough. Extra angles are optional.
            </p>
          </div>
          <button
            type="button"
            onClick={clearAll}
            disabled={disabled}
            aria-label="Cancel and discard these photos"
            data-scan-cancel="true"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-violet-500/70 text-lg font-extrabold text-violet-100 hover:bg-violet-600/30 disabled:opacity-60"
          >
            <span aria-hidden="true">&times;</span>
          </button>
        </div>
      ) : (
      <p className={`${count === 0 ? 'sr-only' : 'flex'} items-center gap-3 holo-border rounded-full px-4 py-2.5 text-sm leading-snug text-violet-100`} data-capture-mode={mode}>
        <span aria-hidden="true" className="shrink-0 text-2xl text-violet-300">
          <PlantdexIcon name="scan" />
        </span>
        <span>
          {identifyBadge}
          {captureInstruction(mode)}
        </span>
      </p>
      )}

      <ol className="grid grid-cols-2 gap-3">
        {SLOTS.map((slot, index) => {
          const one = held[slot.key];
          const active = !one && firstEmpty?.key === slot.key;
          return (
            <li key={slot.key} hidden={slotHidden(index)} className={`${slotHidden(index) ? 'hidden' : 'flex'} flex-col items-center ${index === 0 ? 'col-span-2' : ''}`}>
              <div className={`relative w-full ${index === 0 ? 'z-[1]' : ''} ${reviewing && index === 0 ? 'pd-px-corners' : ''}`}>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    if (!cameraOn) return inputs.current[slot.key]?.click();
                    setCapturingSlot(slot.key);
                    onCameraOpen?.();
                  }}
                  aria-label={`${one ? 'Replace' : 'Add'} photo: ${slot.label}. ${slot.instruction}`}
                  data-slot-role={index === 0 ? 'primary' : 'optional'}
                  data-held={one ? 'true' : 'false'}
                  className={`photo-slot relative block w-full overflow-hidden transition-colors disabled:opacity-60 ${
                    index === 0 ? (reviewing ? 'h-[min(34dvh,17rem)]' : 'min-h-[9.5rem] sm:min-h-[11rem]') : reviewing ? 'aspect-[16/10]' : 'aspect-[4/3]'
                  } ${active ? 'photo-slot-next' : ''}`}
                >
                  {one ? (
                    <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={one.url} alt="" className={`w-full object-cover ${index === 0 ? (reviewing ? 'h-full' : 'h-[9.5rem] sm:h-[11rem]') : 'h-full'}`} />
                    {reviewing && (
                      <span aria-hidden="true" className="absolute right-2 bottom-2 rounded-full bg-plum-950/85 px-2.5 py-1 text-[0.72rem] font-extrabold text-violet-50">
                        Retake
                      </span>
                    )}
                    </>
                  ) : (
                    <span aria-hidden="true" className="photo-slot-empty flex h-full w-full flex-col items-center justify-center gap-1.5 px-3 text-center">
                      {index === 0 ? (
                        <span className="scan-viewfinder">
                          <CameraGlyph large />
                        </span>
                      ) : (
                        <CameraGlyph large={false} />
                      )}
                      {index === 0 ? (
                        <>
                          <span className="text-base font-extrabold">{cameraOn ? 'Take a photo' : 'Add a photo'}</span>
                          <span className="text-xs font-semibold">Fit one whole plant in the frame.</span>
                        </>
                      ) : (
                        <span className="text-xs font-bold">Add photo</span>
                      )}
                    </span>
                  )}
                </button>
                {one && (
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => put(slot, undefined)}
                    aria-label={`Remove photo: ${slot.label}`}
                    className="absolute -top-2 -right-2 flex h-11 w-11 items-start justify-end"
                  >
                    <span
                      aria-hidden="true"
                      className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-plum-950 bg-violet-200 text-xs font-extrabold text-plum-900"
                    >
                      &times;
                    </span>
                  </button>
                )}
                {one && index === 0 && (
                  <span className="pointer-events-none absolute top-2 left-2 z-10">
                    <ScanSteps stage="capture" overlay />
                  </span>
                )}
                {one && index === 0 && cameraOn && firstEmpty && (
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      setCapturingSlot(firstEmpty.key);
                      onCameraOpen?.();
                    }}
                    data-scan-add-angle="true"
                    className="absolute bottom-2 left-2 z-10 inline-flex min-h-11 items-center rounded-full border border-violet-300/70 bg-plum-950/85 px-4 text-sm font-extrabold text-violet-50 hover:bg-plum-900 disabled:opacity-60"
                  >
                    + {ADD_ANGLE}
                  </button>
                )}
              </div>
              {index === 0 && footer}
              <p className={`mt-2 items-center gap-1.5 text-center text-xs leading-tight font-bold text-violet-100 ${index === 0 ? 'sr-only' : 'flex'}`}>
                <span
                  aria-hidden="true"
                  className={`inline-block h-2.5 w-2.5 shrink-0 border-2 ${
                    one ? 'border-gold-400 bg-gold-400' : 'border-violet-400'
                  }`}
                />
                {slot.label}
              </p>
              {readsOptional(slot) && (
                <p className="pd-badge mt-1 !min-h-0 !px-2 !py-0.5 !text-[0.72rem]">optional</p>
              )}
              <input
                ref={(node) => {
                  inputs.current[slot.key] = node;
                }}
                type="file"
                accept={ACCEPT_ATTRIBUTE}
                // With the live camera on, the input is the LIBRARY path (no `capture`), which
                // is what a fallback or an import means: identification only.
                capture={cameraOn ? undefined : 'environment'}
                className="sr-only"
                tabIndex={-1}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  // Reset first, or picking the same file twice never fires a change event.
                  event.target.value = '';
                  if (file) put(slot, file);
                }}
              />
              <span className="sr-only">
                {index + 1}. {readsOptional(slot) ? 'Optional' : 'Required'}. {slot.instruction}
              </span>
            </li>
          );
        })}
      </ol>

      {cameraOn && (
        <div className="scan-rows">
          {/* A DISTINCT PATH, never a collect one: a library photo is source 'import', which `channelForPhotos` reads as a lookup. */}
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              setCapturingSlot(null); // switching to the library clears any camera panel and its notice
              const target = firstEmpty ?? SLOTS[0]!;
              const fallback = () => inputs.current[target.key]?.click();
              if (!nativeCaptureEnabled()) return fallback();
              // Native: CameraSource.Photos, tagged `import` so the set can never collect.
              void (async () => {
                const deps = await loadNativeCameraDeps();
                const picked = deps ? await pickLibraryWithNativePicker(deps) : ({ kind: 'unavailable' } as const);
                if (picked.kind === 'photo') {
                  put(target, new File([picked.image.blob], `library-${Date.now()}.${picked.image.extension}`, { type: picked.image.contentType }), 'import');
                } else if (picked.kind === 'unavailable') fallback();
                else if (picked.kind === 'failed' && NATIVE_DEBUG_ON) window.alert(`DIAGNOSTIC: ${picked.detail ?? 'no detail'}`);
              })();
            }}
            data-scan-library="true"
            className="scan-row w-full disabled:opacity-60"
          >
            {LIBRARY_PATH.label}
          </button>
        </div>
      )}

      {cameraOn &&
        capturingSlot &&
        (() => {
          const slot = SLOTS.find((one) => one.key === capturingSlot);
          if (!slot) return null;
          return (
            <CameraCapturePanel
              slotLabel={slot.label}
              scope={scope}
              onCaptured={(file) => {
                // The photograph is handed on NOW; the panel stays mounted only for the
                // shutter response and then reports `onShutterDone`.
                put(slot, file, 'camera');
              }}
              onShutterDone={() => setCapturingSlot(null)}
              onUseLibrary={() => {
                setCapturingSlot(null);
                inputs.current[slot.key]?.click();
              }}
              onCancel={() => setCapturingSlot(null)}
            />
          );
        })()}

      {duplicate && (
        <p className="flex flex-wrap items-center gap-2 text-sm text-stat-temp" data-duplicate-warning="true">
          {duplicate}
          {duplicateKey && (
            <button
              type="button"
              onClick={() => put(SLOTS.find((one) => one.key === duplicateKey)!, undefined)}
              className="min-h-11 rounded-full border border-violet-500 px-4 text-sm font-bold text-violet-100"
            >
              Remove the copy
            </button>
          )}
        </p>
      )}

      <p className="text-center text-xs font-semibold text-violet-300" aria-live="polite" data-scan-counter="true">
        {captureCounter(mode, count)}
      </p>
    </div>
  );
}
