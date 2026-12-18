# API contract

The frontend talks to this API through one client, `src/api/client.ts`. Today Mock Service Worker answers the
requests in the browser. The backend will be built to the same contract, so switching over is a change of
environment settings and not of frontend code.

This document grows with the app: each endpoint is added here in the same change that adds it to the mock.

## Conventions

- **Base URL.** Every path below is relative to `VITE_API_BASE_URL`, which is `/api` by default.
- **Format.** Requests and responses are JSON.
- **Dates and times.** Calendar dates are ISO 8601 `YYYY-MM-DD` and times of day are `HH:mm`, both local to the
  event venue. The frontend formats them for Australia.
- **Validation.** The frontend checks every response against a Zod schema in `src/api/schemas`. The TypeScript
  types are inferred from those schemas, so the schema is the source of truth for each shape.

## Errors

Any response outside the 200 range carries a problem details body ([RFC 9457](https://www.rfc-editor.org/rfc/rfc9457)),
which is what ASP.NET Core returns by default.

| Field    | Type   | Notes                                              |
| -------- | ------ | -------------------------------------------------- |
| `title`  | string | Short summary of the problem                       |
| `status` | number | The HTTP status code                               |
| `detail` | string | Optional. Shown to the user in place of the title. |

The frontend retries network failures and 5xx responses twice. It does not retry 4xx responses.

## Authentication

`POST /auth/session` returns a token. The frontend keeps it in `localStorage` and sends it on every later request as
`Authorization: Bearer <token>`. A request with a missing, expired or unknown token gets `401`, and the frontend then
treats the visitor as signed out.

The mock's tokens only name a demo account. The backend's are random, last seven days, and are stored only as a
hash. Nothing in the frontend depends on what a token contains.

## Endpoints

### `POST /auth/session`

Signs in.

**Request**

| Field      | Type   | Notes                |
| ---------- | ------ | -------------------- |
| `email`    | string | A valid email        |
| `password` | string | At least 1 character |

**Response `201`**: `Session`

| Field   | Type   | Notes                                 |
| ------- | ------ | ------------------------------------- |
| `token` | string | Sent back as a bearer token           |
| `user`  | `User` | See `GET /auth/session` for its shape |

**Response `401`**: problem details, when the email and password do not match an account.

### `GET /auth/session`

Returns the signed-in user. The frontend calls it on load to restore a session from a saved token.

**Response `200`**: `User`

| Field  | Type                         | Notes                                               |
| ------ | ---------------------------- | --------------------------------------------------- |
| `id`   | string                       |                                                     |
| `name` | string                       | For a volunteer, the display name on their Passport |
| `role` | `"volunteer" \| "organiser"` | Decides which pages the user can open               |

**Response `401`**: problem details, when the token is missing or not recognised.

### `DELETE /auth/session`

Signs out. **Response `204`** with no body. The frontend discards its token whether or not this request succeeds.

### `GET /auth/demo-accounts`

Lists ready-made accounts for the sign-in screen. This is for demo and development servers only. A production API
should not have this endpoint: any error response hides the demo section and leaves the sign-in form. The backend
answers `404` unless its `Demo:Password` setting is set.

**Response `200`**: `DemoAccount[]`

| Field         | Type                         | Notes                         |
| ------------- | ---------------------------- | ----------------------------- |
| `name`        | string                       |                               |
| `role`        | `"volunteer" \| "organiser"` |                               |
| `description` | string                       | One line shown under the name |
| `email`       | string                       | Sent to `POST /auth/session`  |
| `password`    | string                       | Sent to `POST /auth/session`  |

### `GET /events`

Lists the events that volunteers can browse. Any signed-in user.

**Response `200`**: `Event[]`

| Field             | Type                                      | Notes                                                                                     |
| ----------------- | ----------------------------------------- | ----------------------------------------------------------------------------------------- |
| `id`              | string                                    |                                                                                           |
| `name`            | string                                    |                                                                                           |
| `kind`            | `"hackathon" \| "conference" \| "meetup"` |                                                                                           |
| `startDate`       | string, `YYYY-MM-DD`                      |                                                                                           |
| `endDate`         | string, `YYYY-MM-DD`                      | Same as `startDate` for a one-day event                                                   |
| `startTime`       | string `HH:mm`, or null                   | null when the organiser has only published dates                                          |
| `endTime`         | string `HH:mm`, or null                   | null when no finish time is published                                                     |
| `venue`           | string                                    |                                                                                           |
| `listingUrl`      | string, absolute URL                      | The organiser's own page. Opened in a new tab.                                            |
| `coverUrl`        | string, absolute URL, or null             | The organiser's cover image, loaded from their site. Decorative.                          |
| `coverBackground` | string `#rrggbb`, or null                 | Fills the space beside a cover that is narrower than the card. null for the default navy. |

```json
[
  {
    "id": "koalas-after-dark",
    "name": "Build AI × NeurIPS: Koalas After Dark",
    "kind": "meetup",
    "startDate": "2026-12-10",
    "endDate": "2026-12-10",
    "startTime": "18:00",
    "endTime": "22:00",
    "venue": "WILD LIFE Sydney Zoo, Darling Harbour",
    "listingUrl": "https://luma.com/hxduf68y",
    "coverUrl": "https://images.lumacdn.com/uploads/k6/cd84f977-060b-4d0b-9b37-005566c6bfd4.png",
    "coverBackground": "#191d36"
  }
]
```

### `GET /postings/{postingId}`

One posting: the event, its time slots and its tasks. Volunteers only.

**Response `200`**: `Posting`

| Field                   | Type             | Notes                                                            |
| ----------------------- | ---------------- | ---------------------------------------------------------------- |
| `id`                    | string           |                                                                  |
| `eventName`             | string           |                                                                  |
| `host`                  | string           |                                                                  |
| `date`                  | ISO date \| null | `null` when the organiser's own listing is the only source       |
| `listingUrl`            | URL \| null      | The organiser's own page, for events this app keeps a roster for |
| `meetTime`              | `HH:mm`          | When volunteers meet, local to the venue                         |
| `hours`                 | number           | Approximate length of a shift                                    |
| `slots`                 | `Slot[]`         |                                                                  |
| `tasks`                 | `Task[]`         |                                                                  |
| `prioritiseFirstTimers` | boolean          | First-time volunteers are ranked ahead of everyone else          |
| `mlaiMembersOnly`       | boolean          | Only MLAI community members can apply                            |

`Slot`

| Field       | Type    | Notes                               |
| ----------- | ------- | ----------------------------------- |
| `id`        | string  |                                     |
| `label`     | string  |                                     |
| `startTime` | `HH:mm` |                                     |
| `endTime`   | `HH:mm` |                                     |
| `isMain`    | boolean | The window every task is needed for |

`Task`

| Field              | Type           | Notes                                                                 |
| ------------------ | -------------- | --------------------------------------------------------------------- |
| `id`               | string         |                                                                       |
| `roleName`         | string         | The role this task belongs to. A role is a named group of tasks       |
| `title`            | string         |                                                                       |
| `summary`          | string         |                                                                       |
| `skill`            | string         |                                                                       |
| `gate`             | `Gate`         | Who can apply: `"open"`, `"first-timer"` or `"lead-experience"`       |
| `duties`           | string[]       | The briefing points                                                   |
| `meetingPlace`     | string         | Shared by every task in the role                                      |
| `seats`            | number         | How many people the task needs                                        |
| `seatsFilled`      | number         | A task with every seat filled still takes applications, as a waitlist |
| `applicantCount`   | number         |                                                                       |
| `ineligibleReason` | string \| null | Why the signed-in volunteer cannot apply, or `null` when they can     |

**Response `403`** for an organiser account. **Response `404`** for an unknown posting.

### `GET /postings/{postingId}/participation`

Where the signed-in volunteer stands with a posting. Volunteers only.

**Response `200`**: `Participation`

| Field         | Type                  | Notes                                                                                                        |
| ------------- | --------------------- | ------------------------------------------------------------------------------------------------------------ |
| `application` | `Application` \| null | Kept after an offer is made                                                                                  |
| `shift`       | `Shift` \| null       |                                                                                                              |
| `released`    | boolean               | `true` once they have handed a shift back for this posting                                                   |
| `noShow`      | boolean               | `true` when an organiser recorded that they missed a confirmed shift here. `released` is then `true` as well |

`Shift`

| Field           | Type                                                     | Notes                                                                                                                                 |
| --------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `id`            | string                                                   |                                                                                                                                       |
| `taskId`        | string                                                   |                                                                                                                                       |
| `status`        | `"offered" \| "confirmed" \| "checked-in" \| "verified"` |                                                                                                                                       |
| `offerReason`   | string                                                   | Why this volunteer was chosen, with the match score                                                                                   |
| `late`          | boolean                                                  |                                                                                                                                       |
| `lateArrival`   | `"asked" \| "waiting"` \| null                           | Set when the volunteer can only arrive after the briefing: `asked` until the organiser decides, then `waiting` if they keep the place |
| `passCode`      | string \| null                                           | The code on the volunteer's event pass, such as `VP-3F9A1C07`. Issued when the briefing is done                                       |
| `briefing`      | `{ score, outOf }` \| null                               | Quiz questions right first try. `null` until the quiz is done, and for a task with no quiz                                            |
| `pointsAwarded` | number \| null                                           | `null` until an organiser verifies the shift                                                                                          |

### `POST /postings/{postingId}/applications`

Applies for a task. Volunteers only.

**Request**

| Field                  | Type     | Notes                                                                                      |
| ---------------------- | -------- | ------------------------------------------------------------------------------------------ |
| `taskId`               | string   | The first choice                                                                           |
| `alsoTaskIds`          | string[] | Other tasks the volunteer would take. May be empty. Each must be one they are eligible for |
| `slotIds`              | string[] | At least one                                                                               |
| `briefingAcknowledged` | boolean  | Must be `true`                                                                             |

**Response `201`**: `Application`

| Field         | Type     | Notes                           |
| ------------- | -------- | ------------------------------- |
| `taskId`      | string   |                                 |
| `alsoTaskIds` | string[] | In the posting's own task order |
| `slotIds`     | string[] | In the posting's own slot order |

**Response `400`** when the body is invalid. **Response `409`** when the volunteer has already applied, has released
a shift at this posting, or is not eligible for the task.

### `DELETE /postings/{postingId}/applications/mine`

Withdraws the signed-in volunteer's application. **Response `204`**, also when there was nothing to withdraw.

### `POST /shifts/{shiftId}/release`

Hands a shift back. The place is offered to the next eligible applicant straight away. Only the volunteer who holds
the shift can call the three shift endpoints: anyone else gets `404`.

**Response `200`**

| Field            | Type           | Notes                                                                                                   |
| ---------------- | -------------- | ------------------------------------------------------------------------------------------------------- |
| `replacedBy`     | string \| null | Name of the volunteer now offered the place, or `null` if nobody is                                     |
| `pointsDeducted` | number         | Points taken off for a late release (see the ledger rules under the Passport). `0` when it cost nothing |

**Response `409`** once the shift is checked in or verified.

A release is late when the shift was confirmed and the volunteers meet in under 48 hours. The meeting time is the
posting's `date` and `meetTime` in Sydney time.

### `PUT /shifts/{shiftId}/late`

Sets or clears the running-late flag.

**Request**: `{ "late": boolean }`

**Response `200`**: `Shift`. **Response `409`** unless the shift is confirmed.

### `GET /postings/{postingId}/intake/{passportCode}`

Organisers only. Looks up the volunteer behind a personal Passport code (`VP-ID-…`, the Passport's `passportCode`), so
the organiser can review them before adding them to this posting's applicants.

**Response `200`**: `{ passportCode, name, returning, reliability, tasks, slots }`. `tasks` is
`{ id, title, ineligibleReason }[]` for this volunteer and `slots` is `{ id, label, isMain }[]`.

**Response `404`** when no volunteer has that code. **Response `409`** when the volunteer has already applied, holds a
shift, or released their spot at this posting.

### `POST /postings/{postingId}/intake`

Organisers only. Adds the scanned volunteer to the posting's applicants.

**Request**: `{ "passportCode": string, "taskIds": string[], "slotIds": string[] }`, at least one of each. The first
task in the posting's own order becomes the application's `taskId` and the rest its `alsoTaskIds`.

**Response `201`**: `{ "volunteerName": string }`

**Response `404`** and **`409`** as for the lookup, and `409` when the volunteer is not eligible for a chosen task.

### `POST /postings/{postingId}/check-ins`

Organisers only. Checks in the volunteer whose event pass carries the code, however it was read: by camera, from an
image, or typed.

**Request**: `{ "passCode": string }`. Capitals and spaces around the code do not matter.

**Response `200`**: `{ "volunteerName": string, "taskTitle": string }`

**Response `404`** when no pass for this event has that code. **Response `409`** when the volunteer is already checked
in.

### `POST /shifts/{shiftId}/late-arrival`

The volunteer's answer to an offer when they can only arrive after the briefing. Sets `lateArrival` to `asked` and
`late` to true. The briefing cannot be completed until the organiser decides.

**Response `200`**: `Shift`. **Response `409`** unless the shift is a new offer.

### `PUT /shifts/{shiftId}/late-arrival/decision`

Organisers only. Answers a late arrival.

**Request**: `{ "decision": "wait" | "replace" }`. `wait` keeps the volunteer's place (`lateArrival` becomes
`waiting`). `replace` takes them off the shift and offers it to the next eligible applicant by the usual ranking,
and adds a `late-replaced` demerit to the volunteer's ledger.

**Response `200`**: `{ "volunteerName": string, "replacedBy": string | null }`, where `replacedBy` is the newly
offered volunteer, or `null` after `wait`.

**Response `409`** when the shift has no late arrival waiting for a decision, or when `replace` is chosen and nobody
else is eligible (the late volunteer then keeps the place).

### `POST /shifts/{shiftId}/removal`

Organisers only. Takes a volunteer off their shift and offers the place to the next eligible applicant by the usual
ranking. The volunteer cannot apply to this posting again.

**Request**: `{ "reason": "incomplete-briefing" | "no-show" }`.

- `incomplete-briefing` is for a shift that is still `offered`. It counts as a released spot.
- `no-show` is for a `confirmed` shift whose volunteer did not turn up. It is recorded against the volunteer and
  counts as a no-show in their metrics, not as a release. It adds a no-show demerit to their ledger.

**Response `200`**: `{ "volunteerName": string, "replacedBy": string | null }`, where `replacedBy` is the newly
offered volunteer, or `null` when nobody eligible was waiting and the place is open again.

**Response `409`** when the shift is not in the status the reason needs.

### `GET /volunteers/me/metrics`

The signed-in volunteer's track record. Volunteers only.

**Response `200`**

| Field         | Type           | Notes                                                |
| ------------- | -------------- | ---------------------------------------------------- |
| `events`      | number         | Shifts completed                                     |
| `showUp`      | number \| null | 0 to 1. `null` when there is no history to divide by |
| `punctuality` | number \| null | 0 to 1. `null` when there is no history              |

### `GET /postings`

Lists the postings, for choosing one. Any signed-in user.

**Response `200`**: `PostingSummary[]`, each `{ "id": string, "eventName": string }`

### `POST /postings`

Opens an event for volunteers. Organisers only. Postings are created by hand: nothing is imported.

**Request**: `NewPosting`

| Field                   | Type        | Notes                                                                     |
| ----------------------- | ----------- | ------------------------------------------------------------------------- |
| `eventName`             | string      | 1 to 80 characters                                                        |
| `host`                  | string      | 1 to 80 characters                                                        |
| `date`                  | ISO date    |                                                                           |
| `meetTime`              | `HH:mm`     | When volunteers should arrive                                             |
| `startTime`             | `HH:mm`     |                                                                           |
| `endTime`               | `HH:mm`     | Later than `startTime`                                                    |
| `setupStartTime`        | `HH:mm`     | Optional. Earlier than `startTime`. Adds a Setup slot                     |
| `packdownEndTime`       | `HH:mm`     | Optional. Later than `endTime`. Adds a Pack-down slot                     |
| `roles`                 | `NewRole[]` | At least one                                                              |
| `prioritiseFirstTimers` | boolean     | See `Posting`                                                             |
| `mlaiMembersOnly`       | boolean     | See `Posting`                                                             |
| `weights`               | `Weights`   | The selection criteria weights, as in `PUT /postings/{postingId}/weights` |

`NewRole`: `{ name, meetingPlace, tasks: NewTask[], saveAsTemplate: boolean }`, with at least one task. A role sent
with `saveAsTemplate: true` is kept as a role template, replacing any template with the same name.

`NewTask`

| Field     | Type     | Notes                                                 |
| --------- | -------- | ----------------------------------------------------- |
| `title`   | string   | 1 to 80 characters                                    |
| `summary` | string   | 1 to 240 characters                                   |
| `skill`   | string   | 1 to 80 characters                                    |
| `gate`    | `Gate`   |                                                       |
| `seats`   | integer  | 1 to 50                                               |
| `duties`  | string[] | At least one briefing point, each 1 to 240 characters |

**Response `201`**: `PostingSummary`. The posting has a Main event slot, plus Setup and Pack-down when their times
were given. **Response `400`** when a field is missing or out of range. **Response `403`** for a volunteer account.

### `GET /role-templates`

The roles saved from earlier postings, by name, for starting a new posting from. Organisers only.

**Response `200`**: `RoleTemplate[]`, each `{ id, name, meetingPlace, tasks: NewTask[] }`.

### `GET /postings/{postingId}/roster`

The organiser's view of a posting. Organisers only, as are the next five endpoints.

**Response `200`**: `Roster`

| Field                   | Type             | Notes |
| ----------------------- | ---------------- | ----- |
| `postingId`             | string           |       |
| `eventName`             | string           |       |
| `date`                  | ISO date \| null |       |
| `applicantCount`        | number           |       |
| `tasks`                 | `RosterTask[]`   |       |
| `prioritiseFirstTimers` | boolean          |       |
| `mlaiMembersOnly`       | boolean          |       |

`RosterTask`

| Field        | Type            | Notes                                                                                |
| ------------ | --------------- | ------------------------------------------------------------------------------------ |
| `id`         | string          |                                                                                      |
| `title`      | string          |                                                                                      |
| `gate`       | `Gate`          |                                                                                      |
| `seats`      | number          |                                                                                      |
| `shifts`     | `RosterShift[]` | One per filled seat                                                                  |
| `candidates` | `Candidate[]`   | Who could be offered the task now, best match first. Empty once every seat is filled |

`RosterShift`: `{ id, volunteerName, status, offerReason, late, lateArrival }`, with `status` and `lateArrival` as in
`Shift`.
`Candidate`: `{ volunteerId, name, total, chosen }`, where `total` is the match score out of 100 and `chosen` is
`false` when the task is not one the applicant said they would take.
`invitable` on each task is `{ volunteerId, name }[]`: eligible volunteers who have not applied and hold no shift here,
by name. Empty once every seat is filled.

### `GET /postings/{postingId}/weights`

How much each selection criterion counts for this posting.

**Response `200`**: `Weights`, an object with one whole number from 0 to 50 for each of `reliability`, `experience`,
`fit`, `availability`, `briefing` and `fairness`. Scores are normalised by the total, so it need not be 100.

### `PUT /postings/{postingId}/weights`

Replaces the weights. **Request** and **Response `200`**: `Weights`. **Response `400`** when a weight is out of range.

### `GET /postings/{postingId}/leaderboard`

Every applicant, ranked by match score. Ties break by days waiting, then by name.

When the posting has `prioritiseFirstTimers`, applicants with no verified shift
come first, ordered by score among themselves, and their rows have `prioritised: true`. Offers and automatic
replacements use the same order.

**Query**: `scoreAgainst` (optional), a task id. Without it each applicant is scored against the task they chose.

**Response `200`**: `LeaderboardRow[]`

| Field            | Type              | Notes                                                                                                                                           |
| ---------------- | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `rank`           | number            | From 1                                                                                                                                          |
| `volunteerId`    | string            |                                                                                                                                                 |
| `name`           | string            |                                                                                                                                                 |
| `daysWaiting`    | number            |                                                                                                                                                 |
| `scoredTask`     | `{ id, title }`   | The task this row is scored against                                                                                                             |
| `alsoTasks`      | `{ id, title }[]` | Other tasks they said they would take                                                                                                           |
| `eligibleTasks`  | `{ id, title }[]` | Every task they are eligible for, chosen or not                                                                                                 |
| `chosenTask`     | `{ id, title }`   |                                                                                                                                                 |
| `slotLabels`     | string[]          | The time slots they offered                                                                                                                     |
| `total`          | number            | 0 to 100                                                                                                                                        |
| `scores`         | object            | One number from 0 to 1 per criterion, before weighting                                                                                          |
| `metrics`        | object            | `events`, `hours`, `committed`, `attended`, `released`, `noShows`, and `showUp`, `punctuality`, `briefingAverage` (each `null` without history) |
| `reliability`    | string            | The applicant's reliability tier, as on the Passport                                                                                            |
| `history`        | object[]          | Verified shifts at any event, newest first: `{ eventName, taskTitle }`                                                                          |
| `verifiedSkills` | string[]          | Skills used on a verified shift                                                                                                                 |
| `standing`       | object            | What the organiser can do about this applicant. See below                                                                                       |

`standing.kind` is one of `"can-offer"`, `"has-shift"` (with `taskTitle` and `status`), `"released"`, `"no-show"`, `"ineligible"`
(with `reason`) or `"task-filled"`.

`briefingAverage` is the average share of quiz questions right on the first try, 0 to 1.

### `GET /postings/{postingId}/metrics`

What happened at the posting. Organisers only.

**Response `200`**: `EventMetrics`

| Field         | Type                  | Notes                                                                                                       |
| ------------- | --------------------- | ----------------------------------------------------------------------------------------------------------- |
| `applicants`  | number                |                                                                                                             |
| `seats`       | number                | Across every task                                                                                           |
| `seatsFilled` | number                |                                                                                                             |
| `confirmed`   | number                | Shifts whose briefing is done, including those checked in or later                                          |
| `checkedIn`   | number                | Including those verified since                                                                              |
| `verified`    | number                |                                                                                                             |
| `hours`       | number                | From verified shifts only                                                                                   |
| `points`      | number                | From verified shifts only                                                                                   |
| `volunteers`  | `VolunteerActivity[]` | One per filled seat, in task order                                                                          |
| `released`    | string[]              | Names of volunteers who released their spot, by name                                                        |
| `noShows`     | string[]              | Names of volunteers an organiser recorded as missing a confirmed shift. They are not repeated in `released` |

`VolunteerActivity`: `{ volunteerId, name, taskTitle, status, late, briefing, verified }`. `briefing` is
`{ score, outOf }`, or `null` when no scored briefing was played. `verified` is
`{ hours, points, onTime, mentored, feedback }`, or `null` until the organiser verifies the shift.

### `POST /postings/{postingId}/offers`

Offers a task to one volunteer: an applicant, or one of the task's `invitable` volunteers who has not applied. A direct
invitation creates no application, and its `offerReason` says it was one. The volunteer accepts or declines it like
any other offer.

**Request**: `{ "taskId": string, "volunteerId": string }`

**Response `201`**: `{ "taskTitle": string, "volunteerName": string, "score": number }`

**Response `409`** when every seat is already filled or the volunteer cannot be offered it any more.

### `POST /postings/{postingId}/offers/suggested`

Offers every open seat to the top-ranked eligible applicant for its task. Nobody is offered two shifts.

**Response `200`**: `{ "offers": Offer[] }`, each as in the response above. The list is empty when nothing could be offered.

### `POST /shifts/{shiftId}/verification`

An organiser confirms a checked-in shift happened. This is the only thing that adds points to a Passport. Each
thing it awards becomes a ledger entry. A shift verified without `onTime`, whose volunteer had not flagged running
late, also adds a demerit.

**Request**: `{ "onTime": boolean, "mentored": boolean, "feedback": boolean }`

**Response `200`**: `{ "pointsAwarded": number }`. **Response `409`** unless the shift is checked in.

### `GET /shifts/{shiftId}/briefing`

The briefing for the signed-in volunteer's own shift.

**Response `200`**: `{ "taskTitle": string, "duties": string[], "scenarios": Scenario[], "relay": RelayRound[], "relayIntro": string, "relayLinks": { label, url }[] }`.
`scenarios` is empty for a task that has no quiz, in which case the volunteer reads the duties first.

`RelayRound`: `{ id, title, instruction, destinations, cards }`, one round of the drag-and-drop Skills Relay. A
destination is `{ id, label }`. A card is `{ id, label, detail, destination, feedback }`, where `destination` is the id
of the one destination it belongs on and `feedback` is shown when it is put on another. Labels and details are display
text. The relay is checked by the client and nothing about it is recorded.

`relayIntro` is one sentence shown before the relay starts. `relayLinks` are the organiser's own pages the relay draws on, and is empty when the relay is built from the roster alone. For an event with a published programme the server may send rounds written from it instead of the roster-built ones.

`Scenario`: `{ prompt, options: string[], answer, coaching }`, where `answer` is the index of the right option.

### `POST /shifts/{shiftId}/briefing`

Records the briefing result and confirms the shift.

**Request**: `{ "score": number }`, the scenarios answered correctly on the first try.

**Response `200`**: `Shift`. **Response `409`** unless the shift is still only offered.

### `GET /volunteers/me/passport`

The signed-in volunteer's portable record. Volunteers only.

**Response `200`**: `Passport`

| Field          | Type                   | Notes                                                                                                                                                                                  |
| -------------- | ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`         | string                 |                                                                                                                                                                                        |
| `avatar`       | string                 | Which colours the volunteer's pixel character wears: `coral`, `teal`, `yellow`, `blue`, `orange` or `pink`. The client draws an unknown value in teal.                                 |
| `passportCode` | string                 | The volunteer's own code, starting `VP-ID-`. An organiser scans it to add them to an event's applicants                                                                                |
| `memberNo`     | string                 |                                                                                                                                                                                        |
| `points`       | number                 | The balance of `ledger`                                                                                                                                                                |
| `hours`        | number                 |                                                                                                                                                                                        |
| `tier`         | string \| null         | `null` below the first tier                                                                                                                                                            |
| `nextTier`     | `{ name, at }` \| null | `null` at the top tier                                                                                                                                                                 |
| `tiers`        | `{ name, at }[]`       | Every tier, lowest first                                                                                                                                                               |
| `badges`       | object[]               | `{ id, name, how, earned, progress: { count, goal } }`. `count` never passes `goal`; the badge is earned when they are equal                                                           |
| `skills`       | object[]               | `{ name, verified }`. Verified means used on a verified shift                                                                                                                          |
| `reliability`  | string                 | `"new"`, `"building"` or `"consistent"`. See the rule below                                                                                                                            |
| `noShowEvents` | string[]               | Names of events where an organiser recorded a no-show, oldest first                                                                                                                    |
| `practice`     | object                 | `{ runs, latest }` for the Doors Open practice game. `latest` is `{ seconds, retries }`, or `null` before the first run                                                                |
| `records`      | object[]               | Verified shifts, oldest first: `{ eventName, date, taskTitle, hours, points, onTime, mentored, feedback, stamp }`. `stamp` is true for a shift recorded by the Shift Missions scenario |
| `briefings`    | object[]               | Oldest first: `{ eventName, taskTitle, score, outOf }`                                                                                                                                 |
| `ledger`       | object[]               | Every merit and demerit, oldest first. See below                                                                                                                                       |

**Ledger.** Each entry is `{ eventName, date, points, balance, reason, source }`. `points` is positive for a merit
and negative for a demerit. `balance` is the volunteer's points after the entry. `source` says who recorded it:
`"organiser"`, `"volunteer"` or `"scenario"` (the Shift Missions scenario). `points`, `tier`, `nextTier` and every
badge but Briefing Ace are worked out from the ledger.

| Entry                                                                   | Points |
| ----------------------------------------------------------------------- | -----: |
| Completed a verified shift                                              |    +20 |
| Arrived on time                                                         |    +10 |
| Helped a newcomer                                                       |    +10 |
| Positive feedback                                                       |     +5 |
| Released a confirmed spot less than 48 hours before the volunteers meet |     −5 |
| Arrived late without flagging it                                        |     −5 |
| Could only arrive late and the organiser gave the place to someone else |     −5 |
| Did not turn up for a confirmed shift                                   |    −20 |

Declining an offer, releasing a spot with 48 hours or more of notice, releasing one at an event with no published
date, and arriving late after flagging it add no entry. The balance never goes below zero: a demerit takes only what
is there, and points earned afterwards count in full.

**Reliability tier.** Only shifts where attendance was recorded count: verified shifts and confirmed no-shows.
Released spots and unanswered offers do not. With no such outcome the tier is `new`. With at least three, and on-time
arrival for at least two of every three, it is `consistent`. Otherwise it is `building`.

### `PUT /volunteers/me/profile`

Sets how the signed-in volunteer appears on their Passport, on rosters and in standings. Volunteers only.

**Request and response `200`**: `{ "name": string, "avatar": string }`. `name` is 1 to 50 characters after trimming.
`avatar` is one of `coral`, `teal`, `yellow`, `blue`, `orange` or `pink`.

**Response `400`** when either is missing or invalid.

### `POST /volunteers/me/practice-runs`

Records one finished run of the Doors Open practice game. Volunteers only.

**Request**: `{ "seconds": number, "retries": number }`, whole numbers, `seconds` at least 1.

**Response `201`**: `{ runs, latest }`, as `practice` on the Passport.

### `GET /volunteers/standings`

Every volunteer by points, highest first. Volunteers only.

**Response `200`**: `{ "volunteerId": string, "name": string, "points": number, "tier": string | null }[]`

### `DELETE /demo/data`

Puts the demo back to its starting state. Any signed-in user. Like `GET /auth/demo-accounts`, this is for demo and
development servers only, and a production API should not have it.

The people keep their accounts and stay signed in, and get their starting names and avatars back. Everything else is
removed and loaded again, so ids of postings, tasks, slots and shifts from before the reset no longer exist.

**Response `204`** with no body.

The three demo endpoints answer `404` on a server that is not a demo.

### `GET /demo/mission`

The cast and details of the scripted Shift Missions scenario. Any signed-in user. Demo and development servers only.

**Response `200`**: `{ eventName, listingUrl, taskTitle, duties: string[], meetingPlace, meetTime, lateTime, hours, leadName, buddy, waitlist }`.
Times are 24-hour `HH:mm`. `buddy` holds the place when the scenario starts and `waitlist` is who is offered it
next, in order; each is `{ volunteerId, name }`. The scenario itself runs in the client and is not saved.

### `POST /demo/mission/stamps`

Records the scenario's verified shift as an event stamp in a volunteer's Passport. Any signed-in user. Demo and
development servers only.

**Request**: `{ "volunteerId": string, "onTime": boolean }`. The volunteer must be one of the mission's cast.

**Response `200`**: `{ "points": number, "tier": string | null }`, the volunteer's Passport totals with the stamp
counted. A volunteer is stamped once: a repeat request changes nothing and returns the same totals.

**Errors**: `400` when the volunteer is not in the mission.

### `GET /assistant`

Whether this server has a chat assistant. Volunteers only.

**Response `200`**: `{ "available": boolean }`. `false` on a server with no key for the model.

### `POST /assistant/messages`

Asks the assistant a question and streams its answer. Volunteers only. The server keeps no conversation, so the
client sends all of it each time.

**Request**: `{ "messages": [{ "role": "user" | "assistant", "text": string }] }`, oldest first. 1 to 20 messages,
the last from the user. A question is at most 1,000 characters.

**Response `200`** as `text/event-stream`. Each `text` event carries the next few words as `{ "text": string }`.
If the model fails part-way, the last event is an `error` event whose `text` is a message to show.

**Errors**: `400` when the conversation is not valid, `429` after 15 questions in 10 minutes, `503` on a server
with no assistant.
