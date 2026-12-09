# Legal text requiring professional legal review

Everything below is drafted copy, not legal advice, and must be reviewed by a qualified lawyer before launch.

- First-scan agreement: `src/lib/scan-agreement.ts` (`AGREEMENT_COPY`, all six sections, checkbox wording).
  Placeholder clause: "Virtual currency (coins now exist; agreement v2 describes them as virtual, no value, not transferable)" states none is live; it must be replaced by real rules before any
  currency exists, and `AGREEMENT_VERSION` must be bumped then so everybody is asked again.
- Acceptance record: local only today; the server column proposal is `docs/release/sql/0022_agreement_acceptance.proposed.sql`.
- Existing pages the agreement links to: `/terms`, `/privacy`, `/safety`, `/terms-of-sale`.
- Discovery-integrity wording ("not proof of outdoor presence", suspicious-photo messages): `src/lib/screen-signal-copy.ts` once added.
