# Volunteer Passport

Hacks of Kindness Hackathon Project.

A volunteer workspace for an AI community (MLAI) in Sydney: fair shift allocation, pre-event briefings and
recognition across events. Each volunteer carries one portable **Passport** of verified shifts, points, badges and
skills from event to event.

This is a front-end prototype. There is no backend and no API keys: state lives in `localStorage`, and all the
people in it are fictional.

## Run it

```bash
npm install
cp .env.example .env   # API base URL and the mock switch
npm run dev      # local dev server
npm run build    # tsc -b && vite build (must pass with zero type errors)
npm run preview  # serve the production build
npm run check    # type check, ESLint, Prettier, Knip (unused code and dependencies) and unit tests
npm run test     # unit tests only
```

Deploy on Vercel with the **Vite** preset (build `npm run build`, output `dist`), with the two variables from
`.env.example` set.

## Pages and addresses

Every page has its own address, so it can be linked to, refreshed and reached with the back button. Each page's code
is downloaded the first time it is visited.

| Address               | Page                                                     |
| --------------------- | -------------------------------------------------------- |
| `/sign-in`            | Sign-in screen with the demo accounts                    |
| `/`                   | Redirects to the signed-in user's home page              |
| `/volunteer`          | Choose a task and follow your shift                      |
| `/volunteer/briefing` | Briefing game                                            |
| `/volunteer/awards`   | Tier, badges and standings                               |
| `/volunteer/passport` | Passport and the share link                              |
| `/organiser`          | Coverage, criteria and the leaderboard                   |
| `/certificates/:code` | Read-only Passport snapshot, shown without the workspace |
| anything else         | Not found page                                           |

Volunteer pages need a volunteer account and the organiser page needs an organiser account. Without a session
every protected address goes to `/sign-in`, and the wrong role gets a not-authorised page. Only `/sign-in` and
`/certificates/:code` are public.

A page that fails to load or crashes shows its own error screen with a **Try again** button, and the rest of the app
keeps working. `vercel.json` sends every address to `index.html` so a refresh on a deep link works once deployed.

## Mock API

