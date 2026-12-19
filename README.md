# Roo Passport

**English** · [简体中文](README.zh-CN.md) · [日本語](README.ja.md)

Hacks of Kindness Hackathon Project.

A volunteer workspace for an AI community (MLAI) in Sydney. It does three things:

- **Fair shift allocation.** Volunteers apply for a task, and organisers offer places from a scored leaderboard
  that shows why each person was chosen.
- **Briefings before the event.** A short quiz and game confirm the shift.
- **Recognition across events.** Each volunteer carries one **Passport** of verified shifts, points, badges and
  skills from event to event.

All the people in it are fictional, and it runs without any API keys. The chat assistant is optional and needs one.

## How it works

The project has three parts: a website that runs in the browser, an API that holds the rules, and a database that
keeps the data.

![System design: the website in the browser sends JSON over HTTP to the API, which reads and writes PostgreSQL in Docker](docs/system-design.svg)

**The website (`frontend/`)** is a React app written in TypeScript. It only draws screens and collects input. Every
piece of data comes from the API through one typed client, and each response is checked against a schema before
the page uses it, so a wrong answer shows an error and never a broken screen.

**The API (`backend/`)** is an ASP.NET Core Web API. It decides everything that matters: who is eligible for a
task, how applicants are ranked, who gets a place when someone drops out, and what a verified shift is worth in
points. These rules are plain C# in their own project with no web or database code, so each one is tested on its
own.

**The database** is PostgreSQL, started with Docker Compose. It stores facts only: people, postings, applications,
shifts and a points ledger. Totals such as a volunteer's points, tier and badges are worked out from those facts
each time they are asked for, so they can never disagree with the record.

What happens when someone uses the app:

1. **Sign in.** The website sends the email and password to the API. The API checks them against a stored hash and
   returns a random token, which the website sends with every later request.
2. **Ask.** A page asks for what it needs, such as the roster for an event. The API checks the token and the role:
   volunteer pages and organiser pages are answered for the right role only.
3. **Decide.** For anything with a rule, such as sending offers, the API loads the facts from the database, runs the
   rule and saves the result.
4. **Show.** The website checks the answer's shape and draws it. After a change it reloads the affected data, so
   the screen always matches the database.

The two sides agree on one written contract, [`docs/api-contract.md`](docs/api-contract.md), which lists all 40
endpoints with their requests and responses.

| Part     | Built with                                                                                         |
| -------- | -------------------------------------------------------------------------------------------------- |
| Website  | React 19, TypeScript (strict), Vite, Tailwind CSS v4, Motion, React Router, TanStack Query, Zod    |
| API      | ASP.NET Core minimal APIs on .NET 10, Entity Framework Core, OllamaSharp                           |
| Database | PostgreSQL 18 in Docker                                                                            |
| Tests    | Vitest and Mock Service Worker for the website; xUnit with a real PostgreSQL container for the API |

The website's tests run against a mock of the API, so they need no backend. The API's tests start their own
throwaway PostgreSQL, so they never touch the development database.

## Run it

You need Node.js, the .NET 10 SDK and Docker.

```bash
# 1. Database. From the repository root:
cp .env.example .env            # then choose a POSTGRES_PASSWORD in .env
docker compose up -d --wait

# 2. API. From backend/, once, with the password you chose:
cd backend
dotnet user-secrets set "ConnectionStrings:Default" \
  "Host=localhost;Port=5432;Database=roo_passport;Username=roo;Password=<your password>" \
  --project src/RooPassport.Api
dotnet run --project src/RooPassport.Api     # http://localhost:5065

# 3. Website. In another terminal, from the repository root:
cd frontend
npm install
cp .env.example .env            # where the API is
npm run dev                     # http://localhost:5173
```

On its first start the API creates the tables and loads the demo data. After pulling new backend code, stop the
API and start it again, or new endpoints answer "Not Found".

