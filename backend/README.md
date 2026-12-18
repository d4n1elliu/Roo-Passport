# Roo Passport API

The backend for Roo Passport: an ASP.NET Core Web API on .NET 10 with PostgreSQL. It is being built to the contract
in [`docs/api-contract.md`](../docs/api-contract.md), which the frontend's mock follows too.

All 38 endpoints of the contract are there, each tested against PostgreSQL. The table under
[Endpoints](#endpoints) lists them. The frontend uses this API by default.

## Run it

You need the .NET 10 SDK and Docker.

```bash
# From the repository root: start PostgreSQL.
cp .env.example .env          # then choose a POSTGRES_PASSWORD in .env
docker compose up -d --wait

# From backend/: tell the API how to reach the database, once. Use the password you chose.
cd backend
dotnet user-secrets set "ConnectionStrings:Default" \
  "Host=localhost;Port=5432;Database=roo_passport;Username=roo;Password=<your password>" \
  --project src/RooPassport.Api

dotnet run --project src/RooPassport.Api    # http://localhost:5065
```

In development the API prepares the database as it starts: it creates or updates the tables, then loads the demo
data if the database holds none. The first start on an empty database logs one failed query for
`__EFMigrationsHistory`. That is the check for whether the tables exist yet, and it is expected.

The connection string is kept by `dotnet user-secrets`, outside the repository. In production set the
`ConnectionStrings__Default` environment variable instead.

| Address                | What it answers                                                     |
| ---------------------- | ------------------------------------------------------------------- |
| `GET /health/live`     | `200` while the process is running. It does not touch the database. |
| `GET /health/ready`    | `200` when the database answers, `503` when it cannot be reached.   |
| `/api/...`             | The contract's endpoints. See [Endpoints](#endpoints).              |
| `GET /openapi/v1.json` | The OpenAPI description of the API. Served in development only.     |

## Check it

```bash
dotnet build                        # warnings are errors
dotnet test                         # needs Docker running: the database tests start their own PostgreSQL
dotnet format --verify-no-changes   # formatting and code style
```

## Settings

| Setting                     | Where it comes from                                        | What it is                                                                         |
| --------------------------- | ---------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `ConnectionStrings:Default` | User secrets, or an environment variable                   | The PostgreSQL connection string. The API will not start without it.               |
| `Cors:AllowedOrigins`       | `appsettings.json`, or environment variables               | The frontend addresses allowed to call the API from a browser.                     |
| `Database:MigrateOnStartup` | `appsettings.json`, or environment variables               | `true` prepares the database as the API starts. On in development, off otherwise.  |
| `Demo:Password`             | `appsettings.Development.json`, or an environment variable | The demo accounts' shared password. Unset, they cannot sign in and are not listed. |
| `Assistant:ApiKey`          | User secrets, or an environment variable                   | An Ollama API key. Unset, there is no chat assistant and the frontend hides it.    |
| `Assistant:Model`           | User secrets, or an environment variable                   | The Ollama cloud model that answers. It must support tools. Default `gpt-oss:20b`. |

In development the frontend's dev server, `http://localhost:5173`, is allowed.

## Signing in

`POST /api/auth/session` checks the email and password and returns a random token. The frontend sends it back as
`Authorization: Bearer <token>`, and everything under `/api` needs one unless the endpoint says otherwise.

- **Passwords** are stored as salted PBKDF2 hashes, made by ASP.NET Core's own password hasher.
- **Tokens** are stored as SHA-256 hashes in the `sessions` table, so a copy of the database signs nobody in. A
  session lasts seven days, and signing out deletes it.
- **Demo accounts.** Maya, Alex and Priya share the password in `Demo:Password`. It is the one the frontend's mock
  already publishes, not a secret, and each start of the API sets it on those three accounts. To run a server without
  demo accounts, leave the setting unset.
- **Roles.** A user is a volunteer or an organiser. The role travels with the signed-in request, ready for the
  endpoints that are open to one of them only.

## Endpoints

Every path is under `/api`, and each needs a signed-in user unless the table says otherwise. Their shapes are in
[`docs/api-contract.md`](../docs/api-contract.md).

| Endpoint                                                                                                                                                                   | Who can call it                           |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| `POST /auth/session`, `DELETE /auth/session`, `GET /auth/demo-accounts`                                                                                                    | Anyone                                    |
| `GET /auth/session`                                                                                                                                                        | Any signed-in user                        |
| `GET /events`                                                                                                                                                              | Any signed-in user                        |
| `GET /postings`                                                                                                                                                            | Any signed-in user                        |
| `POST /postings`                                                                                                                                                           | Organisers                                |
| `GET /postings/{postingId}`                                                                                                                                                | Volunteers                                |
| `GET /postings/{postingId}/weights`, `PUT /postings/{postingId}/weights`                                                                                                   | Organisers                                |
| `GET /role-templates`                                                                                                                                                      | Organisers                                |
| `GET /postings/{postingId}/participation`, `POST /postings/{postingId}/applications`, `DELETE /postings/{postingId}/applications/mine`                                     | Volunteers                                |
| `POST /shifts/{shiftId}/release`, `PUT /shifts/{shiftId}/late`, `POST /shifts/{shiftId}/late-arrival`, `GET /shifts/{shiftId}/briefing`, `POST /shifts/{shiftId}/briefing` | The volunteer who holds the shift         |
| `PUT /shifts/{shiftId}/late-arrival/decision`, `POST /shifts/{shiftId}/removal`, `POST /shifts/{shiftId}/verification`                                                     | Organisers                                |
| `GET /postings/{postingId}/roster`, `GET /postings/{postingId}/leaderboard`, `GET /postings/{postingId}/metrics`                                                           | Organisers                                |
| `POST /postings/{postingId}/offers`, `POST /postings/{postingId}/offers/suggested`                                                                                         | Organisers                                |
| `GET /postings/{postingId}/intake/{passportCode}`, `POST /postings/{postingId}/intake`, `POST /postings/{postingId}/check-ins`                                             | Organisers                                |
| `GET /volunteers/me/metrics`, `GET /volunteers/me/passport`, `PUT /volunteers/me/profile`, `POST /volunteers/me/practice-runs`, `GET /volunteers/standings`                | Volunteers                                |
| `DELETE /demo/data`, `GET /demo/mission`, `POST /demo/mission/stamps`                                                                                                      | Any signed-in user, on a demo server only |
| `GET /assistant`, `POST /assistant/messages`                                                                                                                               | Volunteers                                |

The code for each area is its own folder in `src/RooPassport.Api`: `Auth`, `Events`, `Postings`, `Applications`, `Shifts`, `Selection`, `Volunteers`, `Demo` and `Assistant`. `Selection/SelectionBoard.cs` holds one posting with everyone who could take a place at it, and every offer, replacement and ranking goes through it. An endpoint talks to
the database directly and calls `RooPassport.Domain` for every decision a business rule makes.

The demo endpoints exist only when `Demo:Password` is set, as it is in development. Without it they answer `404`,
so a production server cannot have its data reset. `DELETE /demo/data` removes everything except the people and
their sign-ins, then loads the starting data again.

### The assistant

`POST /assistant/messages` sends a volunteer's question to one of Ollama's hosted models through
[OllamaSharp](https://github.com/awaescher/OllamaSharp) and streams the answer back. The model is given three
lookups, each tied to the signed-in volunteer in `Assistant/AssistantTools.cs`: their Passport, their shifts and the
open events. It can read and cannot change anything. One person may ask 15 questions in 10 minutes and the whole
server answers 400 a day, because each answer is charged to the key.

To try it in development, create a key at <https://ollama.com/settings/keys> and store it outside the repository:

```bash
dotnet user-secrets set "Assistant:ApiKey" "<your key>" --project src/RooPassport.Api
```

## Layout

| Where                                    | What it holds                                                                   |
| ---------------------------------------- | ------------------------------------------------------------------------------- |
| `src/RooPassport.Api`                    | The web API: startup, health checks and, later, the endpoints.                  |
| `src/RooPassport.Domain`                 | The business rules and the entities, as plain C# with no framework or database. |
| `src/RooPassport.Infrastructure`         | The database: table mapping, migrations and the demo data.                      |
| `tests/RooPassport.Api.Tests`            | Tests that run the API in memory.                                               |
| `tests/RooPassport.Domain.Tests`         | A test for every business rule.                                                 |
| `tests/RooPassport.Infrastructure.Tests` | Tests that migrate and seed a real PostgreSQL in Docker.                        |
| `dotnet-tools.json`                      | The version of the `dotnet ef` migrations tool.                                 |
| `Directory.Build.props`                  | Build settings every project shares.                                            |
| `Directory.Packages.props`               | The version of every NuGet package, in one place.                               |

## Business rules

`RooPassport.Domain` holds the same rules as the frontend's `frontend/src/rules`, and its tests repeat the frontend's
case for case, so both sides give the same answer. Change a rule in both places.

| Rule          | What it decides                                                                      |
| ------------- | ------------------------------------------------------------------------------------ |
| `Points`      | What a verified shift is worth, and the Bronze, Silver and Gold tiers.               |
| `Ledger`      | Merits and demerits, what counts as a late release, and the running balance.         |
| `Badges`      | How far a volunteer is towards each badge.                                           |
| `Metrics`     | Show-up rate, punctuality, no-shows and briefing average from a volunteer's history. |
| `Reliability` | Whether a record is new, building or consistent.                                     |
| `Eligibility` | Who a task is open to.                                                               |
| `Scoring`     | The six criterion scores for an applicant, and the weighted match score out of 100.  |
| `Ranking`     | The order applicants are listed in.                                                  |

## Database

Entity Framework Core maps the entities in `RooPassport.Domain/Entities` to PostgreSQL. Tables and columns are
`snake_case`, and a value from a fixed list is stored as the same words the API contract uses, such as `checked-in`.

| Table                                                         | What it holds                                                                      |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `users`, `volunteer_profiles`                                 | Everyone in the demo, and what is known about each volunteer.                      |
| `sessions`                                                    | Who is signed in. Holds a hash of each token, never the token.                     |
| `event_listings`                                              | The events page.                                                                   |
| `postings`, `posting_slots`, `posting_tasks`                  | An event opened for volunteers: its time windows and tasks, with each task's quiz. |
| `applications`, `application_also_tasks`, `application_slots` | Who asked for which task, and when they are available.                             |
| `shifts`, `departures`                                        | Places offered and followed through, and volunteers who left a posting.            |
| `shift_records`, `ledger_entries`, `briefing_scores`          | The Passport: verified shifts, merits and demerits, and quiz results.              |
| `role_templates`, `role_template_tasks`                       | Roles kept to start later postings from.                                           |
| `practice_runs`                                               | Finished practice runs.                                                            |

After changing an entity or its mapping, write a migration and commit it. The command does not need a database:

```bash
dotnet tool restore     # once, to install dotnet ef
dotnet ef migrations add <Name> --project src/RooPassport.Infrastructure --startup-project src/RooPassport.Infrastructure
```

To start again from the demo data, wipe the database from the repository root with `docker compose down -v`, start
it with `docker compose up -d --wait`, and run the API.

The demo data is the same as the frontend mock's, with two differences. Every volunteer has an email address, where
the mock gives one to its three accounts only. Ids are generated, where the mock uses fixed words such as `ai-night`.
