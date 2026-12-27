# PlawPlus

PlawPlus gives multi-pet households a daily checklist, a health record for each pet, and a care assistant that uses those records. Owners can check off breakfast, see which vaccine is due, and ask about a pet’s routine without retyping its diet, allergies or medications.

**Try it locally** · [Setup](#local-setup) · [Architecture](#architecture) · [Tests](#tests) · [Deployment](#deployment)

## What you can do

| Feature | Example |
| --- | --- |
| Pet profiles | Switch between pets, upload photos, and record allergies, diet, coat care and microchip details. |
| Food habits and daily timeline | Schedule meals by weekday and combine them with one-time, daily or weekly reminders. Check off a task or undo it for a specific date. |
| Browser alarms | Enable notifications and in-app alerts. The signed-in app checks every 30 seconds and remembers which items have fired that day. |
| Health Vault | Filter vaccines by pet, review due dates, manage active and completed medication courses, and plot weigh-ins on an SVG chart. |
| AI Assistant | Ask a question with up-to-date pet context, review a separate conversation per pet, or use Local Demo Mode without a provider key. |

## Stack

- **Client** — React, Vite, React Router DOM v6, Tailwind CSS, Axios and Lucide icons.
- **Server** — Node.js, Express, MongoDB and Mongoose. Both applications use JavaScript ES modules.
- **Security and media** — bcryptjs, JSON Web Tokens, Helmet, express-rate-limit, Multer and Sharp.
- **Integrations** — browser Notifications API and native Node fetch for OpenAI-compatible chat completions.

## Local setup

Use Node.js 24, npm and a running MongoDB instance. Replace `<repository-url>` with the URL of your clone source. If you already have the project, start in its root directory.

```sh
git clone <repository-url> PlawPlus
cd PlawPlus
cd server
npm ci
cp .env.example .env
node --input-type=module -e "import {randomBytes} from 'node:crypto'; console.log(randomBytes(48).toString('hex'))"
```

Paste the generated value into `JWT_SECRET` in `server/.env`. Check `MONGO_URI` before seeding. The demo account has a public password, so use a development database only. Keep an existing database URI if upgrading.

**Terminal 1** · From `server/`

```sh
npm run seed
npm run dev
```

**Terminal 2** · From the project root

```sh
cd client
npm ci
cp .env.example .env
npm run dev
```

Open [PlawPlus](http://localhost:5173) and sign in with **demo@plawplus.test** and **MapleMilo42!**. The [health endpoint](http://localhost:4000/api/health) should return `{"status":"ok","db":"connected"}`.

**Two-minute walkthrough** — Check off Maple’s breakfast, switch to Milo in Health Vault, then open Weight Tracker. Ask the assistant which vaccinations need attention. Switch pets to see how the context and conversation change. The demo includes four meals, two reminders, four vaccinations, two active medications and ten weigh-ins across both pets.

## Architecture

The React client sends credentialed requests to Express. Controllers derive the owner from the signed access token and scope MongoDB reads and writes to that owner. The API keeps pet records in MongoDB and image files on local disk.

| Area | Implementation and trade-off |
| --- | --- |
| Sessions | A 15-minute access token stays in memory. Axios coordinates concurrent refreshes using one request. A seven-day HTTP-only refresh cookie maps to a stored digest. Logout revokes the matching digest. |
| Daily progress | The [schedule controller](server/controllers/schedule.js) merges matching active meals and reminders in the browser’s time zone. A single MongoDB update toggles a local date in `completedDates`. This avoids a separate log collection, at the cost of arrays that grow over time. |
| Pet context | [petContextBuilder.js](server/utils/petContextBuilder.js) uses `Promise.all` to fetch the profile, active meals, vaccinations and active medications in parallel. It computes age and vaccine status, then builds a summary for the UI and a text block for the system prompt. |
| Conversation memory | The [assistant controller](server/controllers/assistant.js) persists each turn and sends at most eight recent messages, including the new question. A missing key, provider error or 15-second timeout selects a clearly labeled local response built from records. Local Demo Mode uses templates. |
| Weight history | The [SVG chart](client/src/components/WeightChart.jsx) maps dates and kilograms to coordinates. Native SVG keeps the chart responsive without a chart dependency. Writes sync the profile to the latest dated entry. Removing the last log leaves the profile weight intact. |
| Cleanup | [Pet deletion](server/controllers/pets.js) removes meals, reminders, vaccinations, medications, weights and chat messages using the same owner and pet IDs. It also removes the uploaded photo. These operations span collections and disk and are not transactional. |

### API map

All routes below use the `/api` prefix. Pet data requires a bearer token. Upload URLs are public to anyone who has the link.

| Route | Operations |
| --- | --- |
| `/auth` | POST register, login, refresh and logout. GET me. |
| `/pets` | List, create, fetch, edit and delete. Multipart uploads use the `photo` field. |
| `/meals`, `/reminders` | List, create, edit, delete and PATCH `/:id/toggle` with a local date. |
| `/schedule/today` | GET chronological items and completion counts. |
| `/vaccinations`, `/medications`, `/weights` | List, create, edit and delete. Use `petId` to filter. |
| `/health-vault/summary` | GET overdue and due-soon vaccine counts, active medication count and latest weights. |
| `/assistant/history`, `/assistant/chat` | GET or DELETE history by `petId`. POST a pet ID and a question of 1–1000 characters. |

## Environment variables

Only the API address belongs in the client build. Keep server secrets out of all `VITE_` variables.

| File | Variable | Default or example | Purpose |
| --- | --- | --- | --- |
| server/.env | `PORT` | `4000` | Express listening port |
| server/.env | `CLIENT_ORIGIN` | `http://localhost:5173` | Required exact browser origin, without a trailing slash |
| server/.env | `MONGO_URI` | `mongodb://127.0.0.1:27017/plawplus` | Required MongoDB connection |
| server/.env | `JWT_SECRET` | `replace-with-a-strong-random-secret` | Replace before startup with a random secret of at least 32 characters |
| server/.env | `NODE_ENV` | `development` | Set to `production` for secure cookies over HTTPS |
| server/.env | `TRUST_PROXY_HOPS` | `0` | Set only for a known, fixed number of trusted proxy hops |
| server/.env | `CROSS_SITE_COOKIE` | `false` | Set to `true` only for cross-site HTTPS deployments requiring SameSite=None and Secure |
| server/.env | `AI_API_URL` | `https://api.openai.com/v1/chat/completions` | Optional compatible endpoint |
| server/.env | `AI_API_KEY` | `your-api-key-here` | Empty and example keys enable Local Demo Mode. Use a private server key for live replies. |
| server/.env | `AI_MODEL` | `gpt-4o-mini` | Optional model identifier |
| client/.env | `VITE_API_URL` | `http://localhost:4000` | API base at build time. Defaults to localhost in development and `/api` in production. |

## Tests

From `server/`, run the three feature suites with Node’s test runner.

```sh
node --test schedule.test.js health.test.js assistant.test.js
```

Run `npm test` to include [security.test.js](server/security.test.js). It checks headers, payload and upload limits, cookie revocation, ownership, secret filtering and throttling. Each suite creates and drops a uniquely named test database. Use an isolated MongoDB instance with permission to create and drop test databases. The assistant suite uses a local mock and requires no provider key.

From `client/`, run `npm run build` to generate `dist/`. Use `npm start` for Vite’s local preview. Set `CLIENT_ORIGIN` to the preview origin when testing cookie flows.

## Deployment

1. **API** — Use `server/` as the service root. Install with `npm ci --omit=dev` and run `npm start`. Set production secrets, the exact frontend origin and the database URI. Check `/api/health` after startup.
2. **Frontend** — Build from `client/` with `npm ci && npm run build`. Publish `dist/` and rewrite client-side routes to `index.html`. For separate hosts, set `VITE_API_URL` before building. For a shared origin, proxy `/api` and `/uploads` to Express before applying the SPA rewrite.
3. **Storage** — Mount persistent storage at `server/uploads/` or the corresponding directory under the service root. Images are decoded, checked against their declared type and re-encoded as WebP. The limit is one JPEG, PNG or WebP up to 5 MiB per request.
4. **Traffic** — Use HTTPS and prefer same-site hosting. Browsers may block third-party cookies even with SameSite=None. The API accepts up to 1 MiB of JSON. Per 15 minutes the limits are 600 API requests per IP, 15 combined login and registration requests per IP, and 20 chat requests per account. Counters are process-local and reset on restart.
5. **Release checks** — Run both test commands and audit both dependency trees. The pinned React Router v6 line has outstanding npm advisories. Review them and plan a tested upgrade before public release.

### Operational limits

- Notifications require permission and an open, signed-in app. Suspended tabs and sleeping devices can miss alerts.
- Live AI sends the selected pet’s profile, care records and recent conversation to the configured provider. Clearing chat removes the local copy only. Guidance does not replace veterinary care.
- The demo uses local copies of two Unsplash photos in `client/public`. No external image service is needed.
