# Roo Passport

Hacks of Kindness Hackathon Project.

A volunteer workspace for an AI community (MLAI) in Sydney: fair shift allocation, pre-event briefings and
recognition across events. Each volunteer carries one portable **Passport** of verified shifts, points, badges and
skills from event to event.

The frontend gets its data from the backend's API, which keeps it in PostgreSQL. There are no API keys, and all the
people in it are fictional. The frontend can also run on its own against a mock of the API: see
[Mock API](#mock-api).

## Project structure

| Folder      | What it holds                                                                                                                                  |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `frontend/` | The React app: its source, tests, configuration and `package.json`.                                                                            |
| `backend/`  | The ASP.NET Core Web API, with the business rules in C# and the PostgreSQL tables and demo data. See [`backend/README.md`](backend/README.md). |
| `docs/`     | The API contract that the backend and the frontend's mock both implement.                                                                      |

`docker-compose.yml` at the root starts PostgreSQL for the backend.

## Run the frontend

Start the database and the API first, as [`backend/README.md`](backend/README.md) describes. Then:

```bash
cd frontend
npm install
cp .env.example .env   # where the API is, and the mock switch
npm run dev      # local dev server
npm run build    # tsc -b && vite build (must pass with zero type errors)
npm run preview  # serve the production build
npm run check    # type check, ESLint, Prettier, Knip (unused code and dependencies) and unit tests
npm run test     # unit tests only
```

`npm run build` writes a static site to `frontend/dist`, with the variables from `.env.example` read at build
time. Whatever serves it must send every address to `index.html`, so a refresh on a deep link works.

## Pages and addresses

Every page has its own address, so it can be linked to, refreshed and reached with the back button. Each page's code
is downloaded the first time it is visited.

| Address                      | Page                                                                                 |
| ---------------------------- | ------------------------------------------------------------------------------------ |
| `/sign-in`                   | Sign-in screen with the demo accounts                                                |
| `/`                          | Redirects to the signed-in user's home page                                          |
| `/volunteer`                 | Choose a task and follow your shift                                                  |
| `/volunteer/briefing`        | Briefing: quiz, then the Skills Relay game                                           |
| `/volunteer/missions`        | Shift Missions: the Doors Open practice game and the organiser demo scenario         |
| `/volunteer/awards`          | Tier, badges and standings                                                           |
| `/volunteer/passport`        | Passport and the share link                                                          |
| `/organiser`                 | Coverage, criteria, the leaderboard and event metrics                                |
| `/certificates/:code`        | Read-only Passport snapshot, shown without the workspace                             |
| `/certificates/shifts/:code` | Read-only certificate for one verified shift, with the details to add it to LinkedIn |
| anything else                | Not found page                                                                       |

Volunteer pages need a volunteer account and the organiser page needs an organiser account. Without a session
every protected address goes to `/sign-in`, and the wrong role gets a not-authorised page. Only `/sign-in` and
the two `/certificates/…` pages are public.

A page that fails to load or crashes shows its own error screen with a **Try again** button, and the rest of the app
keeps working.

## Mock API

Every page gets its data through the typed client in `frontend/src/api`, and by default those requests go to the
backend. The tests, and a frontend run with `VITE_API_MOCK=true`, are answered by
[Mock Service Worker](https://mswjs.io) from `frontend/src/mocks` instead. The mock holds the same logic as the
backend (who is eligible, how applicants rank, what a verified shift is worth) and saves what changes to
`localStorage`. The frontend never reads that storage or the fixtures itself. The mock's demo accounts and their
shared password live in `frontend/src/mocks/fixtures/accounts.ts`.

| Setting                            | Default                     | What it does                                                                              |
| ---------------------------------- | --------------------------- | ----------------------------------------------------------------------------------------- |
| `VITE_API_BASE_URL`                | `http://localhost:5065/api` | Where requests are sent: the backend as `dotnet run` starts it.                           |
| `VITE_API_MOCK`                    | `false`                     | `false` sends requests to the base URL. `true` starts the mock.                           |
| `VITE_SITE_URL`                    | empty                       | Optional. The site's public address, used for the link preview image.                     |
| `VITE_LINKEDIN_ADD_TO_PROFILE_URL` | empty                       | Optional. The issuing organisation's LinkedIn Add to Profile link, shown on certificates. |

To run the frontend with no backend, set `VITE_API_MOCK=true` and `VITE_API_BASE_URL=/api` in `frontend/.env` and
restart `npm run dev`. No frontend code changes either way. The contract both sides implement is in
[`docs/api-contract.md`](docs/api-contract.md).

The two differ in one way a user can see. **Reset demo** on the backend gives every posting a new id, where the mock
keeps the same ones.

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
   **Accept and start the briefing**, answer the three quiz questions (a wrong answer gives coaching and another go), and finish to
   confirm the shift. Press **Open event pass** to see the
   QR pass on the Passport page (it can be downloaded as an image) and note the pass code.
4. **Sign in as Priya.** Under **Scan volunteer pass**, type Maya's pass code and press **Verify pass and check in**
   (or use the camera, or upload the downloaded QR image). Then tick what applies and press **Verify shift**. Points land in Maya's Passport, and
   **Event metrics** at the bottom of the page shows what each volunteer did: status, briefing score, hours, points
   and what was recorded.
5. **Sign in as Maya** and open **Awards** and **Passport.** See the tier, badges, event history, and the
   credit-card Passport. **Copy link** gives a read-only snapshot that opens without signing in.

To see the waitlist: after step 2, sign in as Maya and press **Decline offer**. Sam Nguyen, the next eligible
newcomer, is offered the buddy place automatically.

To see a late arrival: after step 2, sign in as Maya and press **I can only arrive after briefing**. Sign in as
Priya and choose **Wait for volunteer** (Maya keeps the place and can do her briefing) or **Offer to next candidate**
(the place goes to the next person on the leaderboard).

To open a new event: as Priya, go to **Hiring**, fill in the event, add roles and their tasks (each task says how many
people it needs), set the criteria weights and press **Create posting**. A role can be filled in from a saved one with **Use saved
role**, and ticking **Save this role as a template** keeps it for the next posting. Under **Who gets places** a posting can
**prioritise first-time volunteers** (they rank ahead of everyone else, whatever their score) and be restricted to
**MLAI community members** (Alex Chen is the one demo account outside the community, so he cannot apply to one). The new event opens on the Organiser page and
is in the picker for volunteers. A task created this way has no quiz questions, so its briefing is the briefing points
to read, followed by the Skills Relay.

Use the **Event** picker in the sidebar to switch events. Each event has its own roster; the Passport is shared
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

Each event keeps its own weights, so changing the sliders for one event does not re-rank another.

The same score drives every allocation path: **Send suggested offers**, the per-shift offer dropdown
("Name · 87/100 match") and the automatic replacement after a release. The reason and score are stored with the
offer and shown to the volunteer.

### Metrics behind the scores

Per volunteer, from their seeded track record plus what happens in the demo (verified shifts and released spots):
events done, hours, commitments, attended, on time, released, no-shows (committed − attended − released), show-up
rate, punctuality and average briefing quiz score.

### Points, tiers and badges

| Verified shift    | Points |
| ----------------- | -----: |
| Completing it     |    +20 |
| On time           |    +10 |
| Helped a newcomer |    +10 |
| Positive feedback |     +5 |

Points are kept as a ledger: every entry has a reason and who recorded it, and the Awards page lists them all.
Demerits are entries too:

| Demerit                                                         | Points |
| --------------------------------------------------------------- | -----: |
| Releasing a confirmed spot less than 48 hours before the event  |     −5 |
| Arriving late without flagging it                               |     −5 |
| Only able to arrive late, and the organiser gave the place away |     −5 |
| Not turning up for a confirmed shift                            |    −20 |

Declining an offer, releasing a spot with 48 hours or more of notice and flagging that you are running late cost
nothing. Points never go below zero. They are separate from MLAI's Roo points.

Tiers: Bronze 20, Silver 60, Gold 110. Badges: First Shift, Reliable Volunteer (three on-time shifts), Newcomer
Mentor (helped a newcomer), Event Hero (positive feedback on two shifts) and Briefing Ace (every quiz question right
first try). The Awards page shows progress towards each.

## Code map

Every path below is inside `frontend/`.

| Where                       | What it holds                                                                                                                                                                            |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/app/*`                 | The route table, the role guards, the app shell with the sidebar, the per-route error screen and the not-found page.                                                                     |
| `src/pages/*`               | One thin component per address. A page only picks which feature components to show.                                                                                                      |
| `src/features/auth`         | The sign-in screen and the session hooks.                                                                                                                                                |
| `src/features/events`       | The event listings card.                                                                                                                                                                 |
| `src/features/postings`     | The posting overview, the task board and the "Event" picker.                                                                                                                             |
| `src/features/applications` | The apply form and the application card.                                                                                                                                                 |
| `src/features/shifts`       | The volunteer's shift card and the organiser's verify form.                                                                                                                              |
| `src/features/briefing`     | The briefing quiz.                                                                                                                                                                       |
| `src/features/eventPass`    | The volunteer's event pass: the pass code as text and as a QR code.                                                                                                                      |
| `src/features/passScanner`  | The organiser's check-in: reads a volunteer's pass by camera, from an image, or from the typed code.                                                                                     |
| `src/features/hiring`       | The form an organiser fills in to create a posting: event, roles, tasks and criteria weights.                                                                                            |
| `src/features/eventMetrics` | The organiser's event metrics card: totals and what each volunteer did.                                                                                                                  |
| `src/features/selection`    | The organiser's tools: shift coverage, the criteria sliders and the leaderboard.                                                                                                         |
| `src/features/passport`     | Track record, tier, badges, standings, event history, and the shareable snapshot.                                                                                                        |
| `src/rules/*`               | Business rules as plain functions with unit tests beside them: scoring, ranking, eligibility, metrics, points, tiers and badges. No React and no stored state.                           |
| `src/api/*`                 | The typed API client, one file of endpoint functions per resource, and the Zod schemas the types are inferred from.                                                                      |
| `src/mocks/*`               | The mock API: handlers per resource, the saved state that stands in for a database, and the fixtures it starts from. Used by the tests, and by the browser when the mock is switched on. |
| `src/shared/*`              | Code any feature may use: the announcer behind the live status region, the loading and error wrapper, and date and percent formatting.                                                   |
| `src/components/ui.tsx`     | Tailwind primitives: Card, Pill, Button, Toolbar, Columns, Fieldset, Option, form fields, Metric.                                                                                        |
| `src/index.css`             | Tailwind v4 import, `@theme` design tokens, and the Passport card's layered gradients.                                                                                                   |

Each feature folder has an `index.ts`, and other code imports a feature only through it. Forms use React Hook Form
with a Zod schema that the mock also validates against.

Stack: React 19, TypeScript (strict), Tailwind CSS v4, Vite, React Router, TanStack Query, React Hook Form, Zod and
Mock Service Worker. The typefaces are the prototype's, self-hosted through `@fontsource/roboto` (text) and `@fontsource/oswald`
(page titles and event names).

## Notes on the demo data

- The four **Sydney event listings** (Hacks of Kindness, AI Engineer Sydney 2026, Koalas After Dark and Beyond Earth)
  are real events. Each one links to its organiser's own page, and this project is not affiliated with the
  organisers. Their cover images are the organisers' own and are loaded from the organisers' sites, not stored in
  this repository. If one stops loading, the card shows the event name instead.
- **AI Engineer Sydney 2026** is also in the Event picker with a demo roster. For its check-in roles the Skills
  Relay uses the conference's published opening programme (times and speakers as the organiser listed them on
  11 December 2026) and links to the organiser's programme and ticket pages. The guests in it are made up.
- The **MLAI mascot** in the sidebar (`frontend/public/mlai-mascot.png`) is a scaled-down copy of
  `https://mlai.au/press-kit/mascot-teal.png`. It belongs to MLAI.
- Community AI Night and AI Skills Workshop are fictional MLAI events.
- Sydney Festival, Vivid Sydney and City2Surf are real Sydney events, included as **demo rosters** with a link to
  the official site. The shift times, places and roles shown for them are invented, no dates are claimed, and this
  project is not affiliated with their organisers.
- Bump the version in the storage key in `frontend/src/mocks/state.ts` whenever `MockState` changes shape, so old saves are
  ignored rather than misread.

## Accessibility

Semantic landmarks, a skip link, navigation links that mark the current page with `aria-current`, a `role="status"` line that confirms every
action, visible focus rings, and full keyboard operation. Leaderboard bars carry an `aria-label` with their value.
