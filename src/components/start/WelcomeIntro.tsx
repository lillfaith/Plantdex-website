'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/state/AuthProvider';
import { useHerbdex } from '@/state/HerbdexProvider';
import {
  ANONYMOUS_SCOPE,
  honourWelcomeCancel,
  markWelcomeSeen,
  readWelcomeDebugLog,
  WELCOME_DEBUG_ON,
  WELCOME_STORAGE_KEY,
  welcomeBlocker,
  welcomeDebugLog,
  shouldShowWelcome,
  useWelcomeSeen,
  welcomeLanding,
  welcomeSeen,
} from '@/lib/first-run';
import { TOUR_EVENT } from '@/lib/welcome-tour';
import { startWalkthrough, useWalkthroughDone } from '@/lib/walkthrough';
import { ACTIVE_SCENES as SCENES } from './WelcomeScenes';

/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * THE FIRST SCREEN A NEW PLAYER EVER SEES.
 *
 * A short tour of seven pages (see `WelcomeScenes`), all skippable, ending on the first objective
 * and what it pays. A first-time player sees ALL of them: an earlier build (800e58e8) collapsed the
 * first run to one page and kept the tour for "Take the tour" only, which is why it felt missing. It can also be opened on purpose through `welcome-tour.ts`, which touches
 * no flag. It is the beginning of a collecting game, so it opens with a creature
 * and a promise rather than a form.
 *
 * ───────────────────────────────────────────────────────────────────────────────
 * IT LIVES IN THE APP SHELL, NOT ON /start, AND THAT IS A HARD CONSTRAINT RATHER THAN A
 * PREFERENCE.
 *
 * `/start` is a printed QR target. `entry-point.ts` names five trust levels that must never
 * collapse, and a generic printed code sits at the first of them: it is a public string
 * readable off a photograph of the box, so it can establish that somebody saw a code and
 * nothing else. That guarantee is structural — the route is a server component of links that
 * imports no store, no reducer and no progression module, and `entry-point.test.ts` reads its
 * source and fails if one appears.
 *
 * The welcome has to read the collection to know whether this player is new, so putting it
 * there would mean threading state into the one route whose whole value is having none. In
 * the shell it also reaches a player who arrives at `/` rather than through a QR code, which
 * is most of them.
 * ───────────────────────────────────────────────────────────────────────────────
 *
 * IT AWARDS NOTHING. No discovery, no XP, no achievement, no frame. The rewards named in the
 * second pane are the ones the collection ALREADY pays for a first find — `first-find` and
 * the `amber-ring` frame, both pure predicates that unlock themselves the moment a real
 * discovery is recorded. This screen only tells the player they exist, which is the whole
 * reason it cannot create a duplicate of anything.
 *
 * NO NUMBER IS PRINTED FOR THE XP, deliberately. A number in a button is a promise, and this
 * repo has broken that one twice by printing a card's face value where the ledger paid
 * something else. Which plant a player finds first decides what it pays, and this screen
 * cannot know it.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

