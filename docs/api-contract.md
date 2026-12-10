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

The mock's tokens only name a demo account. The backend will issue and verify real tokens, and nothing in the
frontend depends on what a token contains.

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

| Field  | Type                         | Notes                                 |
| ------ | ---------------------------- | ------------------------------------- |
| `id`   | string                       |                                       |
| `name` | string                       |                                       |
| `role` | `"volunteer" \| "organiser"` | Decides which pages the user can open |

**Response `401`**: problem details, when the token is missing or not recognised.

### `DELETE /auth/session`

Signs out. **Response `204`** with no body. The frontend discards its token whether or not this request succeeds.

### `GET /auth/demo-accounts`

Lists ready-made accounts for the sign-in screen. This is for demo and development servers only. A production API
should not have this endpoint: any error response hides the demo section and leaves the sign-in form.

**Response `200`**: `DemoAccount[]`

| Field         | Type                         | Notes                         |
| ------------- | ---------------------------- | ----------------------------- |
| `name`        | string                       |                               |
| `role`        | `"volunteer" \| "organiser"` |                               |
| `description` | string                       | One line shown under the name |
| `email`       | string                       | Sent to `POST /auth/session`  |
| `password`    | string                       | Sent to `POST /auth/session`  |

### `GET /events`

Lists the events that volunteers can browse.

**Response `200`**: `Event[]`

