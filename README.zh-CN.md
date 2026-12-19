# Roo Passport

[English](README.md) · **简体中文** · [日本語](README.ja.md)

Hacks of Kindness 黑客松参赛项目。

这是为悉尼 AI 社区（MLAI）打造的志愿者工作台，主要做三件事：

- **公平排班。** 志愿者申请任务，组织者根据带评分的排行榜发出邀请，并说明每个人入选的原因。
- **活动前简报。** 完成一个小测验和小游戏后，班次即被确认。
- **跨活动的认可。** 每位志愿者都有一本 **Passport（护照）**，记录已核实的班次、积分、徽章和技能，可以带到每一场活动。

项目中的人物均为虚构，运行时不需要任何 API 密钥。聊天助手是可选功能，需要一个密钥。

界面上的按钮、页面和徽章名称是英文，本文保留原文，方便对照。

## 工作原理

项目由三部分组成：在浏览器中运行的网站、负责业务规则的 API，以及保存数据的数据库。

![系统设计：浏览器中的网站通过 HTTP 向 API 发送 JSON，API 读写 Docker 中的 PostgreSQL](docs/system-design.svg)

**网站（`frontend/`）** 是用 TypeScript 编写的 React 应用。它只负责显示页面和收集输入。所有数据都通过一个带类型的客户端向 API 请求，每个响应在页面使用之前都会按预定格式校验，所以错误的响应只会显示一条错误信息，而不会让页面出错。

**API（`backend/`）** 是 ASP.NET Core Web API。所有重要的决定都在这里做出：谁有资格申请任务、申请者如何排名、有人退出时由谁补位，以及一个已核实的班次值多少积分。这些规则是单独一个项目里的纯 C# 代码，不含任何网页或数据库代码，所以每条规则都可以单独测试。

**数据库** 是用 Docker Compose 启动的 PostgreSQL。它只保存事实：人员、活动岗位、申请、班次和积分流水。志愿者的积分、等级和徽章等汇总数据，都是每次查询时根据这些事实计算出来的，因此永远不会和记录不一致。

有人使用应用时会发生什么：

1. **登录。** 网站把邮箱和密码发给 API。API 用保存的哈希值验证后返回一个随机令牌，网站在之后的每个请求中都带上它。
2. **请求。** 页面请求它需要的数据，例如某场活动的名单。API 检查令牌和角色：志愿者页面和组织者页面只对相应的角色作出响应。
3. **决定。** 凡是涉及规则的操作，例如发出邀请，API 都会从数据库读取事实，执行规则并保存结果。
4. **显示。** 网站校验响应的格式后把它显示出来。数据变更后，网站会重新加载受影响的数据，所以页面始终和数据库一致。

前后端遵循同一份书面约定 [`docs/api-contract.md`](docs/api-contract.md)，其中列出了全部 40 个接口及其请求和响应。

| 部分   | 使用的技术                                                                                         |
| ------ | -------------------------------------------------------------------------------------------------- |
| 网站   | React 19、TypeScript（严格模式）、Vite、Tailwind CSS v4、Motion、React Router、TanStack Query、Zod |
| API    | .NET 10 上的 ASP.NET Core minimal API、Entity Framework Core、OllamaSharp                          |
| 数据库 | Docker 中的 PostgreSQL 18                                                                          |
| 测试   | 网站使用 Vitest 和 Mock Service Worker；API 使用 xUnit 和真实的 PostgreSQL 容器                    |

网站的测试针对 API 的模拟实现运行，所以不需要后端。API 的测试会启动自己的临时 PostgreSQL，所以不会碰到开发用的数据库。

## 如何运行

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

API 第一次启动时会创建数据表并载入演示数据。拉取新的后端代码之后，请停止 API 再重新启动，否则新的接口会返回“Not Found”。

| 目录        | 内容                                                   | 更多说明                                               |
| ----------- | ------------------------------------------------------ | ------------------------------------------------------ |
| `frontend/` | React 网站：页面、功能模块、API 客户端及其测试。       | 本文件                                                 |
| `backend/`  | ASP.NET Core API：接口、业务规则、数据库表和演示数据。 | [`backend/README.md`](backend/README.md)（英文）       |
| `docs/`     | 前后端之间的约定：每个接口及其请求和响应。             | [`docs/api-contract.md`](docs/api-contract.md)（英文） |