export function WelcomeIntro() {
  const { user } = useAuth();
  const { ready, discoveredCount } = useHerbdex();
  const scope = user?.id ?? ANONYMOUS_SCOPE;
  const seen = useWelcomeSeen(scope);
  const tourDone = useWalkthroughDone(scope);
  const pathname = usePathname();
  const frame = useRef<HTMLDialogElement | null>(null);
  const [index, setIndex] = useState(0);
  // An explicit "Take the tour". Independent of the first-run gate and never persisted.
  const [requested, setRequested] = useState(false);

  /**
   * SIGNING IN SEEDS THE ACCOUNT'S FLAG FROM THE DEVICE, ONCE.
   *
   * Without this the welcome reappears the moment somebody signs up: a new account is empty
   * until the local-progress import runs, and signup lands on the page that hosts that
   * import's own dialog. One-time, only ever sets an unset flag; a flag in one account's
   * scope is never readable by another. A shared device costs an introduction, not progress.
   */
  useEffect(() => {
    if (!user?.id) return;
    if (welcomeSeen(user.id)) return;
    if (!welcomeSeen(ANONYMOUS_SCOPE)) return;
    markWelcomeSeen(user.id);
  }, [user?.id]);

  useEffect(() => {
    const open = () => {
      setIndex(0);
      setRequested(true);
    };
    window.addEventListener(TOUR_EVENT, open);
    return () => window.removeEventListener(TOUR_EVENT, open);
  }, []);

  const open = requested || shouldShowWelcome({ ready, discoveredCount, seen, pathname });

  /*
   * `showModal` traps focus, uses the top layer above the fixed nav and makes Escape work.
   * The element stays mounted whatever `open` says: a <dialog> that unmounts underneath
   * itself is the bug this repo has recorded fixing twice.
   */
  // When the dialog last opened, for the launch-time cancel guard (see `honourWelcomeCancel`).
  const openedAt = useRef<number | null>(null);
  const debug = useWelcomeDebug({ ready, discoveredCount, seen, pathname, open, signedIn: !!user });

  useEffect(() => {
    const node = frame.current;
    if (!node) return;
    if (open && !node.open) {
      openedAt.current = Date.now();
      try {
        node.showModal();
        debug.note('showModal ok');
      } catch (error) {
        // A WebView that refuses `showModal` still gets the welcome, without the modal trap.
        node.setAttribute('open', '');
        debug.note(`showModal threw: ${String(error)}`);
      }
    }
    if (!open && node.open) node.close();
  }, [open, debug]);

  /*
   * THE FIRST-FRAME COVER COMES OFF HERE, AFTER THE DECISION AND NEVER BEFORE IT. The head script
   * sets `data-welcome="pending"` so the page is violet dusk, not white or Home, until this runs;
   * the dialog has been opened (or deliberately not) by the effect above in the same commit.
   * The CSS animation is the safety net if hydration never gets here.
   */
  useEffect(() => {
    if (!ready) return;
    document.documentElement.setAttribute('data-welcome', 'seen');
  }, [ready, open]);

  // Land on the new scene's heading so a screen reader announces it. Not on first paint:
  // there focus belongs on the primary button.
  useEffect(() => {
    if (index === 0) return;
    frame.current?.querySelector<HTMLElement>('#welcome-title')?.focus();
  }, [index]);

  const dismissing = useRef(false);
  function dismiss(exit: 'skip' | 'escape' | 'find' | 'explore' = 'skip') {
    // Every exit writes the flag; only the two explicit actions navigate (their own links).
    debug.note(`dismissed via ${exit}`);
    if (welcomeLanding(exit).markSeen) markWelcomeSeen(scope);
    setRequested(false);
    dismissing.current = true;
    frame.current?.close();
    dismissing.current = false;
  }

  const last = index === SCENES.length - 1;
  const Scene = SCENES[index]?.Component ?? SCENES[0]!.Component;

  return (
    <>
    <div aria-hidden="true" className="welcome-cover" />
    {debug.panel}
    <dialog
      ref={frame}
      aria-labelledby="welcome-title"
      /* `onCancel` covers Escape, so every route out writes the flag. */
      onCancel={(event) => {
        event.preventDefault();
        if (!honourWelcomeCancel(openedAt.current, Date.now())) {
          debug.note('cancel ignored (launch grace)');
          return;
        }
        dismiss('escape');
      }}
      onClose={() => {
        // Closed by something other than our own dismiss while the gate still says open (a
        // platform close request at launch): reopen it rather than lose the welcome.
        const node = frame.current;
        if (node && open && !dismissing.current && !honourWelcomeCancel(openedAt.current, Date.now())) {
          debug.note('closed by platform, reopened');
          try {
            node.showModal();
          } catch {
            node.setAttribute('open', '');
          }
        }
      }}
      className="welcome-sheet"
    >
      <span aria-hidden="true" className="welcome-woods" />
      <span aria-hidden="true" className="welcome-frame" />

      <header className="relative flex items-center justify-between px-5 pt-5">
        <ol
          aria-label={`Step ${index + 1} of ${SCENES.length}`}
          className="flex items-center gap-1.5 pl-2"
        >
          {SCENES.map((one, position) => (
            <li
              key={one.id}
              aria-current={position === index ? 'step' : undefined}
              className={`h-2 rounded-full transition-all ${
                position === index ? 'w-6 bg-gold-400' : 'w-2 bg-violet-400/60'
              }`}
            />
          ))}
        </ol>
        <button
          type="button"
          onClick={() => dismiss('skip')}
          className="tap-44 inline-flex items-center justify-center rounded px-3 text-xs font-bold tracking-[0.1em] text-violet-100 uppercase transition-colors hover:text-white focus-visible:text-white"
        >
          Skip
          <span className="sr-only"> the introduction</span>
        </button>
      </header>

      <div className="welcome-scene relative mx-auto w-full max-w-md px-5 text-center">
        <div key={index} className="welcome-scene-in">
          <Scene
            returning={discoveredCount > 0}
            onLeave={() => dismiss('find')}
            onNext={() => setIndex((one) => Math.min(SCENES.length - 1, one + 1))}
            // Close the intro first (which also records that it was seen), then hand over.
            onTour={() => {
              dismiss('skip');
              startWalkthrough();
            }}
            tourDone={tourDone}
          />
        </div>
      </div>

      {index > 0 && (
        <footer className="relative mx-auto flex w-full max-w-md items-center gap-3 px-6 pb-6">
          <button
            type="button"
            onClick={() => setIndex((one) => Math.max(0, one - 1))}
            disabled={index === 0}
            className="tap-44 rounded-full bg-plum-900/80 px-4 text-sm font-bold text-violet-100 transition-colors hover:text-white disabled:invisible"
          >
            Back
          </button>
          <button
            type="button"
            onClick={() => {
              if (last) {
                // The last page hands straight over to the guided tour ("Show me around"): close the intro (which records it was seen), then start it.
                dismiss('skip');
                startWalkthrough();
                return;
              }
              setIndex((one) => Math.min(SCENES.length - 1, one + 1));
            }}
            data-welcome-next={last ? 'tour' : 'next'}
            className="arcade-key ml-auto inline-flex min-h-12 min-w-[9.5rem] items-center justify-center rounded-full welcome-key px-8 text-sm font-bold tracking-wide uppercase transition-colors"
          >
            {last ? 'Show me around' : 'Next'}
          </button>
        </footer>
      )}
    </dialog>
    </>
  );
}

