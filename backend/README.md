# Roo Passport API

The backend for Roo Passport: an ASP.NET Core Web API on .NET 10 with PostgreSQL. It is being built to the contract
in [`docs/api-contract.md`](../docs/api-contract.md), which the frontend's mock already follows.

So far it starts, reports its health, answers errors in the contract's format and accepts requests from the
frontend's address. The business rules are written and tested, and no endpoint uses them yet. The database tables and
the contract's endpoints come next.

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

The connection string is kept by `dotnet user-secrets`, outside the repository. In production set the
`ConnectionStrings__Default` environment variable instead.

| Address                | What it answers                                                     |
| ---------------------- | ------------------------------------------------------------------- |
| `GET /health/live`     | `200` while the process is running. It does not touch the database. |
| `GET /health/ready`    | `200` when the database answers, `503` when it cannot be reached.   |
| `GET /openapi/v1.json` | The OpenAPI description of the API. Served in development only.     |

## Check it

```bash
dotnet build                        # warnings are errors
dotnet test                         # needs no database
dotnet format --verify-no-changes   # formatting and code style
```

## Settings

| Setting                     | Where it comes from                          | What it is                                                           |
| --------------------------- | -------------------------------------------- | -------------------------------------------------------------------- |
| `ConnectionStrings:Default` | User secrets, or an environment variable     | The PostgreSQL connection string. The API will not start without it. |
| `Cors:AllowedOrigins`       | `appsettings.json`, or environment variables | The frontend addresses allowed to call the API from a browser.       |

In development the frontend's dev server, `http://localhost:5173`, is allowed.

## Layout

| Where                            | What it holds                                                  |
| -------------------------------- | -------------------------------------------------------------- |
| `src/RooPassport.Api`            | The web API: startup, health checks and, later, the endpoints. |
| `src/RooPassport.Domain`         | The business rules as plain C#, with no framework or database. |
| `tests/RooPassport.Api.Tests`    | Tests that run the API in memory.                              |
| `tests/RooPassport.Domain.Tests` | A test for every business rule.                                |
| `Directory.Build.props`          | Build settings every project shares.                           |
| `Directory.Packages.props`       | The version of every NuGet package, in one place.              |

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