Sign-in, the event listings and the whole Volunteer page (tasks, applying, your shift, track record) go through the
typed client in `src/api`. There is no backend yet, so [Mock Service Worker](https://mswjs.io) answers those requests
in the browser from `src/mocks` and saves what changes to `localStorage`. The Organiser, Briefing game, Awards and
Passport pages still read that saved roster directly and move onto the API in later changes. Authentication is mocked
too: the demo accounts and their shared password live in `src/mocks/fixtures/accounts.ts`, and real sign-in comes
with the backend.

| Setting             | Default | What it does                                                    |
| ------------------- | ------- | --------------------------------------------------------------- |
| `VITE_API_BASE_URL` | `/api`  | Where requests are sent. Use a full URL for a real backend.     |
| `VITE_API_MOCK`     | `true`  | `true` starts the mock. `false` sends requests to the base URL. |

To switch to a real API, point `VITE_API_BASE_URL` at it and set `VITE_API_MOCK=false`. No frontend code changes. The
contract the mock implements is in [`docs/api-contract.md`](docs/api-contract.md).

## Three-minute walkthrough

The sign-in screen lists three demo accounts. Press a **Sign in as …** button to use one, and **Sign out** in the
sidebar to switch. Start from a clean slate with **Reset demo** (also in the sidebar).

| Account    | Role      | What they are for                |
| ---------- | --------- | -------------------------------- |
| Maya Patel | Volunteer | A first-timer with no shifts yet |
| Alex Chen  | Volunteer | An experienced check-in lead     |
| Priya Nair | Organiser | Sends offers and verifies shifts |

1. **Sign in as Maya Patel.** On _Choose a task_, Check-in lead is disabled with "Needs lead experience". Press
   **Select task** on _Check-in buddy_, tick the briefing box, add **Setup** to her availability and press
   **Confirm task**. _Your application_ now shows the task, her availability and "Briefing acknowledged".
2. **Sign out, then sign in as Priya Nair.** The leaderboard shows all 6 applicants, each scored out of 100 with a
   bar per criterion.
   - Drag **Reliability** to 50: Maya moves above Jordan, and the "Weights total" pill turns amber. Press
     **Restore default weights**.
   - Set the filter to **Event floor support**: Maya's role fit drops to 0. Set it back.
   - Press **Send suggested offers**: lead goes to Alex, buddy to Maya, floor to the top-ranked floor applicant
     (Aria).
3. **Sign in as Maya.** _Your shift_ shows "Why you were offered this shift" with her match score. Press
   **Play the briefing game**, answer three scenarios (a wrong answer gives coaching and another go), and finish to
   confirm the shift. Then press **Check in** (or flag **I'm running late** first).
4. **Sign in as Priya.** Tick what applies and press **Verify shift**. Points land in Maya's Passport.
5. **Sign in as Maya** and open **Awards** and **Passport.** See the tier, badges, event history, and the
   credit-card Passport. **Copy link** gives a read-only snapshot that opens without signing in.

To see the waitlist: after step 2, sign in as Maya and press **Release my spot**. Sam Nguyen, the next eligible
newcomer, is offered the buddy place automatically.

Use the **Demo event** picker in the sidebar to switch events. Each event has its own roster; the Passport is shared
across all of them. The other four applicants (Sam, Ellie, Jordan and Aria) are seeded and have no account.

## How selection works

Eligibility is a gate, not a score: **Check-in lead** needs lead experience, and **Check-in buddy** is reserved for
volunteers with zero verified shifts. Everyone who passes the gate is ranked by a match score.

Each criterion is scored 0–1 for one applicant and one task:

| Criterion          | Default weight | Score                                                                              |
| ------------------ | -------------: | ---------------------------------------------------------------------------------- |
| Reliability        |             30 | 0.65 × show-up + 0.25 × punctuality + 0.10 × (1 − release rate). No history = 0.6. |
| Experience         |             20 | min(events ÷ 5, 1)                                                                 |
| Role fit           |             20 | 0.6 if this was their chosen task (0.3 if same group) + 0.4 if they have the skill |
| Availability       |             15 | windows covered ÷ 3, × 0.5 if the main window is missing                           |
| Briefing readiness |              5 | average first-try game score ÷ 3. None = 0.5.                                      |
| Fair access        |             10 | min(days waiting ÷ 30, 1)                                                          |

**Total = Σ(score × weight) ÷ Σ weights × 100**, rounded. Because the total is normalised, no score can exceed 100
whatever the sliders are set to. Ties break by days waiting, then by name.

The same score drives every allocation path: **Send suggested offers**, the per-shift offer dropdown
("Name · 87/100 match") and the automatic replacement after a release. The reason and score are stored with the
offer and shown to the volunteer.

### Metrics behind the scores

Per volunteer, from their seeded track record plus what happens in the demo (verified shifts and released spots):
events done, hours, commitments, attended, on time, released, no-shows (committed − attended − released), show-up
rate, punctuality and average briefing game score.

### Points, tiers and badges

| Verified shift    | Points |
| ----------------- | -----: |
| Completing it     |    +20 |
| On time           |    +10 |
| Helped a newcomer |    +10 |
| Positive feedback |     +5 |

Tiers: Bronze 20, Silver 60, Gold 110. Badges: First Shift, On the Dot (two on-time shifts), Newcomer Ally,
Briefing Ace (3/3 first try).

## Code map

| File                        | What it holds                                                                                                                                                                             |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/lib/data.ts`           | Typed seed data and rules: union ID types, type guards, people, events, roles, criteria, scenarios.                                                                                       |
| `src/app/*`                 | The route table, the app shell with the sidebar, the per-route error screen and the not-found page.                                                                                       |
| `src/api/*`                 | The typed API client, one file of endpoint functions per resource, and the Zod schemas the types are inferred from.                                                                       |
| `src/mocks/*`               | Mock Service Worker handlers and the fixtures they serve. Used by the browser in development and by the tests.                                                                            |
| `src/features/events`       | The event listings card. `index.ts` is the feature's public entry.                                                                                                                        |
| `src/features/auth`         | The sign-in screen (React Hook Form with a Zod schema) and the session hooks.                                                                                                             |
| `src/features/postings`     | The posting overview and task board.                                                                                                                                                      |
| `src/features/applications` | The apply form (React Hook Form with a Zod schema) and the application card.                                                                                                              |
| `src/features/shifts`       | The shift card: release, check in and running late.                                                                                                                                       |
| `src/features/passport`     | The track record card.                                                                                                                                                                    |
| `src/shared`                | Code any feature may use: the announcer behind the live status region, and date and percent formatting.                                                                                   |
| `src/rules/*`               | The selection rules as plain functions with unit tests beside them: `metrics`, `ineligibleReason`, `criterionScores`, `matchTotal` and `compareRank`. No React and no app state.          |
| `src/lib/logic.ts`          | The `AppState` shape and the functions that read it: `profile`, `metrics`, `leaderboard`, `candidates`, `offer`, plus snapshot encode/decode. Scoring is delegated to `src/rules`.        |
| `src/lib/store.tsx`         | React context for the pages not yet on the API: the saved roster and the chosen event. `act(draft => message)` clones the roster, applies the change, saves it and announces the message. |
| `src/lib/savedState.ts`     | Reads and writes the roster in `localStorage` under a versioned key. Shared by the store and the mock API, so each sees the other's changes.                                              |
| `src/components/ui.tsx`     | Tailwind primitives: Card, Pill, Button, Toolbar, Columns, Fieldset, Option, Metric.                                                                                                      |
| `src/pages/*`               | One component per view (Volunteer, Game, Awards, Passport, Organiser) and the read-only SharedPassport.                                                                                   |
| `src/index.css`             | Tailwind v4 import, `@theme` design tokens, and the Passport card's layered gradients.                                                                                                    |

Stack: React 19, TypeScript (strict), Tailwind CSS v4 via `@tailwindcss/vite`, Vite. No other runtime dependencies.

## Notes on the demo data

- The four **Sydney event listings** (Hacks of Kindness, AI Engineer Sydney 2026, Koalas After Dark and Beyond Earth)
  are real events. Each one links to its organiser's own page, and this project is not affiliated with the
  organisers.
- Community AI Night and AI Skills Workshop are fictional MLAI events.
- Sydney Festival, Vivid Sydney and City2Surf are real Sydney events, included as **demo rosters** with a link to
  the official site. The shift times, places and roles shown for them are invented, no dates are claimed, and this
  project is not affiliated with their organisers.
- Bump the version in the storage key in `src/lib/savedState.ts` whenever `AppState` changes shape, so old saves are
  ignored rather than misread.

## Accessibility

Semantic landmarks, a skip link, navigation links that mark the current page with `aria-current`, a `role="status"` line that confirms every
action, visible focus rings, and full keyboard operation. Leaderboard bars carry an `aria-label` with their value.