| Folder      | What it holds                                                                       | More detail                                    |
| ----------- | ----------------------------------------------------------------------------------- | ---------------------------------------------- |
| `frontend/` | The React website: pages, features, the API client and its tests.                   | This file                                      |
| `backend/`  | The ASP.NET Core API: endpoints, business rules, database tables and the demo data. | [`backend/README.md`](backend/README.md)       |
| `docs/`     | The contract between the two: every endpoint with its request and response.         | [`docs/api-contract.md`](docs/api-contract.md) |

### Checks

```bash
cd frontend && npm run check    # types, ESLint, Prettier, unused code and tests
cd backend && dotnet test       # Docker must be running
```

GitHub Actions runs both, with the builds and format checks, on every pull request and on `main`. The workflow is
[`.github/workflows/ci.yml`](.github/workflows/ci.yml).

### Website settings

Set in `frontend/.env`. They are read when the site is built.

| Setting                            | Default                     | What it does                                                            |
| ---------------------------------- | --------------------------- | ----------------------------------------------------------------------- |
| `VITE_API_BASE_URL`                | `http://localhost:5065/api` | Where the website sends its requests.                                   |
| `VITE_SITE_URL`                    | empty                       | Optional. The site's public address, for link previews and the sitemap. |
| `VITE_LINKEDIN_ADD_TO_PROFILE_URL` | empty                       | Optional. A LinkedIn Add to Profile link, shown on certificates.        |

`npm run build` writes a static site to `frontend/dist`. Whatever serves it must send every address to
`index.html`, so that refreshing a page works.

## Deployment

The app runs on one Linux server with Docker, and every merge to `main` deploys itself.

1. **Build.** After the checks pass on `main`, GitHub Actions builds two images, one for the API and one for the
   website, and publishes them to the GitHub Container Registry.
2. **Deploy.** A second workflow signs in to the server over SSH, pulls the new images and restarts the containers
   that changed. It then checks that the site answers.
3. **Serve.** A Cloudflare Tunnel connects the server out to Cloudflare, which handles HTTPS and sends visitors down
   that connection to the website. The server opens no ports for the app, and the database can only be reached by
   the API.

| File                           | What it is                                                         |
| ------------------------------ | ------------------------------------------------------------------ |
| `docker-compose.prod.yml`      | The four containers: database, API, website and tunnel.            |
| `.env.prod.example`            | The server's settings, with no secrets.                            |
| `backend/Dockerfile`           | Builds the API image.                                              |
| `frontend/Dockerfile`          | Builds the website image, served by Caddy.                         |
| `frontend/Caddyfile`           | Serves the website, forwards `/api` and sets the security headers. |
| `.github/workflows/deploy.yml` | The deploy workflow.                                               |

The one-time setup of the server, the tunnel and the GitHub secrets is in
[`docs/deployment.md`](docs/deployment.md).

## Try it

The sign-in screen lists three demo accounts, each with a **Sign in as …** button. **Reset demo** in the sidebar
puts everything back to the start.

| Account    | Role      | What they are for                               |
| ---------- | --------- | ----------------------------------------------- |
| Maya Patel | Volunteer | A first-timer with no shifts yet                |
| Alex Chen  | Volunteer | An experienced check-in lead with a full record |
| Priya Nair | Organiser | Sends offers, checks people in, verifies shifts |

A three-minute walkthrough:

1. **As Maya**, choose _Check-in buddy_, tick the briefing box and an availability window, and confirm.
2. **As Priya**, look at the leaderboard, move a criteria slider to see the ranking change, then press
   **Send suggested offers**.
3. **As Maya**, accept the offer and finish the briefing quiz. This confirms the shift and gives her an event pass
   with a code.
4. **As Priya**, enter Maya's pass code under **Scan volunteer pass** to check her in, then press **Verify shift**.
5. **As Maya**, open **Awards** and **Passport** to see her points, badge and shareable Passport link.

Other things to try:

- **Waitlist.** As Maya, decline the offer. The next eligible newcomer is offered the place automatically.
- **Late arrival.** As Maya, press **I can only arrive after briefing**. Priya then keeps her place or gives it to
  the next person.