### 检查

```bash
cd frontend && npm run check    # 类型、ESLint、Prettier、未使用的代码和测试
cd backend && dotnet test       # 需要 Docker 正在运行
```

GitHub Actions 会在每个拉取请求和 `main` 分支上运行这两项检查，以及构建和格式检查。工作流文件是 [`.github/workflows/ci.yml`](.github/workflows/ci.yml)。

### 网站设置

在 `frontend/.env` 中设置。它们在构建网站时读取。

| 设置                               | 默认值                      | 作用                                                  |
| ---------------------------------- | --------------------------- | ----------------------------------------------------- |
| `VITE_API_BASE_URL`                | `http://localhost:5065/api` | 网站把请求发往哪里。                                  |
| `VITE_SITE_URL`                    | 空                          | 可选。网站的公开地址，用于链接预览图片。              |
| `VITE_LINKEDIN_ADD_TO_PROFILE_URL` | 空                          | 可选。LinkedIn 的 Add to Profile 链接，显示在证书上。 |

`npm run build` 会把静态网站输出到 `frontend/dist`。托管它的服务器必须把所有地址都指向 `index.html`，这样刷新页面才能正常工作。

## 部署

应用用 Docker 运行在一台 Linux 服务器上，每次合并到 `main` 都会自动部署。

1. **构建。** `main` 上的检查通过后，GitHub Actions 构建两个镜像（API 和网站各一个），并发布到 GitHub Container Registry。
2. **部署。** 第二个工作流通过 SSH 登录服务器，拉取新镜像并重启有变化的容器，然后检查网站是否正常响应。
3. **提供服务。** Cloudflare Tunnel 让服务器主动连接到 Cloudflare，由 Cloudflare 处理 HTTPS，并把访客通过这条连接送到网站。服务器不需要为应用开放任何端口，数据库只有 API 能访问。

| 文件                           | 内容                                     |
| ------------------------------ | ---------------------------------------- |
| `docker-compose.prod.yml`      | 四个容器：数据库、API、网站和隧道。      |
| `.env.prod.example`            | 服务器的设置，不含任何密钥。             |
| `backend/Dockerfile`           | 构建 API 镜像。                          |
| `frontend/Dockerfile`          | 构建网站镜像，由 Caddy 提供服务。        |
| `frontend/Caddyfile`           | 提供网站、转发 `/api` 并设置安全响应头。 |
| `.github/workflows/deploy.yml` | 部署工作流。                             |

服务器、隧道和 GitHub 密钥的一次性设置步骤见 [`docs/deployment.md`](docs/deployment.md)（英文）。

## 试用

登录页面列出三个演示账号，每个都有 **Sign in as …** 按钮。侧边栏的 **Reset demo** 可以把所有数据恢复到初始状态。

| 账号       | 角色   | 用途                           |
| ---------- | ------ | ------------------------------ |
| Maya Patel | 志愿者 | 第一次参加、还没有班次的新人   |
| Alex Chen  | 志愿者 | 经验丰富的签到负责人，记录完整 |
| Priya Nair | 组织者 | 发出邀请、签到、核实班次       |

三分钟体验：

1. **以 Maya 登录**，选择 _Check-in buddy_，勾选简报确认和一个可用时间段，然后提交。
2. **以 Priya 登录**，查看排行榜，拖动评分权重的滑块观察排名变化，然后点击 **Send suggested offers**。
3. **以 Maya 登录**，接受邀请并完成简报测验。班次随即确认，她会得到一张带验证码的活动通行证。
4. **以 Priya 登录**，在 **Scan volunteer pass** 中输入 Maya 的通行证验证码为她签到，然后点击 **Verify shift**。
5. **以 Maya 登录**，打开 **Awards** 和 **Passport**，查看她的积分、徽章和可分享的护照链接。

还可以试试：