/**
 * ON-DEVICE DIAGNOSTIC, OFF IN EVERY NORMAL BUILD.
 *
 * Only when the build sets `NEXT_PUBLIC_WELCOME_DEBUG=on` (a labelled diagnostic package for a
 * physical iPhone, never a store build) does this print the welcome gate: every condition, the one
 * blocking it, the raw and normalised paths, the stored flags and a log of dialog events that
 * survives relaunches. Otherwise it renders nothing and `note` does nothing.
 */
const noSubscription = () => () => {};

function sessionKeys(browser: boolean): string {
  if (!browser) return 'n/a';
  try {
    return Object.keys(window.localStorage).some((key) => key.startsWith('sb-') && key.endsWith('-auth-token')) ? 'yes' : 'no';
  } catch {
    return 'unreadable';
  }
}

function useWelcomeDebug(state: {
  ready: boolean;
  discoveredCount: number;
  seen: boolean;
  pathname: string | null;
  open: boolean;
  signedIn: boolean;
}) {
  const [, setTick] = useState(0);
  const note = useCallback((line: string) => {
    if (!WELCOME_DEBUG_ON) return;
    welcomeDebugLog(line);
    setTick((tick) => tick + 1);
  }, []);
  const api = useMemo(() => ({ note }), [note]);
  // Client-only: rendered after mount, so the static HTML is untouched and hydration cannot differ.
  const mounted = useSyncExternalStore(noSubscription, () => true, () => false);
  if (!WELCOME_DEBUG_ON || !mounted) return { ...api, panel: null };
  const browser = typeof window !== 'undefined';
  const href = browser ? window.location.href : '';
  const raw = browser ? window.location.pathname : '';
  const cover = browser ? document.documentElement.getAttribute('data-welcome') : null;
  const flags: string[] = [];
  if (browser) {
    try {
      for (let index = 0; index < window.localStorage.length; index += 1) {
        const key = window.localStorage.key(index);
        if (key && key.startsWith(WELCOME_STORAGE_KEY)) flags.push(`${key}=${window.localStorage.getItem(key)}`);
      }
    } catch {
      flags.push('localStorage unreadable');
    }
  }
  const blocker = welcomeBlocker(state);
  const mark = (ok: boolean) => (ok ? 'ok' : 'NO');
  const lines = [
    'WELCOME DIAGNOSTIC (test build only)',
    `RESULT: ${blocker ? `BLOCKED - ${blocker}` : state.open ? 'should be OPEN' : 'gate passes'}`,
    `ready=${mark(state.ready)} empty=${mark(state.discoveredCount === 0)} notSeen=${mark(!state.seen)} home=${mark(!blocker || !blocker.startsWith('route'))}`,
    `href=${JSON.stringify(href)}`,
    `location.pathname=${JSON.stringify(raw)} usePathname=${JSON.stringify(state.pathname)}`,
    `cover=${cover} flags=${flags.length ? flags.join(' ') : 'none'}`,
    `auth: user=${state.signedIn ? 'yes' : 'no'} storedSession=${sessionKeys(browser)}`,
    ...readWelcomeDebugLog(),
  ];
  const panel = (
    <pre
      data-welcome-debug
      className="fixed top-14 left-2 z-[95] max-w-[92vw] rounded bg-black/85 p-2 text-[0.72rem] leading-snug whitespace-pre-wrap text-white"
    >
      {lines.join('\n')}
    </pre>
  );
  return { ...api, panel };
}
