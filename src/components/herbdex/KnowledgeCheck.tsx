'use client';

import '@/components/scan/restore-lane2.css';
import { useCallback, useMemo, useRef, useState } from 'react';
import type { Herb } from '@/lib/types';
import { buildKnowledgeCheck, MIN_QUESTIONS } from '@/lib/knowledge-check';
import { XP_FOR_LEARNING } from '@/lib/progression';
import { useHerbdex } from '@/state/HerbdexProvider';
import Link from 'next/link';
import { assetPath } from '@/lib/asset-path';
import { PlantSprite } from '../PlantSprite';
import { CountUp } from './CountUp';
import { PixelIsland } from '../game/PixelIsland';
import { PlantdexIcon } from '../icons/PlantdexIcon';

/**
 * The card check — the second stage of mastery.
 *
 * Open-book by design. The card is on the same page and the player is encouraged to read
 * it; this is a prompt to actually look at what they own, not an exam. Getting one wrong
 * costs nothing but a retry, and the answer is shown immediately along with where on the
 * card it is printed, so a wrong answer teaches instead of punishing.
 *
 * MUST STAY MOUNTED ACROSS THE PASS. Passing the check moves the card from "discovered"
 * to "learned", which changes what the mastery track renders — so this component is
 * rendered unconditionally and hides only its trigger. Mounting it inside the
 * stage-specific branch destroys the <dialog> at the exact moment it is showing the
 * result, which is the same trap the discovery celebration falls into (see HerbDetail).
 */
