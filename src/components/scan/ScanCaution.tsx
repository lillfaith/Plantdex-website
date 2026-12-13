/**
 * THE CAUTION THAT NEVER MOVES.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * IT IS RENDERED UNCONDITIONALLY, AND IT MUST STAY THAT WAY.
 *
 * A caution that appears only for weak matches teaches exactly the wrong lesson: that a high
 * number means permission. The dangerous screen is not the uncertain one — a player reading
 * "we are not sure" behaves carefully. It is the 97% one, which reads as an answer.
 *
 * So this takes no confidence, no score, and no band. There is nothing to pass it that could
 * make it quieter, which is why it is a component with no props rather than a string with an
 * `if` in front of it. `plant-id-safety.test.ts` fails the build if the scan flow ever gates
 * a caution on a score.
 *
 * The wording separates the two things people collapse: recognising a plant, and knowing
 * what may be done with it. A photograph can support the first. Nothing here supports the
 * second, at any confidence, ever.
 * ─────────────────────────────────────────────────────────────────────────────
 */
export function ScanCaution() {
  return (
    <aside
      // `note`, not `alert`: it is present from the moment the screen renders rather than
      // announced on a change, and an alert role here would interrupt on every result.
      role="note"
      className="scan-caution rounded-xl p-4 text-center"
    >
      <p className="text-[0.72rem] font-bold tracking-[0.1em] text-gold-300 uppercase">
        Identification tools can make mistakes
      </p>
      <p className="fine-print mt-2 leading-relaxed text-violet-100">
        A photo can suggest which plant this might be. It is <strong>not</strong> confirmation.
      </p>
      <details className="scan-caution__full mt-1">
        <summary className="min-h-11 cursor-pointer py-2.5 text-sm font-bold text-violet-100 underline underline-offset-2">Read the full caution</summary>
        <p className="fine-print leading-relaxed text-violet-100">
          It says nothing about whether the plant can be eaten, drunk, applied or handled without harm. Check it against the card and a second
          source, and never consume or apply a wild plant on a phone&rsquo;s identification.
        </p>
      </details>
      <a href="/safety/" className="inline-flex min-h-11 items-center text-sm font-bold text-gold-300 underline underline-offset-2" data-caution-safety-link>
        Herbal Safety &rarr;
      </a>
    </aside>
  );
}
