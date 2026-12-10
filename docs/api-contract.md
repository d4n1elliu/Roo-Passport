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
