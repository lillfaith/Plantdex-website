import { SupportContactLink } from '@/components/leaderboard/SupportContactLink';
import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage, LegalSection, LegalTable, OwnerGap } from '@/components/legal/LegalPage';
import { donationDestination, isDonationConfigured } from '@/lib/support';

const LOCATION_ON = process.env.NEXT_PUBLIC_WELCOME_LOCATION === 'on';
// Whether a scan carries the rounded area to the identification vendor. Off by default (the vendor's retention is unverified), and then this
// page makes no claim that location improves identification and says plainly that the area does not go with scans.
const ID_HINT_ON = process.env.NEXT_PUBLIC_ID_LOCATION_HINT === 'on';

export const metadata: Metadata = {
  title: 'Privacy',
  description:
    'What Plantdex stores, where it goes, and what it does not do. Written from the application itself.',
};

/**
 * WRITTEN FROM THE CODE, NOT FROM A TEMPLATE.
 *
 * Every factual claim below was checked against this repository on the date the page
 * states. The specific evidence, so a reviewer can re-check it rather than trust it:
 *
 *   • Tables and columns — supabase/migrations/0001_accounts.sql
 *   • Row Level Security, and the absence of any update policy — same file
 *   • Local storage keys — src/lib/{storage,sightings,reveals,research-board,player-profile}.ts
 *   • Photos — src/lib/photo-store.ts (IndexedDB) and src/lib/remote-sightings.ts (bucket)
 *   • Auth calls — src/state/AuthProvider.tsx
 *   • No cookies — `document.cookie` appears nowhere in src/
 *   • Analytics — src/lib/analytics.ts (the complete event list, and a `track()` that takes
 *     an event name and no second parameter, which is what makes "nothing attached" true),
 *     src/components/analytics/PlausibleScript.tsx (the only third-party script in the app)
 *   • Fonts are self-hosted by next/font at build time, so no font provider is contacted
 *
 * Anything that could not be established that way is an <OwnerGap>, not a sentence.
 *
 * `legal.test.ts` fails the build if the application gains a cookie, or if its analytics
 * provider stops matching the one this page names. The point of that test is that this page
 * cannot quietly go stale: the sentences below are load-bearing, not decoration.
 */
