<a id="top"></a>
<div align="center">

<img src="./assets/banner.svg" alt="Furro: a daily pet care checklist" width="100%" />

**A daily checklist, health records and a care assistant for multi-pet homes.**

![React](https://img.shields.io/badge/React-Vite-ffa94d?logo=react&logoColor=white)
![Express](https://img.shields.io/badge/Express-Node_24-e8590c?logo=node.js&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-2b8a3e?logo=mongodb&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-CSS-8a5a3b?logo=tailwindcss&logoColor=white)

**[✨ Features](#-features)**  ·  **[🧠 Architecture](#-architecture)**  ·  **[🚀 Quick start](#-quick-start)**  ·  **[🧪 Quality](#-testing)**  ·  **[🌍 Deploy](#-deployment)**

</div>

Check off breakfast, see which vaccine is due, and ask about a pet’s routine without retyping its diet, allergies or medications.

## 📌 At a glance

| 🎯 Built for | 🧱 Stack | 🔐 Auth | 🤖 AI |
| :---: | :---: | :---: | :---: |
| Multi-pet homes | React · Express · MongoDB | JWT + refresh cookie | OpenAI-compatible, with local demo |

```mermaid
flowchart LR
    A[🐾 Add pets] --> B[🥣 Plan the day] --> C[✅ Check off] --> D[💉 Track health] --> E[💬 Ask the assistant]
```

---

## ✨ Features

<table>
<tr>
<td width="50%" valign="top"><h3>🪪 Pet profiles</h3>Switch between pets, upload photos, and record allergies, diet, coat care and microchip details.</td>
<td width="50%" valign="top"><h3>🥣 Daily timeline</h3>Schedule meals by weekday, add one-time, daily or weekly reminders, and check tasks off or undo them.</td>
</tr>
<tr>
<td valign="top"><h3>💉 Health Vault</h3>Review vaccine due dates, manage medication courses and plot weigh-ins on a chart.</td>
<td valign="top"><h3>💬 AI assistant</h3>Ask with current pet context, with a separate conversation per pet. Local Demo Mode needs no API key.</td>
</tr>
</table>

🔔 **Browser alarms:** the signed-in app checks every 30 seconds and remembers which items have fired that day.

---

## 🧠 Architecture

```mermaid
sequenceDiagram
    actor Owner
    participant App as React app
    participant API as Express API
    participant DB as MongoDB
    participant AI as AI provider
    Owner->>App: Ask about a pet
    App->>API: POST /api/assistant/chat
    API->>DB: Fetch profile, meals, vaccines, medications
    alt Live AI available
        API->>AI: Pet context and recent messages
        AI-->>API: Reply
    else No key, error or 15 s timeout
        API->>API: Labeled local reply from records
    end
    API->>DB: Save the conversation turn
    API-->>App: Answer
```

<details>
<summary><b>Design decisions and trade-offs</b></summary>
<br>

| Area | Approach |
| --- | --- |
| Sessions | 15-minute access token in memory and a 7-day HTTP-only refresh cookie mapped to a stored digest. Concurrent refreshes share one request. |
| Daily progress | The [schedule controller](server/controllers/schedule.js) toggles a local date in `completedDates`. No separate log collection, but arrays grow over time. |
| Pet context | [petContextBuilder.js](server/utils/petContextBuilder.js) loads records in parallel and builds both the UI summary and the prompt text. |
| Memory | The [assistant controller](server/controllers/assistant.js) sends at most eight recent messages. |
| Weight chart | [Native SVG](client/src/components/WeightChart.jsx), with no chart library. |
| Cleanup | [Pet deletion](server/controllers/pets.js) removes related records and the photo. It is not transactional. |

</details>

<details>
<summary><b>API map</b></summary>
<br>

All routes start with `/api`. Pet data needs a bearer token. Upload URLs are public to anyone with the link.

| Route | Operations |
| --- | --- |
| `/auth` | Register, login, refresh, logout, me |
| `/pets` | List, create, fetch, edit, delete (photo field: `photo`) |
| `/meals`, `/reminders` | CRUD and `PATCH /:id/toggle` with a local date |
| `/schedule/today` | Today’s items and completion counts |
| `/vaccinations`, `/medications`, `/weights` | CRUD, filtered by `petId` |
| `/health-vault/summary` | Due and overdue vaccines, active medications, latest weights |
| `/assistant/history`, `/assistant/chat` | Read or clear history, ask a question (1–1000 characters) |

</details>

**Configuration:** every variable is listed in the `.env.example` files. Keep secrets out of `VITE_` variables. For live replies, set a private `AI_API_KEY` on the server.

---

## 🚀 Quick start

You need **Node.js 24**, npm and a running **MongoDB** instance.

```sh
git clone <repository-url> Furro
cd Furro/server
npm ci
cp -n .env.example .env
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Paste the output into `JWT_SECRET` in `server/.env` and check `MONGO_URI`. Then:

```sh
# Terminal 1, inside server/
npm run seed
npm run dev

# Terminal 2, from the project root
cd client
npm ci
cp -n .env.example .env
npm run dev
```

Open <http://localhost:5173>. The demo login is defined by the seed script, and <http://localhost:4000/api/health> should report a connected database.

> [!WARNING]
> The demo account has a public password. Seed a development database only.

> [!TIP]
> **Two-minute tour:** check off Maple’s breakfast, switch to Milo in Health Vault, open Weight Tracker, then ask the assistant which vaccinations need attention.

---

## 🧪 Testing

```sh
cd server
npm test                 # includes the security suite
node --test schedule.test.js health.test.js assistant.test.js   # feature suites
```

Suites create and drop temporary databases, so use an isolated MongoDB instance. No AI key is needed.

---

## 🌍 Deployment

<details>
<summary><b>Production checklist</b></summary>
<br>

- [ ] **API:** from `server/`, run `npm ci --omit=dev` and `npm start` with production secrets, `NODE_ENV=production`, the exact `CLIENT_ORIGIN` and the database URI.
- [ ] **Frontend:** from `client/`, run `npm ci && npm run build`, publish `dist/` and rewrite routes to `index.html`. Set `VITE_API_URL` first for separate hosts, or proxy `/api` and `/uploads` on a shared origin.
- [ ] **Storage:** mount persistent storage for `server/uploads/`. One JPEG, PNG or WebP up to 5 MiB per request, re-encoded as WebP.
- [ ] **Traffic:** use HTTPS and prefer same-site hosting. JSON is limited to 1 MiB. Per 15 minutes: 600 API requests per IP, 15 login or signup requests per IP, 20 chats per account.
- [ ] **Release:** run tests and audit dependencies. The pinned React Router v6 line has outstanding npm advisories.

</details>

### Good to know

> [!IMPORTANT]
> - Alerts need permission and an open, signed-in app. Suspended tabs and sleeping devices can miss them.
> - Live AI sends the pet’s profile, care records and recent chat to your provider. Clearing chat removes only the local copy.
> - Guidance does not replace veterinary care.

<div align="center">

<img src="./assets/footer.svg" alt="A cat and a dog napping" width="100%" />

**[⬆ Back to top](#top)**

</div>