export function KnowledgeCheck({
  herb,
  /** Hides the button that opens the check, without unmounting the dialog. */
  showTrigger = true,
}: {
  herb: Herb;
  showTrigger?: boolean;
}) {
  const { markLearned } = useHerbdex();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const questions = useMemo(() => buildKnowledgeCheck(herb), [herb]);

  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [xpAwarded, setXpAwarded] = useState(0);

  const restart = useCallback(() => {
    setIndex(0);
    setPicked(null);
    setScore(0);
    setFinished(false);
    setXpAwarded(0);
  }, []);

  const open = useCallback(() => {
    restart();
    dialogRef.current?.showModal();
  }, [restart]);

  const question = questions[index];
  const total = questions.length;
  const passed = finished && score === total;

  const choose = useCallback(
    (option: number) => {
      if (picked !== null || !question) return;
      setPicked(option);
      if (option === question.answerIndex) setScore((current) => current + 1);
    },
    [picked, question],
  );

  const advance = useCallback(() => {
    if (index + 1 < total) {
      setIndex(index + 1);
      setPicked(null);
      return;
    }

    setFinished(true);
    // Answering and advancing are separate clicks, so `score` already includes the last
    // answer by the time this runs.
    if (score === total) {
      const outcome = markLearned(herb);
      setXpAwarded(outcome.xpAwarded);
    }
  }, [index, total, score, markLearned, herb]);

  if (questions.length < MIN_QUESTIONS) {
    // A card that cannot produce a real check is not one the player can fail to learn.
    return showTrigger ? (
      <p className="text-xs text-violet-400">
        This card does not carry enough printed detail for a knowledge check yet.
      </p>
    ) : null;
  }

  return (
    <>
      {showTrigger && (
        <button
          type="button"
          onClick={open}
          className="d2-btn d2-btn--primary"
        >
          Take the card check
          <span className="ml-1.5 text-sm font-semibold">+{XP_FOR_LEARNING} XP</span>
        </button>
      )}

      <dialog
        ref={dialogRef}
        aria-labelledby="check-title"
        className="pd-learn"
      >
        {/* D2.3.1 (approved 70a-70c): an IVORY full screen, not a lavender modal. The sticky foot is plum, the question serif. */}
        <header className="pd-learn__head">
          <button type="button" className="pd-learn__leave" onClick={() => dialogRef.current?.close()}>
            <span aria-hidden="true">&lsaquo;</span> {finished ? 'Back to card' : 'Leave card check'}
          </button>
        </header>

        <div className="pd-learn__body">
          {!finished && question && (
            <>
              <div className="pd-learn__who">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={assetPath(herb.thumb)} alt={`${herb.commonName} card`} width={48} height={78} />
                <div className="min-w-0">
                  <p className="pd-eyebrow" style={{ color: 'var(--d2-ink-2)' }}>
                    Card {String(herb.cardNumber).padStart(2, '0')} &middot; Learn this card
                  </p>
                  <h2 id="check-title" className="pd-learn__name">
                    Card check &mdash; {herb.commonName}
                  </h2>
                  <p className="pd-learn__progress" aria-label={`Question ${index + 1} of ${total}`}>
                    <span className="tabular-nums">
                      Question {index + 1} of {total}
                    </span>
                    <span aria-hidden="true" className="pd-learn__dots">
                      {Array.from({ length: total }, (_, i) => (
                        <i key={i} data-done={i < index || undefined} data-now={i === index || undefined} />
                      ))}
                    </span>
                  </p>
                </div>
              </div>

              <p className="pd-learn__q">{question.prompt}</p>

              <ul className="pd-learn__opts">
                {question.options.map((option, optionIndex) => {
                  const isAnswer = optionIndex === question.answerIndex;
                  const isPicked = optionIndex === picked;
                  const revealed = picked !== null;
                  const state = revealed ? (isAnswer ? 'answer' : isPicked ? 'wrong' : 'other') : 'idle';
                  return (
                    <li key={option}>
                      <button
                        type="button"
                        onClick={() => choose(optionIndex)}
                        disabled={revealed}
                        data-state={state}
                        className="pd-learn__opt"
                      >
                        <span className="pd-learn__letter" aria-hidden="true">
                          {String.fromCharCode(65 + optionIndex)}
                        </span>
                        <span className="flex-1">{option}</span>
                        {state === 'answer' && (<span className="pd-learn__tag"><PlantdexIcon name="check" /> On the card</span>)}
                        {state === 'wrong' && (<span className="pd-learn__tag"><PlantdexIcon name="cross" /> Not this one</span>)}
                      </button>
                    </li>
                  );
                })}
              </ul>

              <div aria-live="polite" className="pd-learn__fb-wrap">
                {picked !== null && (
                  <div className="pd-learn__fb" data-correct={picked === question.answerIndex || undefined}>
                    <p className="pd-learn__fb-h">
                      {picked === question.answerIndex ? 'That is what the card says.' : 'Not this time.'}
                    </p>
                    <p>
                      {picked === question.answerIndex ? 'Correct! ' : ''}
                      The card prints &ldquo;{question.options[question.answerIndex]}&rdquo;.
                    </p>
                    <p className="pd-learn__where">
                      {picked === question.answerIndex ? `It's printed in ${question.where}.` : `The answer is printed in ${question.where}.`}
                    </p>
                  </div>
                )}
              </div>
            </>
          )}

          {finished && (
            <div className="pd-learn__done">
              <p className="pd-eyebrow" style={{ color: 'var(--d2-ink-2)' }}>
                Card {String(herb.cardNumber).padStart(2, '0')} &middot; {passed ? 'Learned' : 'Not yet learned'}
              </p>
              <h2 id="check-title" className="pd-learn__title">
                {passed ? `You know your ${herb.commonName} card` : 'Not quite yet'}
              </h2>
              {passed && (
                <div
                  data-testid="learn-growth"
                  className="pd-learn__grow"
                  aria-label={`${herb.commonName} grew from a sprout to growing`}
                  role="group"
                >
                  <figure>
                    <div className="relative z-10 -mb-[22%] w-[clamp(5rem,24vw,7rem)]">
                      <PlantSprite herbId={herb.id} stage="sprout" alt="" fit frozen />
                    </div>
                    <div className="w-[clamp(5.5rem,27vw,8rem)]"><PixelIsland /></div>
                    <figcaption>Before &middot; Sprout</figcaption>
                  </figure>
                  <span aria-hidden="true" className="pd-learn__dia" />
                  <figure>
                    {/* Mounted once, plays once; reduced motion removes the animation and leaves this final state. */}
                    <div className="stage-grow relative z-10 -mb-[22%] w-[clamp(8rem,40vw,12rem)]">
                      <PlantSprite herbId={herb.id} stage="growing" alt="" fit once />
                    </div>
                    <div className="w-[clamp(8rem,40vw,12rem)]"><PixelIsland /></div>
                    <figcaption data-now>Now &middot; Growing</figcaption>
                  </figure>
                </div>
              )}
              <p className="pd-learn__copy">
                {passed ? (
                  <>
                    All {total} right. Your {herb.commonName} companion has grown in the Garden. To master the card, find the
                    plant again outdoors and log a sighting.
                  </>
                ) : (
                  <>
                    {score} of {total} right. Have another read of the card &mdash; everything the check asks about is printed on
                    it &mdash; then try again.
                  </>
                )}
              </p>
              {passed && xpAwarded > 0 && <p className="pd-learn__xp tabular-nums"><CountUp from={0} to={xpAwarded} prefix="+" durationMs={500} /> XP</p>}
              <p className="pd-learn__safe">Knowing a card is not a statement that a plant is safe to use.</p>
            </div>
          )}
        </div>

        <footer className="pd-learn__foot">
          {!finished && (
            <button type="button" onClick={advance} disabled={picked === null} className="d2-btn d2-btn--primary">
              {index + 1 < total ? 'Next question' : 'See result'}
            </button>
          )}
          {finished && passed && (
            <>
              <Link href="/scan" className="d2-btn d2-btn--primary" data-learn-next="master">
                Find it again to master it
              </Link>
              <Link href="/garden" className="pd-learn__back" data-learn-garden="true">
                See it in the Garden
              </Link>
              <button type="button" className="pd-learn__back" onClick={() => dialogRef.current?.close()}>
                Back to the card
              </button>
            </>
          )}
          {finished && !passed && (
            <>
              <button type="button" onClick={restart} className="d2-btn d2-btn--primary">
                Try again
              </button>
              <button type="button" className="pd-learn__back" onClick={() => dialogRef.current?.close()}>
                Back to the card
              </button>
            </>
          )}
        </footer>
      </dialog>
    </>
  );
}
