# Roo Passport

**English** · [简体中文](#简体中文) · [日本語](#日本語)

Hacks of Kindness Hackathon Project.

> 面向悉尼 AI 社区（MLAI）的志愿者工作台：公平排班、活动前简报，以及跨活动的认可记录。
>
> シドニーの AI コミュニティ（MLAI）のためのボランティア管理ツール：公平なシフト割り当て、イベント前のブリーフィング、イベントをまたいだ実績の記録。

A volunteer workspace for an AI community (MLAI) in Sydney. It does three things:

- **Fair shift allocation.** Volunteers apply for a task, and organisers offer places from a scored leaderboard
  that shows why each person was chosen.
- **Briefings before the event.** A short quiz and game confirm the shift.
- **Recognition across events.** Each volunteer carries one **Passport** of verified shifts, points, badges and
  skills from event to event.

All the people in it are fictional, and it needs no API keys.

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

The two sides agree on one written contract, [`docs/api-contract.md`](docs/api-contract.md), which lists all 38
endpoints with their requests and responses.

| Part     | Built with                                                                                         |
| -------- | -------------------------------------------------------------------------------------------------- |
| Website  | React 19, TypeScript (strict), Vite, Tailwind CSS v4, React Router, TanStack Query, Zod            |
| API      | ASP.NET Core minimal APIs on .NET 10, Entity Framework Core                                        |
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

| Setting                            | Default                     | What it does                                                       |
| ---------------------------------- | --------------------------- | ------------------------------------------------------------------ |
| `VITE_API_BASE_URL`                | `http://localhost:5065/api` | Where the website sends its requests.                              |
| `VITE_SITE_URL`                    | empty                       | Optional. The site's public address, used for link preview images. |
| `VITE_LINKEDIN_ADD_TO_PROFILE_URL` | empty                       | Optional. A LinkedIn Add to Profile link, shown on certificates.   |

`npm run build` writes a static site to `frontend/dist`. Whatever serves it must send every address to
`index.html`, so that refreshing a page works.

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

| Address                      | Page                                                        |
| ---------------------------- | ----------------------------------------------------------- |
| `/sign-in`                   | Sign in, with the demo accounts                             |
| `/volunteer`                 | Choose a task and follow your shift                         |
| `/volunteer/briefing`        | The briefing quiz and the Skills Relay game                 |
| `/volunteer/missions`        | A practice game and the organiser demo scenario             |
| `/volunteer/awards`          | Tier, badges, points ledger and standings                   |
| `/volunteer/passport`        | The Passport and its share link                             |
| `/organiser`                 | Shift coverage, criteria, the leaderboard and event metrics |
| `/organiser/hiring`          | Open a new event for volunteers                             |
| `/certificates/:code`        | A read-only Passport snapshot. Public                       |
| `/certificates/shifts/:code` | A read-only certificate for one verified shift. Public      |

Volunteer pages need a volunteer account and organiser pages need an organiser account. Everything except
`/sign-in` and the two certificate pages needs a sign-in.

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

## Accessibility

The app works fully from the keyboard and has a skip link, visible focus rings, landmarks for screen readers and a
status line that announces the result of every action.

## Licence

The code is released under the [MIT licence](LICENSE). The MLAI mascot and the event cover images belong to their
owners and are not covered by it: see [Notes on the demo data](#notes-on-the-demo-data).

## 简体中文

Roo Passport 是 Hacks of Kindness 黑客松的参赛项目。以下是英文说明的中文概要，页面列表、代码结构和演示数据说明请见上方英文部分。

<details>
<summary>展开中文说明</summary>

### 项目简介

这是为悉尼 AI 社区（MLAI）打造的志愿者工作台，主要做三件事：

- **公平排班。** 志愿者申请任务，组织者根据带评分的排行榜发出邀请，并说明每个人入选的原因。
- **活动前简报。** 完成一个小测验和小游戏后，班次即被确认。
- **跨活动的认可。** 每位志愿者都有一本 **Passport（护照）**，记录已核实的班次、积分、徽章和技能，可以带到每一场活动。

项目中的人物均为虚构，运行时不需要任何 API 密钥。

### 工作原理

项目由三部分组成：在浏览器中运行的网站、负责业务规则的 API，以及保存数据的数据库。

- **网站（`frontend/`）** 是用 TypeScript 编写的 React 应用。它只负责显示页面和收集输入，所有数据都通过一个带类型的客户端向 API 请求，并且每个响应都会先经过格式校验。
- **API（`backend/`）** 是 ASP.NET Core Web API。所有重要的决定都在这里做出：谁有资格申请任务、申请者如何排名、有人退出时由谁补位，以及一个已核实的班次值多少积分。
- **数据库** 是用 Docker Compose 启动的 PostgreSQL。它只保存事实：人员、活动岗位、申请、班次和积分流水。积分、等级和徽章都是每次根据这些事实计算出来的，不会单独存储。

一次操作的过程：

1. **登录。** 网站把邮箱和密码发给 API，API 验证后返回一个随机令牌，之后的每个请求都带上它。
2. **请求。** 页面请求所需的数据，API 检查令牌和角色（志愿者或组织者）。
3. **决定。** 需要应用规则时，API 从数据库读取事实，执行规则并保存结果。
4. **显示。** 网站校验响应的格式后显示出来。

| 部分   | 使用的技术                                                                     |
| ------ | ------------------------------------------------------------------------------ |
| 网站   | React 19、TypeScript、Vite、Tailwind CSS v4、React Router、TanStack Query、Zod |
| API    | .NET 10 上的 ASP.NET Core、Entity Framework Core                               |
| 数据库 | Docker 中的 PostgreSQL 18                                                      |
| 测试   | 网站：Vitest 和 Mock Service Worker；API：xUnit 和真实的 PostgreSQL 容器       |

### 如何运行

需要 Node.js、.NET 10 SDK 和 Docker。

```bash
# 1. 数据库。在仓库根目录：
cp .env.example .env            # 然后在 .env 中设置 POSTGRES_PASSWORD
docker compose up -d --wait

# 2. API。在 backend/ 目录，只需设置一次，使用你设置的密码：
cd backend
dotnet user-secrets set "ConnectionStrings:Default" \
  "Host=localhost;Port=5432;Database=roo_passport;Username=roo;Password=<你的密码>" \
  --project src/RooPassport.Api
dotnet run --project src/RooPassport.Api     # http://localhost:5065

# 3. 网站。另开一个终端，在仓库根目录：
cd frontend
npm install
cp .env.example .env            # API 的地址
npm run dev                     # http://localhost:5173
```

API 第一次启动时会创建数据表并载入演示数据。

### 试用

登录页面列出三个演示账号，每个都有 **Sign in as …** 按钮。侧边栏的 **Reset demo** 可以把所有数据恢复到初始状态。

| 账号       | 角色   | 用途                           |
| ---------- | ------ | ------------------------------ |
| Maya Patel | 志愿者 | 第一次参加、还没有班次的新人   |
| Alex Chen  | 志愿者 | 经验丰富的签到负责人，记录完整 |
| Priya Nair | 组织者 | 发出邀请、签到、核实班次       |

三分钟体验：

1. **以 Maya 登录**，选择 _Check-in buddy_，勾选简报确认和一个可用时间段，然后提交。
2. **以 Priya 登录**，查看排行榜，拖动评分权重观察排名变化，然后点击 **Send suggested offers**。
3. **以 Maya 登录**，接受邀请并完成简报测验。班次随即确认，她会得到带验证码的活动通行证。
4. **以 Priya 登录**，在 **Scan volunteer pass** 中输入 Maya 的通行证验证码为她签到，然后点击 **Verify shift**。
5. **以 Maya 登录**，打开 **Awards** 和 **Passport**，查看积分、徽章和可分享的护照链接。

### 选人规则

分两步：先过门槛，再评分。

**门槛** 决定谁可以申请某个任务。_Check-in lead_ 需要有带队经验，_Check-in buddy_ 保留给还没有已核实班次的志愿者。

**评分** 对通过门槛的人按满分 100 分排名。

| 评分项     | 默认权重 | 衡量内容                         |
| ---------- | -------: | -------------------------------- |
| 可靠性     |       30 | 出勤率、准时率，以及很少退出班次 |
| 经验       |       20 | 已核实的活动次数，最多计 5 次    |
| 岗位匹配   |       20 | 是否选择了该任务并具备相应技能   |
| 可用时间   |       15 | 能覆盖多少个时间段               |
| 简报准备度 |        5 | 简报测验的平均得分               |
| 公平机会   |       10 | 等待班次的天数，最多计 30 天     |

组织者可以为每场活动调整权重。志愿者能看到自己被邀请的原因和分数。

### 积分、等级和徽章

只有组织者核实过的班次才能获得积分。

| 事项                                 | 积分 |
| ------------------------------------ | ---: |
| 完成一个已核实的班次                 |  +20 |
| 准时到场                             |  +10 |
| 帮助新人                             |  +10 |
| 获得组织者的好评                     |   +5 |
| 活动开始前 48 小时内退出已确认的班次 |   −5 |
| 迟到且没有提前说明                   |   −5 |
| 只能晚到，组织者把名额给了别人       |   −5 |
| 已确认的班次没有到场                 |  −20 |

- **等级：** 20 分为 Bronze，60 分为 Silver，110 分为 Gold。
- **徽章：** First Shift、Reliable Volunteer、Newcomer Mentor、Event Hero 和 Briefing Ace。

### 许可

代码以 [MIT 许可](LICENSE) 发布。MLAI 吉祥物和活动封面图片归各自的所有者所有，不在许可范围内。

</details>

## 日本語

Roo Passport は Hacks of Kindness ハッカソンのプロジェクトです。以下は英語版の要約です。ページ一覧、コード構成、デモデータの注記は上の英語版をご覧ください。

<details>
<summary>日本語の説明を開く</summary>

### 概要

シドニーの AI コミュニティ（MLAI）のためのボランティア管理ツールで、次の 3 つを行います。

- **公平なシフト割り当て。** ボランティアがタスクに応募し、主催者はスコア付きのリーダーボードからオファーを出します。選ばれた理由も表示されます。
- **イベント前のブリーフィング。** 短いクイズとゲームを終えると、シフトが確定します。
- **イベントをまたいだ実績の記録。** 各ボランティアは 1 冊の **Passport（パスポート）** を持ち、確認済みのシフト、ポイント、バッジ、スキルをイベントからイベントへ持ち運べます。

登場する人物はすべて架空で、API キーは必要ありません。

### 仕組み

プロジェクトは 3 つの部分でできています。ブラウザで動くウェブサイト、ルールを持つ API、データを保存するデータベースです。

- **ウェブサイト（`frontend/`）** は TypeScript で書かれた React アプリです。画面の表示と入力の受け取りだけを行います。データはすべて型付きのクライアントを通して API から取得し、レスポンスは使う前に必ず形式を検証します。
- **API（`backend/`）** は ASP.NET Core Web API です。重要な判断はすべてここで行います。誰がタスクに応募できるか、応募者の順位、辞退が出たときに誰が繰り上がるか、確認済みのシフトが何ポイントになるかなどです。
- **データベース** は Docker Compose で起動する PostgreSQL です。保存するのは事実だけです（人、募集、応募、シフト、ポイントの台帳）。ポイント、ティア、バッジは毎回その事実から計算され、別には保存されません。

操作の流れ：

1. **サインイン。** ウェブサイトがメールアドレスとパスワードを API に送ります。API は確認後にランダムなトークンを返し、以降のリクエストにはそのトークンを付けます。
2. **リクエスト。** ページが必要なデータを求め、API はトークンと役割（ボランティアか主催者か）を確認します。
3. **判断。** ルールが必要な場合、API はデータベースから事実を読み込み、ルールを実行して結果を保存します。
4. **表示。** ウェブサイトはレスポンスの形式を検証してから表示します。

| 部分         | 使用技術                                                                             |
| ------------ | ------------------------------------------------------------------------------------ |
| ウェブサイト | React 19、TypeScript、Vite、Tailwind CSS v4、React Router、TanStack Query、Zod       |
| API          | .NET 10 上の ASP.NET Core、Entity Framework Core                                     |
| データベース | Docker 上の PostgreSQL 18                                                            |
| テスト       | ウェブサイト：Vitest と Mock Service Worker。API：xUnit と実際の PostgreSQL コンテナ |

### 実行方法

Node.js、.NET 10 SDK、Docker が必要です。

```bash
# 1. データベース。リポジトリのルートで：
cp .env.example .env            # その後 .env で POSTGRES_PASSWORD を設定
docker compose up -d --wait

# 2. API。backend/ で一度だけ、設定したパスワードを使って：
cd backend
dotnet user-secrets set "ConnectionStrings:Default" \
  "Host=localhost;Port=5432;Database=roo_passport;Username=roo;Password=<パスワード>" \
  --project src/RooPassport.Api
dotnet run --project src/RooPassport.Api     # http://localhost:5065

# 3. ウェブサイト。別のターミナルで、リポジトリのルートから：
cd frontend
npm install
cp .env.example .env            # API の場所
npm run dev                     # http://localhost:5173
```

API は最初の起動時にテーブルを作成し、デモデータを読み込みます。

### 試してみる

サインイン画面に 3 つのデモアカウントがあり、それぞれに **Sign in as …** ボタンがあります。サイドバーの **Reset demo** ですべてを初期状態に戻せます。

| アカウント | 役割         | 用途                                         |
| ---------- | ------------ | -------------------------------------------- |
| Maya Patel | ボランティア | シフト経験のない初参加者                     |
| Alex Chen  | ボランティア | 経験豊富な受付リーダー。実績がそろっています |
| Priya Nair | 主催者       | オファーの送信、チェックイン、シフトの確認   |

3 分でできる体験：

1. **Maya でサインイン**し、_Check-in buddy_ を選び、ブリーフィングの確認と参加できる時間帯にチェックを入れて確定します。
2. **Priya でサインイン**し、リーダーボードを見て、評価基準のスライダーを動かして順位の変化を確かめ、**Send suggested offers** を押します。
3. **Maya でサインイン**し、オファーを受けてブリーフィングのクイズを終えます。シフトが確定し、コード付きのイベントパスが発行されます。
4. **Priya でサインイン**し、**Scan volunteer pass** に Maya のパスコードを入力してチェックインし、**Verify shift** を押します。
5. **Maya でサインイン**し、**Awards** と **Passport** を開いて、ポイント、バッジ、共有できるパスポートのリンクを確認します。

### 選考の仕組み

2 段階です。まず条件、次にスコアです。

**条件** は、誰がそのタスクに応募できるかを決めます。_Check-in lead_ にはリーダー経験が必要で、_Check-in buddy_ は確認済みのシフトがまだないボランティアのための枠です。

**スコア** は、条件を満たした人を 100 点満点で順位付けします。

| 評価基準           | 初期の重み | 測るもの                                   |
| ------------------ | ---------: | ------------------------------------------ |
| 信頼性             |         30 | 出席率、時間厳守、枠を返上する頻度の低さ   |
| 経験               |         20 | 確認済みのイベント数（最大 5 回まで）      |
| 役割との相性       |         20 | このタスクを選んだか、必要なスキルがあるか |
| 参加可能時間       |         15 | 対応できる時間帯の数                       |
| ブリーフィング準備 |          5 | ブリーフィングクイズの平均点               |
| 公平な機会         |         10 | シフトを待っている日数（最大 30 日まで）   |

主催者はイベントごとに重みを変更できます。ボランティアは、自分がオファーされた理由とスコアを見ることができます。

### ポイント、ティア、バッジ

ポイントは、主催者が確認したシフトでのみ獲得できます。

| 内容                                             | ポイント |
| ------------------------------------------------ | -------: |
| 確認済みのシフトを完了                           |      +20 |
| 時間どおりに到着                                 |      +10 |
| 初参加者を手助け                                 |      +10 |
| 主催者からの良い評価                             |       +5 |
| イベント開始 48 時間前を過ぎて確定済みの枠を返上 |       −5 |
| 連絡なしの遅刻                                   |       −5 |
| 遅れてしか参加できず、主催者が枠を他の人に回した |       −5 |
| 確定済みのシフトに来なかった                     |      −20 |

- **ティア：** 20 ポイントで Bronze、60 で Silver、110 で Gold。
- **バッジ：** First Shift、Reliable Volunteer、Newcomer Mentor、Event Hero、Briefing Ace。

### ライセンス

コードは [MIT ライセンス](LICENSE) で公開しています。MLAI のマスコットとイベントのカバー画像はそれぞれの権利者のもので、ライセンスの対象外です。

</details>