- **A new event.** As Priya, open **Hiring**, add roles and tasks, set the weights and create the posting.
- **Another event.** Use the **Event** picker in the sidebar. Each event has its own roster, and the Passport is
  shared across all of them.

### Pages

| Address                                | Page                                                                        |
| -------------------------------------- | --------------------------------------------------------------------------- |
| `/`                                    | The landing page. Public. Signed-in visitors go straight to their workspace |
| `/sign-in`                             | Sign in, with the demo accounts                                             |
| `/volunteer`                           | Choose a task and follow your shift                                         |
| `/volunteer/briefing`                  | The briefing quiz and the Skills Relay game                                 |
| `/volunteer/missions`                  | A practice game and the organiser demo scenario                             |
| `/volunteer/awards`                    | Tier, badges, points ledger and standings                                   |
| `/volunteer/passport`                  | The Passport and its share link                                             |
| `/organiser`                           | Shift coverage, criteria, the leaderboard and event metrics                 |
| `/organiser/hiring`                    | Open a new event for volunteers                                             |
| `/certificates/:code`                  | A read-only Passport snapshot. Public                                       |
| `/certificates/shifts/:code`           | A read-only certificate for one verified shift. Public                      |
| `/terms`, `/privacy`, `/accessibility` | The terms of use, privacy notice and accessibility statement. Public        |

Volunteer pages need a volunteer account and organiser pages need an organiser account. Everything except
the landing page, `/sign-in`, the two certificate pages and the three legal pages needs a sign-in.

## How selection works

There are two steps: a gate, then a score.

**The gate** decides who may apply for a task. _Check-in lead_ needs lead experience, and _Check-in buddy_ is kept
for volunteers with no verified shifts yet.

**The score** ranks everyone who passes the gate, out of 100. Each criterion is scored from 0 to 1, multiplied by
its weight, and the total is scaled so it can never go above 100.

| Criterion          | Default weight | What it measures                                                |
| ------------------ | -------------: | --------------------------------------------------------------- |
| Reliability        |             30 | Show-up rate, punctuality and how rarely they give a place back |
| Experience         |             20 | Verified events done, capped at five                            |
| Role fit           |             20 | Whether they chose this task and have its skill                 |
| Availability       |             15 | How many of the time windows they can cover                     |
| Briefing readiness |              5 | Their average briefing quiz score                               |
| Fair access        |             10 | How long they have been waiting for a shift, capped at 30 days  |

Organisers can change the weights for each event with sliders. Ties go to whoever has waited longest. The same
score is used for suggested offers, single offers and automatic replacements, and the volunteer is shown the reason
and score for their offer. The exact formulas are in
[`backend/src/RooPassport.Domain/Scoring.cs`](backend/src/RooPassport.Domain/Scoring.cs).

## Points, tiers and badges

Points are earned only on shifts an organiser has verified.

| What happened                                                   | Points |
| --------------------------------------------------------------- | -----: |
| Completing a verified shift                                     |    +20 |
| Arriving on time                                                |    +10 |
| Helping a newcomer                                              |    +10 |
| Positive feedback from the organiser                            |     +5 |
| Releasing a confirmed place less than 48 hours before the event |     −5 |
| Arriving late without saying so                                 |     −5 |
| Only able to arrive late, and the organiser gave the place away |     −5 |
| Not turning up for a confirmed shift                            |    −20 |

Every change is an entry in a ledger with its reason, and the Awards page lists them all. Declining an offer or
releasing a place with 48 hours of notice costs nothing, and points never go below zero.

- **Tiers:** Bronze at 20 points, Silver at 60, Gold at 110.
- **Badges:** First Shift, Reliable Volunteer (three on-time shifts), Newcomer Mentor, Event Hero (positive
  feedback on two shifts) and Briefing Ace (every quiz question right first try).

## Where the code is

