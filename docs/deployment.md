# Deployment

Roo Passport runs on one Linux server with Docker, at <https://roo-passport.dev>. Every merge to `main` deploys
itself.

## How it runs

```text
visitor -> Cloudflare (HTTPS) -> tunnel -> web -> api -> db
```

`docker-compose.prod.yml` starts four containers:

| Container | What it does                                                                                    |
| --------- | ----------------------------------------------------------------------------------------------- |
| `tunnel`  | Connects out to Cloudflare, which sends the domain's visitors down that connection to `web`.    |
| `web`     | Caddy. Serves the built website and passes `/api` and `/health` to `api`.                       |
| `api`     | The ASP.NET Core API. Creates or updates its tables as it starts.                               |
| `db`      | PostgreSQL. Only `api` can reach it. Its data is in the `db-data` volume and survives restarts. |

The server opens no ports to the internet for this. There is no shared proxy and no certificate on the server:
Cloudflare handles HTTPS, and visitors arrive through the tunnel. That lets the app share a server with other sites
that already use ports 80 and 443.

`web` also listens on `http://127.0.0.1:8082`, which can only be reached from the server itself. It is there for
checking the site without going through Cloudflare:

```bash
curl http://127.0.0.1:8082/health/ready     # Healthy
```

## How a deploy happens

1. A pull request is merged to `main`.
2. The **CI** workflow runs the checks, builds the `api` and `web` images, and publishes them to the GitHub
   Container Registry, tagged with the commit and with `latest`.
3. When CI passes, the **Deploy** workflow signs in to the server over SSH, copies `docker-compose.prod.yml` to
   `~/roo-passport`, pulls that commit's images and restarts the containers that changed.
4. It then checks that `db`, `api`, `web` and `tunnel` are running, that the site answers on the server, and that
   <https://roo-passport.dev/health/ready> answers through Cloudflare.

Deploy does nothing unless the repository variable `DEPLOY_ENABLED` is `true`.

If the last check fails with a 403 or a challenge page while the check on the server passes, the app is fine: a
Cloudflare security setting is stopping the workflow's request.

## Setting it up once

### 1. The tunnel, in Cloudflare

The domain must already be on Cloudflare.

1. In the Cloudflare dashboard, go to **Networking > Tunnels**, select **Create Tunnel** and name it `roo-passport`.
2. Copy the tunnel's token. Anyone who has it can run the tunnel, so treat it as a password.
3. On the tunnel, add a route of type **Published application**: hostname `roo-passport.dev` with the subdomain
   left empty, and service `http://web:80`. Cloudflare creates the DNS record itself. If it refuses because a record
   for the hostname already exists, delete that record and add the route again.

`web` in the service address is the container's name. The `tunnel` container is on the same Docker network, so it
finds it by that name.

### 2. The server

Docker with the Compose plugin must be installed. Then, as the user the workflow will sign in as:

```bash
mkdir -p ~/roo-passport && cd ~/roo-passport
umask 077
```

Create `~/roo-passport/.env.prod` from [`.env.prod.example`](../.env.prod.example), readable by its owner only.
On the server it has four lines:

```bash
POSTGRES_PASSWORD=          # openssl rand -hex 24
Demo__Password=roo-passport-demo
COMPOSE_PROFILES=live
TUNNEL_TOKEN=               # the token from step 1
```

The last two are what make this the live server. `COMPOSE_PROFILES=live` starts the `tunnel` container, and
`TUNNEL_TOKEN` tells it which tunnel to run. Without them the stack runs with no tunnel, which is how it is tested
on a computer.

To turn on the volunteers' chat assistant, add `Assistant__ApiKey=` with an Ollama API key as a fifth line. Without
it the site runs as before and the assistant is not shown.

### 3. GitHub

Make an SSH key pair for deploys only, and add its public half to `~/.ssh/authorized_keys` on the server. Then set
these on the repository, under **Settings > Secrets and variables > Actions**:

| Kind     | Name              | Value                                              |
| -------- | ----------------- | -------------------------------------------------- |
| Secret   | `SSH_HOST`        | The server's address.                              |
| Secret   | `SSH_USER`        | The user to sign in as.                            |
| Secret   | `SSH_PRIVATE_KEY` | The private half of the deploy key.                |
| Secret   | `SSH_KNOWN_HOSTS` | The server's host keys, from `ssh-keyscan <host>`. |
| Variable | `DEPLOY_ENABLED`  | `true`                                             |

The server needs no registry password of its own. Each deploy signs it in with a token that stops working when the
run ends, kept in `~/roo-passport/.docker` so it does not affect other projects on the server.

## Running it by hand

On the server, in `~/roo-passport`:

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod ps
docker compose -f docker-compose.prod.yml --env-file .env.prod logs --tail 50 api
docker compose -f docker-compose.prod.yml --env-file .env.prod restart web
```

Do not run `down -v` there: `-v` deletes the database.

To go back to an earlier version, re-run that commit's Deploy run from the repository's **Actions** tab.

## Trying the production setup on a computer

From the repository root, with Docker running:

```bash
cp .env.prod.example .env.prod              # then set POSTGRES_PASSWORD
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build
curl http://localhost:8082/health/ready     # Healthy
docker compose -f docker-compose.prod.yml --env-file .env.prod down -v
```

The tunnel does not start, because `COMPOSE_PROFILES` is not set.