- **候补名单。** 以 Maya 登录并拒绝邀请。下一位符合条件的新人会自动收到这个名额的邀请。
- **晚到。** 以 Maya 登录并点击 **I can only arrive after briefing**。之后由 Priya 决定保留她的名额，还是把名额给下一个人。
- **新活动。** 以 Priya 登录，打开 **Hiring**，添加岗位和任务，设置权重并创建活动岗位。
- **其他活动。** 使用侧边栏的 **Event** 选择器。每场活动有自己的名单，而护照在所有活动之间共用。

### 页面

| 地址                                   | 页面                                             |
| -------------------------------------- | ------------------------------------------------ |
| `/`                                    | 落地页。公开。已登录的访客会直接进入自己的工作台 |
| `/sign-in`                             | 登录，带演示账号                                 |
| `/volunteer`                           | 选择任务并跟进你的班次                           |
| `/volunteer/briefing`                  | 简报测验和 Skills Relay 游戏                     |
| `/volunteer/missions`                  | 练习游戏和组织者演示场景                         |
| `/volunteer/awards`                    | 等级、徽章、积分流水和排名                       |
| `/volunteer/passport`                  | 护照及其分享链接                                 |
| `/organiser`                           | 班次覆盖情况、评分标准、排行榜和活动数据         |
| `/organiser/hiring`                    | 为志愿者开放一场新活动                           |
| `/certificates/:code`                  | 只读的护照快照。公开                             |
| `/certificates/shifts/:code`           | 单个已核实班次的只读证书。公开                   |
| `/terms`、`/privacy`、`/accessibility` | 使用条款、隐私声明和无障碍声明。公开             |

志愿者页面需要志愿者账号，组织者页面需要组织者账号。除落地页、`/sign-in`、两个证书页面和三个法律页面外，其他页面都需要登录。

## 选人规则

分两步：先过门槛，再评分。

**门槛** 决定谁可以申请某个任务。_Check-in lead_ 需要有带队经验，_Check-in buddy_ 保留给还没有已核实班次的志愿者。

**评分** 对所有通过门槛的人按满分 100 分排名。每个评分项的得分在 0 到 1 之间，乘以它的权重，总分再按比例换算，所以永远不会超过 100。

| 评分项     | 默认权重 | 衡量内容                         |
| ---------- | -------: | -------------------------------- |
| 可靠性     |       30 | 出勤率、准时率，以及很少退出班次 |
| 经验       |       20 | 已核实的活动次数，最多计 5 次    |
| 岗位匹配   |       20 | 是否选择了该任务并具备相应技能   |
| 可用时间   |       15 | 能覆盖多少个时间段               |
| 简报准备度 |        5 | 简报测验的平均得分               |
| 公平机会   |       10 | 等待班次的天数，最多计 30 天     |

组织者可以用滑块为每场活动调整权重。分数相同时，等待时间更长的人排在前面。建议邀请、单独邀请和自动补位使用的是同一个分数，志愿者可以看到自己被邀请的原因和分数。具体公式见 [`backend/src/RooPassport.Domain/Scoring.cs`](backend/src/RooPassport.Domain/Scoring.cs)。

## 积分、等级和徽章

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

每一次变动都是流水中的一条记录，并附有原因，Awards 页面会列出全部记录。拒绝邀请，或者提前 48 小时以上退出班次，都不扣分。积分不会低于零。

- **等级：** 20 分为 Bronze，60 分为 Silver，110 分为 Gold。
- **徽章：** First Shift、Reliable Volunteer（三次准时到场）、Newcomer Mentor、Event Hero（两个班次获得好评）和 Briefing Ace（测验的每道题都一次答对）。

## 代码在哪里

| 位置                           | 内容                                                |
| ------------------------------ | --------------------------------------------------- |
| `frontend/src/pages`           | 每个地址对应一个小组件。                            |
| `frontend/src/features`        | 页面的组成部分，每个功能一个目录，例如 `passport`。 |
| `frontend/src/api`             | 带类型的 API 客户端，以及校验每个响应的格式定义。   |
| `frontend/src/mocks`           | API 的模拟实现。只用于网站的测试。                  |
| `backend/src/*.Api`            | 接口、登录和角色。                                  |
| `backend/src/*.Domain`         | 纯 C# 的业务规则：评分、排名、资格、积分、徽章。    |
| `backend/src/*.Infrastructure` | 数据库表、迁移和演示数据。                          |