| Field        | Type                                      | Notes                                            |
| ------------ | ----------------------------------------- | ------------------------------------------------ |
| `id`         | string                                    |                                                  |
| `name`       | string                                    |                                                  |
| `kind`       | `"hackathon" \| "conference" \| "meetup"` |                                                  |
| `startDate`  | string, `YYYY-MM-DD`                      |                                                  |
| `endDate`    | string, `YYYY-MM-DD`                      | Same as `startDate` for a one-day event          |
| `startTime`  | string `HH:mm`, or null                   | null when the organiser has only published dates |
| `endTime`    | string `HH:mm`, or null                   | null when no finish time is published            |
| `venue`      | string                                    |                                                  |
| `listingUrl` | string, absolute URL                      | The organiser's own page. Opened in a new tab.   |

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
    "listingUrl": "https://luma.com/hxduf68y"
  }
]
```

### `GET /postings/{postingId}`

One posting: the event, its time slots and its roles. Volunteers only.

**Response `200`**: `Posting`

| Field        | Type             | Notes                                                            |
| ------------ | ---------------- | ---------------------------------------------------------------- |
| `id`         | string           |                                                                  |
| `eventName`  | string           |                                                                  |
| `host`       | string           |                                                                  |
| `date`       | ISO date \| null | `null` when the organiser's own listing is the only source       |
| `listingUrl` | URL \| null      | The organiser's own page, for events this app keeps a roster for |
| `meetTime`   | `HH:mm`          | When volunteers meet, local to the venue                         |
| `hours`      | number           | Approximate length of a shift                                    |
| `slots`      | `Slot[]`         |                                                                  |
| `roles`      | `Role[]`         |                                                                  |

`Slot`

| Field       | Type    | Notes                               |
| ----------- | ------- | ----------------------------------- |
| `id`        | string  |                                     |
| `label`     | string  |                                     |
| `startTime` | `HH:mm` |                                     |
| `endTime`   | `HH:mm` |                                     |
| `isMain`    | boolean | The window every role is needed for |

`Role`

| Field              | Type           | Notes                                                             |
| ------------------ | -------------- | ----------------------------------------------------------------- |
| `id`               | string         |                                                                   |
| `title`            | string         |                                                                   |
| `group`            | string         |                                                                   |
| `summary`          | string         |                                                                   |
| `skill`            | string         |                                                                   |
| `requirement`      | string         | Who the role is for, in words                                     |
| `duties`           | string[]       | The briefing points                                               |
| `meetingPlace`     | string         |                                                                   |
| `filled`           | boolean        | A filled role still takes applications, as a waitlist             |
| `applicantCount`   | number         |                                                                   |
| `ineligibleReason` | string \| null | Why the signed-in volunteer cannot apply, or `null` when they can |

**Response `403`** for an organiser account. **Response `404`** for an unknown posting.

### `GET /postings/{postingId}/participation`

Where the signed-in volunteer stands with a posting. Volunteers only.

**Response `200`**: `Participation`

| Field         | Type                  | Notes                                                      |
| ------------- | --------------------- | ---------------------------------------------------------- |
| `application` | `Application` \| null | Kept after an offer is made                                |
| `shift`       | `Shift` \| null       |                                                            |
| `released`    | boolean               | `true` once they have handed a shift back for this posting |

`Shift`

| Field           | Type                                                     | Notes                                               |
| --------------- | -------------------------------------------------------- | --------------------------------------------------- |
| `id`            | string                                                   |                                                     |
| `roleId`        | string                                                   |                                                     |
| `status`        | `"offered" \| "confirmed" \| "checked-in" \| "verified"` |                                                     |
| `offerReason`   | string                                                   | Why this volunteer was chosen, with the match score |
| `late`          | boolean                                                  |                                                     |
| `briefingScore` | number \| null                                           | `null` until the briefing is done                   |
| `pointsAwarded` | number \| null                                           | `null` until an organiser verifies the shift        |

### `POST /postings/{postingId}/applications`

Applies for a role. Volunteers only.

**Request**

| Field                  | Type     | Notes          |
| ---------------------- | -------- | -------------- |
| `roleId`               | string   |                |
| `slotIds`              | string[] | At least one   |
| `briefingAcknowledged` | boolean  | Must be `true` |

**Response `201`**: `Application`

| Field     | Type     | Notes                           |
| --------- | -------- | ------------------------------- |
| `roleId`  | string   |                                 |
| `slotIds` | string[] | In the posting's own slot order |

**Response `400`** when the body is invalid. **Response `409`** when the volunteer has already applied, has released
a shift at this posting, or is not eligible for the role.

### `DELETE /postings/{postingId}/applications/mine`

Withdraws the signed-in volunteer's application. **Response `204`**, also when there was nothing to withdraw.

### `POST /shifts/{shiftId}/release`

Hands a shift back. The place is offered to the next eligible applicant straight away. Only the volunteer who holds
the shift can call the three shift endpoints: anyone else gets `404`.

**Response `200`**

| Field        | Type           | Notes                                                               |
| ------------ | -------------- | ------------------------------------------------------------------- |
| `replacedBy` | string \| null | Name of the volunteer now offered the place, or `null` if nobody is |

**Response `409`** once the shift is checked in or verified.

### `POST /shifts/{shiftId}/check-in`

Checks the volunteer in. **Response `200`**: `Shift`. **Response `409`** unless the shift is confirmed.

### `PUT /shifts/{shiftId}/late`

Sets or clears the running-late flag.

**Request**: `{ "late": boolean }`

**Response `200`**: `Shift`. **Response `409`** unless the shift is confirmed.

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

**Response `200`**: `{ "id": string, "eventName": string }[]`

### `GET /postings/{postingId}/roster`

The organiser's view of a posting. Organisers only, as are the next five endpoints.

**Response `200`**: `Roster`

| Field            | Type             | Notes |
| ---------------- | ---------------- | ----- |
| `postingId`      | string           |       |
| `eventName`      | string           |       |
| `date`           | ISO date \| null |       |
| `applicantCount` | number           |       |
| `roles`          | `RosterRole[]`   |       |

`RosterRole`

| Field         | Type                  | Notes                                                                        |
| ------------- | --------------------- | ---------------------------------------------------------------------------- |
| `id`          | string                |                                                                              |
| `title`       | string                |                                                                              |
| `requirement` | string                |                                                                              |
| `shift`       | `RosterShift` \| null | `null` while the role is open                                                |
| `candidates`  | `Candidate[]`         | Who could be offered the role now, best match first. Empty once it is filled |

`RosterShift`: `{ id, volunteerName, status, offerReason, late }`, with `status` as in `Shift`.
`Candidate`: `{ volunteerId, name, total }`, where `total` is the match score out of 100.

### `GET /postings/{postingId}/weights`

How much each selection criterion counts for this posting.

**Response `200`**: `Weights`, an object with one whole number from 0 to 50 for each of `reliability`, `experience`,
`fit`, `availability`, `briefing` and `fairness`. Scores are normalised by the total, so it need not be 100.

### `PUT /postings/{postingId}/weights`

Replaces the weights. **Request** and **Response `200`**: `Weights`. **Response `400`** when a weight is out of range.

### `GET /postings/{postingId}/leaderboard`

Every applicant, ranked by match score. Ties break by days waiting, then by name.

**Query**: `scoreAgainst` (optional), a role id. Without it each applicant is scored against the role they chose.

**Response `200`**: `LeaderboardRow[]`

| Field         | Type            | Notes                                                                                                                                           |
| ------------- | --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `rank`        | number          | From 1                                                                                                                                          |
| `volunteerId` | string          |                                                                                                                                                 |
| `name`        | string          |                                                                                                                                                 |
| `daysWaiting` | number          |                                                                                                                                                 |
| `scoredRole`  | `{ id, title }` | The role this row is scored against                                                                                                             |
| `chosenRole`  | `{ id, title }` |                                                                                                                                                 |
| `slotLabels`  | string[]        | The time slots they offered                                                                                                                     |
| `total`       | number          | 0 to 100                                                                                                                                        |
| `scores`      | object          | One number from 0 to 1 per criterion, before weighting                                                                                          |
| `metrics`     | object          | `events`, `hours`, `committed`, `attended`, `released`, `noShows`, and `showUp`, `punctuality`, `briefingAverage` (each `null` without history) |
| `standing`    | object          | What the organiser can do about this applicant. See below                                                                                       |

`standing.kind` is one of `"can-offer"`, `"has-shift"` (with `roleTitle` and `status`), `"released"`, `"ineligible"`
(with `reason`) or `"role-filled"`.

### `POST /postings/{postingId}/offers`

Offers a role to one volunteer.

**Request**: `{ "roleId": string, "volunteerId": string }`

**Response `201`**: `{ "roleTitle": string, "volunteerName": string, "score": number }`

**Response `409`** when the role is already filled or the volunteer cannot be offered it any more.

### `POST /postings/{postingId}/offers/suggested`

Offers every open role to its top-ranked eligible applicant. Nobody is offered two roles.

**Response `200`**: `{ "offers": Offer[] }`, each as in the response above. The list is empty when nothing could be offered.

### `POST /shifts/{shiftId}/verification`

An organiser confirms a checked-in shift happened. This is the only thing that adds points to a Passport.

**Request**: `{ "onTime": boolean, "mentored": boolean, "feedback": boolean }`

**Response `200`**: `{ "pointsAwarded": number }`. **Response `409`** unless the shift is checked in.

### `GET /shifts/{shiftId}/briefing`

The briefing scenarios for the signed-in volunteer's own shift.

**Response `200`**: `{ "roleTitle": string, "scenarios": Scenario[] }`

`Scenario`: `{ prompt, options: string[], answer, coaching }`, where `answer` is the index of the right option.

### `POST /shifts/{shiftId}/briefing`

Records the briefing result and confirms the shift.

**Request**: `{ "score": number }`, the scenarios answered correctly on the first try.

**Response `200`**: `Shift`. **Response `409`** unless the shift is still only offered.

### `GET /volunteers/me/passport`

The signed-in volunteer's portable record. Volunteers only.

**Response `200`**: `Passport`

| Field       | Type                   | Notes                                                                                                      |
| ----------- | ---------------------- | ---------------------------------------------------------------------------------------------------------- |
| `name`      | string                 |                                                                                                            |
| `memberNo`  | string                 |                                                                                                            |
| `points`    | number                 |                                                                                                            |
| `hours`     | number                 |                                                                                                            |
| `tier`      | string \| null         | `null` below the first tier                                                                                |
| `nextTier`  | `{ name, at }` \| null | `null` at the top tier                                                                                     |
| `tiers`     | `{ name, at }[]`       | Every tier, lowest first                                                                                   |
| `badges`    | object[]               | `{ id, name, how, earned }`                                                                                |
| `skills`    | object[]               | `{ name, verified }`. Verified means used on a verified shift                                              |
| `records`   | object[]               | Verified shifts, oldest first: `{ eventName, date, roleTitle, hours, points, onTime, mentored, feedback }` |
| `briefings` | object[]               | Oldest first: `{ eventName, roleTitle, score, outOf }`                                                     |

### `GET /volunteers/standings`

Every volunteer by points, highest first. Volunteers only.

**Response `200`**: `{ "volunteerId": string, "name": string, "points": number, "tier": string | null }[]`

### `DELETE /demo/data`

Puts the demo back to its starting state. Any signed-in user. Like `GET /auth/demo-accounts`, this is for demo and
development servers only, and a production API should not have it.

**Response `204`** with no body.