| Where                          | What it holds                                                                  |
| ------------------------------ | ------------------------------------------------------------------------------ |
| `frontend/src/pages`           | One small component per address.                                               |
| `frontend/src/features`        | The screens' building blocks, one folder per feature, such as `passport`.      |
| `frontend/src/api`             | The typed API client and the schemas that check every response.                |
| `frontend/src/mocks`           | A mock of the API. Used by the website's tests only.                           |
| `backend/src/*.Api`            | The endpoints, sign-in and roles.                                              |
| `backend/src/*.Domain`         | The business rules in plain C#: scoring, ranking, eligibility, points, badges. |
| `backend/src/*.Infrastructure` | The database tables, migrations and demo data.                                 |

## Notes on the demo data

- The four **event listings** (Hacks of Kindness, AI Engineer Melbourne 2027, Koalas After Dark and Beyond Earth)
  are real events. Each one links to its organiser's own page, and this project is not affiliated with the
  organisers. Their cover images are the organisers' own and are loaded from the organisers' sites, not stored in
  this repository. If one stops loading, the card shows the event name instead. Covers hosted by Luma are
  requested at the size the cards show them, not at full size. A listing whose event has ended is marked "Past event" and shown after the ones still to come.
- **AI Engineer Sydney 2026**, the conference's earlier edition, is in the Event picker with a demo roster. For its check-in roles the Skills
  Relay uses the conference's published opening programme (times and speakers as the organiser listed them on
  11 December 2026) and links to the organiser's programme and ticket pages. The guests in it are made up.
- The **MLAI mascot** in the sidebar (`frontend/public/mlai-mascot.png`) is a scaled-down copy of
  `https://mlai.au/press-kit/mascot-teal.png`. It belongs to MLAI.
- Community AI Night and AI Skills Workshop are fictional MLAI events. They are dated from the day the demo data is loaded: the first Thursday at least two weeks away and the first Saturday at least six weeks away. If their dates have passed, Reset demo moves them forward.
- Sydney Festival, Vivid Sydney and City2Surf are real Sydney events, included as **demo rosters** with a link to
  the official site. The shift times, places and roles shown for them are invented, no dates are claimed, and this
  project is not affiliated with their organisers.

## The assistant

Volunteers get an **Ask Roo** button in the corner of every page. It opens a chat that answers questions such as
"Where and when do I meet for my shift?" or "How many points until my next tier?".

- **It answers from the record.** The API gives the model three lookups, each limited to the signed-in volunteer:
  their Passport, their shifts and the open events. The points rules it quotes come from the same code that awards
  the points.
- **It only reads.** It cannot apply for a task, release a shift or change anything.
- **It is optional.** It appears only when the API has an Ollama API key (`Assistant:ApiKey`). The model runs on
  [Ollama's hosted models](https://ollama.com/cloud), reached through
  [OllamaSharp](https://github.com/awaescher/OllamaSharp), so questions and the volunteer's shift and points details
  are sent to Ollama.
- **It is limited.** One person can ask 15 questions in 10 minutes, because each answer is charged to the key.

Its answers are written by an AI and can be wrong, which the chat says under every conversation.

## Design and motion

- **One look everywhere.** Every card is a square box with an ink outline and a hard offset shadow, after the event
  cards. Statuses such as "Open" and "Confirmed" are plain labels in small capitals, not coloured pills.
- **Press.** Buttons, tick boxes and event cards lift off the page under the pointer and are pushed back in when
  clicked or tapped.
- **Arrive.** Cards drop in one after another when a page opens, numbers count up and progress bars fill.
- **Arcade.** Earned medals pop in on stepped frames, like the pixel art they are. The practice game opens with two
  doors sliding apart, and the organiser scenario shakes its coverage tile when a place is lost.
- **Phones.** The sidebar folds into a menu button, and a tap gives the same press as a click.

The animations use [Motion](https://motion.dev).

## Accessibility

The app works fully from the keyboard and has a skip link, visible focus rings, landmarks for screen readers and a
status line that announces the result of every action. People who ask their device for less motion get no movement.

## Licence

The code is released under the [MIT licence](LICENSE). The MLAI mascot and the event cover images belong to their
owners and are not covered by it: see [Notes on the demo data](#notes-on-the-demo-data).