## 关于演示数据

- 四个**活动列表**（Hacks of Kindness、AI Engineer Melbourne 2027、Koalas After Dark 和 Beyond Earth）是真实的活动。每一个都链接到主办方自己的页面，本项目与这些主办方没有关联。封面图片归主办方所有，从主办方的网站加载，没有保存在本仓库中。如果图片无法加载，卡片会改为显示活动名称。由 Luma 托管的封面按卡片显示的尺寸请求，而不是原始尺寸。已经结束的活动会标注“Past event”，并排在尚未举行的活动之后。
- 该大会的上一届 **AI Engineer Sydney 2026** 出现在 Event 选择器中，并带有一份演示名单。它的签到岗位在 Skills Relay 中使用了大会公布的开幕日程（时间和演讲者以主办方 2026 年 12 月 11 日公布的内容为准），并链接到主办方的日程和购票页面。其中的来宾是虚构的。
- 侧边栏中的 **MLAI 吉祥物**（`frontend/public/mlai-mascot.png`）是 `https://mlai.au/press-kit/mascot-teal.png` 的缩小版，归 MLAI 所有。
- Community AI Night 和 AI Skills Workshop 是虚构的 MLAI 活动。它们的日期从演示数据加载的那一天算起：至少两周后的第一个星期四，以及至少六周后的第一个星期六。如果日期已过，点击 Reset demo 会把它们往后移。
- Sydney Festival、Vivid Sydney 和 City2Surf 是真实的悉尼活动，这里作为**演示名单**收录，并附有官方网站的链接。其中显示的班次时间、地点和岗位都是虚构的，没有声明任何日期，本项目与它们的主办方没有关联。

## 助手

志愿者在每个页面的角落都能看到 **Ask Roo** 按钮。点开后是一个聊天窗口，可以回答“我的班次在哪里、几点集合？”“离下一个等级还差多少积分？”这类问题。

- **根据记录回答。** API 只给模型三种查询，每一种都限定在已登录的志愿者本人：他们的 Passport、他们的班次，以及开放的活动。它引用的积分规则来自发放积分的同一份代码。
- **只读。** 它不能申请任务、释放班次，也不能修改任何内容。
- **可选。** 只有 API 配置了 Ollama API 密钥（`Assistant:ApiKey`）时它才会出现。模型运行在 [Ollama 的托管模型](https://ollama.com/cloud)上，通过 [OllamaSharp](https://github.com/awaescher/OllamaSharp) 调用，因此问题以及志愿者的班次和积分信息会发送给 Ollama。
- **有限额。** 每人 10 分钟内最多提 15 个问题，因为每次回答都会计入该密钥的费用。

回答由 AI 生成，可能出错，聊天窗口下方始终有这条提示。

## 设计与动效

- **统一的外观。** 每张卡片都是方角、深色描边并带硬朗偏移阴影的方块，沿用活动卡片的样式。“开放”“已确认”等状态是小号大写的纯文字标签，不再是彩色圆角标签。
- **按压。** 按钮、勾选框和活动卡片在指针悬停时会从页面上抬起，点击或轻触时被按回去。
- **入场。** 打开页面时卡片依次落下，数字逐步累加，进度条逐渐填满。
- **街机风。** 已获得的奖章以逐帧跳动的方式弹出，与像素画风一致。练习游戏开场时两扇门向两侧滑开；在主办方场景中，空出一个名额时覆盖情况的方块会抖动。
- **手机。** 侧边栏收进一个菜单按钮，轻触与点击有同样的按压效果。

动画使用 [Motion](https://motion.dev)。

## 无障碍

应用可以完全用键盘操作，并提供跳转到正文的链接、清晰可见的焦点框、供屏幕阅读器使用的页面区域标记，以及一条播报每次操作结果的状态信息。在设备上选择了“减弱动态效果”的用户不会看到任何移动。

## 许可

代码以 [MIT 许可](LICENSE) 发布。MLAI 吉祥物和活动封面图片归各自的所有者所有，不在许可范围内，详见[关于演示数据](#关于演示数据)。
