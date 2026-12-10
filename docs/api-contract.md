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

## Endpoints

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