export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy"
      intro="What Plantdex stores, where it goes, and — just as importantly — what it does not do. This page was written from the application's own code rather than from a template, so it describes the software as it actually behaves."
    >
      <LegalSection id="who" heading="Who is responsible">
        <p>
          Plantdex is operated by <OwnerGap id="legal-entity" />. Questions about anything on
          this page, or a request about your own data, go to <OwnerGap id="contact-email" />.
        </p>
      </LegalSection>

      {/*
        WHO THIS IS FOR — a posture, stated, rather than a ruling this repository cannot make.

        This replaced a one-line gap ("which privacy laws apply … is [Which privacy regimes
        apply]"). The tempting answer was "US only, GDPR does not apply", and it is a claim
        nobody here can support: the app is publicly reachable and whether a regime applies
        turns on facts well past where the shop ships. Each sentence below is either
        observable (where Plantdex is operated, who it is marketed to) or a commitment
        (rights are honoured where law gives them). None of it asserts that a particular law
        does or does not reach a particular reader.

        The last paragraph is load-bearing rather than boilerplate: without it, the first two
        could be read as an attempt to contract out of a regime, which is the failure mode
        this wording exists to avoid.
      */}
      <LegalSection id="audience" heading="Who this service is intended for">
        <p>
          Plantdex is operated from the United States and is intended primarily for users in
          the United States. The service is not specifically marketed to residents of the
          European Union, United Kingdom, or other jurisdictions outside the United States.
        </p>
        <p>
          Privacy rights vary by location. Where applicable law gives you rights relating to
          your personal information, Plantdex will honor those rights as required by that law.
          You may contact us at <OwnerGap id="contact-email" /> to request access, correction,
          deletion, or other rights that apply to you.
        </p>
        <p>
          Nothing in this policy is intended to waive rights that cannot legally be waived or
          to claim that a particular privacy law does not apply where it does.
        </p>
      </LegalSection>

      <LegalSection id="without-account" heading="Using Plantdex without an account">
        <p>
          Most of Plantdex works signed out, and when you use it that way{' '}
          <strong className="text-violet-100">nothing you do leaves your device</strong>. There
          is no server call to record it, because for a signed-out visitor there is no server
          involved at all — the site is a set of static files.
        </p>
        <p>Your progress is kept in your own browser, under these keys:</p>
        <LegalTable
          rows={[
            {
              term: 'Local storage',
              detail:
                'Which plants you have discovered, learned and mastered; Field Research completions recorded before it was retired, and achievements; your sightings; which cards you have revealed for reading; the current research board; your Seed Shelf — species you identified that have no card yet, with the dates you found them; and your profile settings — a display name you choose, and which plants, frame, title and achievements you have picked for it; and, in the iOS app, your reminder settings (which kinds you want, how many a day, what time, quiet hours) with a short list of reminders already sent so none repeats. Reminders are scheduled on your device by the operating system; no reminder setting, and no device token, is sent to us.',
            },
            {
              term: 'Reminder settings',
              detail:
                'In the iPhone app: whether reminders are on, how many a day (up to three, between 10am and 7pm), and quiet hours. They are kept on this device, not on your account, so signing in or out does not change them. Reminders are scheduled by your phone itself; no server sends them, and iOS decides whether they may appear.',
            },
            {
              term: 'Guest card',
              detail:
                'The one card a signed-out player may collect from a camera identification: which card, and the day. It is kept on this device. If you later sign in, that single card is added to your account, once, and a note on the device records that it was.',
            },
            {
              term: 'Card preview flag',
              detail:
                'One word, \u201cused\u201d, remembering that this device has seen the one-time card preview offered after a signed-out plant identification. The preview adds no discovery, XP, coins or mastery.',
            },
            {
              term: 'IndexedDB',
              detail:
                'Photographs you attach to a sighting. They are held in the browser database because a single phone photo is far larger than local storage can hold.',
            },
          ]}
        />
        <p>
          Because this is browser storage, clearing your site data deletes it, and nobody —
          including us — can recover it. That is the trade-off for a version that asks you for
          nothing.
        </p>
      </LegalSection>

      <LegalSection id="with-account" heading="If you create an account">
        <p>
          Creating an account sends a confirmation link to the address you gave. You can keep
          using Plantdex while it waits, and the app tells you the link was sent; opening it
          confirms the address.
        </p>
        <p>
          An account exists so your collection follows you between devices. Creating one asks
          for an <strong className="text-violet-100">email address and a password</strong>, and
          nothing else. There is no username and no date of birth, because the application has
          no such fields. You may give yourself a display name and pick an avatar on your
          profile, but both are optional, neither is asked for at sign-up, and your profile is
          visible only to you. There are no public profiles, no followers and no feed.
        </p>
        <p>
          There is <strong className="text-violet-100">one</strong> place where other players
          can see anything of yours, and you have to ask to be in it. The{' '}
          <Link href="/leaderboard" className="underline underline-offset-2">
            Field Board
          </Link>{' '}
          lists players who joined it, and nothing joins you to it automatically. If you do
          join, signed-in players can see the display name you chose (or no name, if you chose
          none), the region you picked when joining, and counts: your points, how many species
          you have found, how many Field Journal entries qualified, and how many of those had a
          photograph. They cannot see which plants, the dates, your notes, your photographs, or
          the free-text place you may have typed into a sighting. Leaving the board removes the
          listing, and so does deleting your account.
        </p>
        <p>Signed in, these things are stored on our behalf by Supabase:</p>
        <LegalTable
          rows={[
            {
              term: 'Your email address',
              detail:
                'Held by Supabase Auth so you can sign in and reset your password. Your password is never stored in a readable form.',
            },
            {
              term: 'Collection progress',
              detail:
                'One row per fact: which plants you discovered, learned and mastered, which Field Research tasks you completed before it was retired, and which achievements you unlocked — each with the date it happened.',
            },
            {
              term: 'Sightings',
              detail:
                'The date, an optional free-text region you type yourself, optional notes, an optional growth stage, and whether it was a return visit.',
            },
            {
              term: 'Sighting photographs',
              detail:
                'Resized and re-encoded on your device before they are stored, which strips the EXIF metadata a camera writes — including any GPS coordinates. The original camera file is never stored: a photo your browser cannot re-encode is refused rather than saved as it came. What is stored goes in a private bucket, in a folder belonging to your account; it is not public, and not readable by other signed-in users.',
            },
            {
              term: 'Your Seed Shelf',
              detail:
                'One row per save: the scientific name an identifier suggested, its common name and taxonomy ids where the provider gave them, the date, the score, and a reference to the scan it came from. A shelf entry records a plant you photographed that has no Plantdex card. It is not a discovery, earns nothing, and says nothing about whether a plant is safe.',
            },
            {
              term: 'Field Board listing',
              detail:
                'Only if you join it: a row saying that you asked to be ranked, and the region you picked. It holds no score — a standing is added up at the moment the board is read, from the rows above. Leaving the board deletes the row.',
            },
            {
              term: 'Name reports',
              detail:
                'Only if you report another player\u2019s display name on the Field Board: which account reported which, the reason you picked from a list, and the day. A report holds no free text, no score and nothing about your device. Reports are readable only by the owner of this service, for review, and are never shown to the player reported. Blocking a player is stored only on your own device. Reports you made are part of your data download and are deleted with your account.',
            },
            {
              term: 'Coins',
              detail:
                'Only if you have an account: a ledger of the coins the server awarded you (the amount, the reason, the day it was for). Your balance is added up from it, never stored. Coins are virtual: they have no monetary value, cannot be bought, sold, transferred or redeemed for money or goods, and the rules for earning and using them may change. Coins are not XP and count for nothing on the Field Board. The ledger is part of your data download and is deleted with your account.',
            },
            {
              term: 'Profile settings',
              detail:
                'Only the choices you make: an optional display name, and the ids of the plants, frame, title and achievements you have picked. It holds no level, XP or counts — those are recalculated from the rows above, the same as everywhere else.',
            },
          ]}
        />
        <p>
          Your XP and level are <em>not</em> stored. They are recalculated from the rows above
          every time they are shown, which is why there is no score in the database to lose,
          leak or dispute.
        </p>
      </LegalSection>

      <LegalSection id="location" heading="Location">
        {LOCATION_ON ? (
          <div data-location-disclosure>
            <p>
              Plantdex can use your <strong className="text-violet-100">approximate location</strong>. It is optional: the
              welcome lets you set it up automatically (only then does your phone ask) or choose your area yourself, and you can
              skip the page. If you decline, or the phone cannot say, you choose your state (and, if you like, a nearby city or a town name) yourself, and the whole app
              works the same.
            </p>
            <LegalTable
              rows={[
                {
                  term: 'What is collected',
                  detail:
                    'An approximate position, rounded to one decimal of a degree (about 11 km or 7 miles) on your phone before anything is kept or sent. Never your exact position, never a series of positions, never a track. A town name you type is a label only and carries no coordinates.',
                },
                {
                  term: 'Why',
                  detail:
                    ID_HINT_ON
                      ? 'To choose your region for you, to write accurate \u201cWhile You Were Away\u201d weather notes, to match your Garden\u2019s weather and time of day, and as a hint that can improve plant identification.'
                      : 'To choose your region for you, to write accurate \u201cWhile You Were Away\u201d weather notes, and to match your Garden\u2019s weather and time of day. It is not used to identify plants.',
                },
                {
                  term: 'Where it is kept',
                  detail:
                    'On your device only, in the browser storage the app uses, under the account you are signed in to (or this device if you are signed out). It is not copied to your account on our servers.',
                },
                {
                  term: 'Where it goes',
                  detail:
                    ID_HINT_ON
                      ? 'The same rounded point is sent with a weather request to our own weather function, which asks the US National Weather Service (a public service) for the nearest station. It is sent with a scan to our own identification function, which passes it to the plant identification service we use. Only that service\u2019s plant.id option can use it; the PlantNet option ignores it. It is sent only while you have a saved area that includes a point.'
                      : 'The same rounded point is sent with a weather request to our own weather function, which asks the US National Weather Service (a public service) for the nearest station. It is sent only while you have a saved area that includes a point. It is not sent with your photographs to the plant identification service.',
                },
                {
                  term: 'How long',
                  detail:
                    ID_HINT_ON
                      ? 'Our functions do not store it. The weather cache is keyed by a grid square about 11 km across and holds sky readings with no account, device or person attached. The identification service may keep what it receives under its own terms, together with the photographs you scan. On your device it stays until you remove it.'
                      : 'Our functions do not store it. The weather cache is keyed by a grid square about 11 km across and holds sky readings with no account, device or person attached. On your device it stays until you remove it.',
                },
                {
                  term: 'Turning it off',
                  detail:
                    'In your profile, Remove next to Location deletes the saved area, and no later request carries a point. Choosing \u201cAll states\u201d does the same, and changing your state yourself stops the app updating it from your phone. You can also switch location off for Plantdex in your phone\u2019s settings. Deleting your account clears this device\u2019s copy with the rest of its local data.',
                },
                {
                  term: 'What it is not used for',
                  detail:
                    'Not for tracking, not for advertising, not sold, and not combined with anything else to follow you. If you allowed it, the app may quietly refresh the area when it opens, at most once a day, and only while the phone already allows it. It never asks again if you chose your area yourself or declined.',
                },
              ]}
            />
          </div>
        ) : (
          <>
            <p>
              Plantdex does not use your device&rsquo;s location. It never requests location
              permission, and it stores no coordinates.
            </p>
          </>
        )}
        <p>
          <strong className="text-violet-100">
            Plantdex does not upload or store camera location metadata.
          </strong>{' '}
          A phone writes GPS coordinates into a photograph whether or not you meant it to.
          Every scan or sighting photograph is re-encoded on your device first, and that
          re-encoding drops the EXIF metadata the coordinates live in. There is no exception
          for a format that cannot be re-encoded: such a photo is refused rather than kept or
          sent as it came.
        </p>
        <p>
          A sighting has a <strong className="text-violet-100">region</strong> field, but it is
          free text you type — &ldquo;the woods behind the school&rdquo;, &ldquo;north
          field&rdquo; — and the application neither interprets it nor checks it. Whatever you
          write there is what is stored, so write it as loosely as you like.
        </p>
      </LegalSection>

      <LegalSection id="not-doing" heading="What Plantdex does not do">
        <p>These are properties of the current build, not intentions:</p>
        <LegalTable
          rows={[
            {
              term: 'No cookies',
              detail:
                'The site sets none at all. Your signed-in session is kept in your browser’s local storage, not a cookie.',
            },
            {
              term: 'No advertising or session recording',
              detail:
                'No tag manager, no advertising pixel, no session recorder, no heatmap and no mouse tracking. Nothing watches what you do on a page; see “Measurement” below for the small amount that is counted.',
            },
            {
              term: 'Almost no third-party requests',
              detail:
                'Loading a page contacts our own host, the analytics script described below, and — only once you sign in — Supabase. Even the fonts are served from our own site rather than fetched from a font provider.',
            },
            {
              term: 'No selling or sharing',
              detail:
                'Your data is not sold, rented, shared with advertisers, or used to train anything.',
            },
            {
              term: 'No profiling',
              detail:
                'Nothing you do is used to build a profile of you, and no automated decisions are made about you.',
            },
          ]}
        />
        <p className="text-sm text-violet-300">
          Links to external references — the journals and university pages cited on plant pages
          — are ordinary links. Nothing is requested from those sites unless you click through.
        </p>
      </LegalSection>

      <LegalSection id="measurement" heading="Measurement">
        <p>
          We count how the site is used, so we can tell which parts of it work. That counting
          is done by <strong className="text-violet-100">Plausible Analytics</strong>, which is
          the only third-party script the site loads.
        </p>
        <p>
          Plausible <strong className="text-violet-100">sets no cookies and stores no
          identifier</strong> on your device. That is why you have never been asked to accept
          cookies here: there are none to accept. It is also why nothing below can be tied back
          to you, or to your previous visits.
        </p>
        <p>What is counted:</p>
        <LegalTable
          rows={[
            {
              term: 'Page views',
              detail:
                'Which page was opened, plus the coarse information any web request carries anyway — a rough country, a browser, a device type, and which site linked here.',
            },
            {
              term: 'A short list of actions',
              detail:
                'Opening the collection, the garden or your profile; viewing, revealing, discovering or mastering a card; passing a knowledge check; finishing a Field Research task (no longer possible); starting or completing a sign-up; signing in; and importing local progress into an account.',
            },
            {
              term: 'Nothing attached to them',
              detail:
                'Each action is counted by name and carries no attached data whatsoever. The function that records them accepts an event name and nothing else, so there is no field an address, an identifier or anything you typed could travel in — not by mistake and not by a later edit. A test fails the build if that ever stops being true.',
            },
          ]}
        />
        <p>What is deliberately never sent:</p>
        <LegalTable
          rows={[
            {
              term: 'Nothing that identifies you',
              detail:
                'No email address, no account id, no session id, no persistent identifier of any kind. A signed-in visitor and a signed-out one are indistinguishable in the analytics.',
            },
            {
              term: 'Nothing about which plant',
              detail:
                'The actions above are counted as bare totals. Where a page view already records which plant page was open, that is the ordinary page address — the same thing every web server sees — and not a record of what you personally collected.',
            },
            {
              term: 'Nothing you wrote or photographed',
              detail:
                'Sighting notes, region text and photographs are never sent to the analytics service, in whole or in part.',
            },
            {
              term: 'No location',
              detail:
                'No coordinates, and nothing derived from your device location. Analytics events are an event name and nothing else, so a position could not be attached to one.',
            },
          ]}
        />
        <p className="text-sm text-violet-300">
          Measurement is switched on by a single build-time setting. When it is off, the script
          is not loaded and nothing is sent at all — which is the state of any local copy of the
          site and of any fork.
        </p>
      </LegalSection>

      <LegalSection id="processors" heading="Who else is involved">
        <p>
          <strong className="text-violet-100">Supabase</strong> provides the database,
          authentication and file storage that accounts depend on. They hold the data described
          above on our behalf, on servers in <OwnerGap id="data-region" />.
        </p>
        {/*
          ITS OWN SENTENCE, because the answer became one.

          This used to read "Supabase publishes a data processing addendum; its status for
          Plantdex is [gap]" \u2014 a lead-in built for a short fragment. The resolved value is a
          full statement naming the document, its version, and how it takes effect, and
          jammed into that clause it read as a non-sequitur and said "data processing
          addendum" twice in one breath. The registry value is unchanged; the sentence around
          it moved.
        */}
        <p>
          <OwnerGap id="data-processing-agreement" />. Plantdex has not separately executed
          one, and under the addendum&rsquo;s own terms does not need to.
        </p>
        <p>
          <strong className="text-violet-100">GitHub Pages</strong> serves the site&rsquo;s
          files. Like any web host it necessarily sees the network requests that fetch those
          files.
        </p>
        <p>
          <strong className="text-violet-100">Plausible Analytics</strong> receives the counts
          described above, and nothing else.
        </p>
        <p>
          <strong className="text-violet-100">PlantNet</strong> identifies plants from
          photographs you choose to submit, and receives nothing else. Plantdex can be
          configured to use{' '}
          <strong className="text-violet-100">plant.id, by Kindwise</strong> for the same job
          instead; the photographs go to whichever one this deployment is set to, and to
          nothing else. Both receive an image and return names.
        </p>
        <p>
          <strong className="text-violet-100">Stripe</strong> handles payment if you buy the
          printed deck. They receive your name, delivery address, email and payment details
          directly — none of it passes through this site. Stripe is contacted only when you
          click through to checkout; browsing Plantdex, including the shop page, contacts them
          not at all.
        </p>
        {/*
          THE DONATION HOST IS NAMED ONLY IF ONE IS CONFIGURED, and the exhaustive sentence
          below bends around it for the same reason.

          A donation host is NOT a processor: this site makes no request to it, receives
          nothing back and connects nothing to an account — tapping Donate leaves the site
          exactly as tapping a POWO citation does, and those hosts are not listed either.
          Stripe is listed because an ORDER returns a name and an address to the owner.

          But the closing sentence is an EXHAUSTIVE claim, and this repository has shipped a
          page denying something configuration had switched on three times: /terms denying
          the shop, /privacy denying analytics, the landing page denying the sale. So it is
          resolved from `isDonationConfigured()` rather than written once and left — with no
          destination set there is no Donate button anywhere, and the sentence stands as it
          always did.
        */}
        {isDonationConfigured() && (
          <p>
            <strong className="text-violet-100">{donationDestination()!.name}</strong> receives
            a donation if you choose to make one, on their own pages. Nothing about a donation
            reaches this site, it is not connected to a Plantdex account, and it unlocks
            nothing — the same separation an order has.
          </p>
        )}
        <p>
          Signed out, not buying anything
          {isDonationConfigured() ? ' and not donating' : ''}, only GitHub Pages and Plausible
          are involved.
        </p>
      </LegalSection>

      <LegalSection id="plant-id" heading="If you identify a plant from a photo">
        <p>
          You do not need an account to try it. A signed-out result shows a possible match and
          may offer a one-time preview of a card. The preview is a demonstration, not a record
          of anything you found, and collecting cards still needs an account.
        </p>
        <p>
          Plant identification sends your photographs to an outside identification service —{' '}
          <strong className="text-violet-100">PlantNet</strong> or{' '}
          <strong className="text-violet-100">plant.id</strong>, depending on how this
          deployment is configured — and shows you what came back. It happens only when you
          choose to identify something, and it asks for two or three pictures of the same
          plant because that is what makes the answer worth anything.
        </p>
        <LegalTable
          rows={[
            {
              term: 'The photograph, resized and stripped',
              detail:
                'Before it leaves your device it is re-encoded, which drops its EXIF metadata — including any GPS coordinates your camera recorded. The original file is never sent: if your browser cannot re-encode the format, the scan is refused rather than sent as it came.',
            },
            {
              term: 'Nothing that identifies you',
              detail:
                'No account id, no email and no name is sent to the identification service. It receives an image and returns names; it is not told whose image it is.',
            },
            {
              term: 'A daily count, so one device cannot use up the allowance',
              detail:
                'Signed in, the counter is keyed to your account. Signed out, it is keyed to a one-way hash of your network address combined with a secret and the current date — that value cannot be turned back into an address, cannot be linked to yesterday, and is deleted within days. The address itself is never stored.',
            },
            {
              term: 'Your scan history, only if you have an account',
              detail:
                'What you photographed, what was suggested and what you confirmed. The suggested name is kept exactly as the service returned it, separately from whichever Plantdex card it turned out to qualify for — the card is not a claim about which species you saw. You can delete any of it, it is in your data export, and it is erased with your account. Signed out, no history is kept anywhere.',
            },
            {
              term: 'Both services\u2019 answers, only while we are comparing them',
              detail:
                'Choosing between two identification services honestly needs both answers to the same photographs. That comparison is off by default and runs only for a short list of accounts belonging to whoever is doing the evaluation \u2014 never a sample of the public, and never without that account being named in the configuration. It records the names and scores each service returned. No photograph, no location and nothing about your device. It is in your data export and is erased with your account.',
            },
          ]}
        />
        <p className="text-sm text-violet-300">
          An identification is a suggestion from an image. It is never a statement that a plant
          is safe to eat, drink or apply.
        </p>
      </LegalSection>

      <LegalSection id="orders" heading="If you buy a deck">
        <p>
          Checkout happens on Stripe&rsquo;s own pages, not on this site. Your card number never
          reaches Plantdex — there is no payment form here, no Stripe script on these pages and
          no key that could collect one. What we receive from Stripe afterwards is what is
          needed to pack and post an order.
        </p>
        <p>
          An order is <strong className="text-violet-100">not connected to a Plantdex
          account</strong>. Buying a deck does not create one, does not unlock anything, and
          leaves no trace in your collection — Stripe holds the order, this site holds the
          collection, and nothing joins the two. That is also why deleting your account has no
          effect on an order, and why a refund has no effect on your collection.
        </p>
        <p className="text-sm text-violet-300">
          Stripe&rsquo;s own privacy terms cover what they do with payment data, which is
          outside what this repository can describe.
        </p>
      </LegalSection>

      <LegalSection id="access" heading="Who can see your data">
        <p>
          Every table is protected by database rules that allow a signed-in person to read and
          write only their own rows, checked by the database itself on every query rather than
          by the app asking politely. Photographs are scoped the same way, to a folder named
          after your account.
        </p>
        <p>
          There is deliberately <strong className="text-violet-100">no update permission</strong>{' '}
          anywhere: rows can be created and deleted, never edited. It means a record of when you
          found something cannot be quietly rewritten afterwards — including by us.
        </p>
      </LegalSection>

      <LegalSection id="your-choices" heading="Your choices">
        <LegalTable
          rows={[
            {
              term: 'Use it without an account',
              detail:
                'The whole collection, garden, journal and research system works signed out, with nothing sent anywhere.',
            },
            {
              term: 'Delete a sighting',
              detail:
                'Any sighting can be deleted from the journal, signed in or out. Deleting one never removes progress it previously earned.',
            },
            {
              term: 'Delete your account',
              detail: (
                <>
                  On your profile page, under &ldquo;Your data&rdquo;. It removes every row
                  described above, <strong className="text-violet-100">every photograph you
                  have uploaded</strong>, and the account and email address themselves. It is
                  immediate and permanent: we keep no copy and cannot restore any of it, so you
                  are asked to type the word DELETE first.
                </>
              ),
            },
            {
              term: 'Download your data',
              detail:
                'On the same page. It produces a single JSON file containing your collection, research, achievements, every sighting and every photograph — signed out, it exports what this browser holds instead. If a very long journal of photographs exceeds what a browser can assemble into one file, the file lists by name which photographs were left out and why; nothing is dropped silently.',
            },
          ]}
        />
        <p className="text-sm text-violet-300">
          XP and level are not in the export, because they are not stored anywhere: they are
          recalculated from the records above every time they are shown.
        </p>
      </LegalSection>

      <LegalSection id="retention" heading="How long it is kept">
        <p>
          Your data stays until you delete it. Deleting your account removes it immediately —
          the rows and the photographs both, in that order, and the account itself last, so a
          failure part-way through can never leave photographs behind with no owner.
        </p>
        <p>
          Whether anything is retained in backups after that, and for how long, is{' '}
          <OwnerGap id="retention" />.
        </p>
      </LegalSection>

      <LegalSection id="children" heading="Children">
        <p>
          Plantdex is a plant identification deck, and children plausibly use it. The
          application does not ask for or verify age. The minimum age for holding an account is{' '}
          <OwnerGap id="minimum-age" />.
        </p>
      </LegalSection>

      <LegalSection id="changes" heading="Changes to this page">
        <p>
          The date at the top is the day this description was last checked against the
          application. When what Plantdex does with data changes, this page is updated in the
          same change &mdash; not afterwards.
        </p>
        <p className="text-sm text-violet-300">
          See also the <Link href="/terms" className="underline underline-offset-2 hover:text-gold-400">Terms of Use</Link>.
        </p>
      </LegalSection>
    <SupportContactLink subject="Plantdex privacy" lead="Privacy or Field Board questions:" />
    </LegalPage>
  );
}
