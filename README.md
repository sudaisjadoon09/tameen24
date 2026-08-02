# EstateFlow AI

EstateFlow AI is a premium, white-label-ready real-estate lead-conversion product. It combines a public AI property concierge with a polished operations workspace for real-estate teams.

## What is included now

### Public concierge
- Premium responsive buyer, seller, investor, and showing chat experience
- Conversational intent qualification and lead routing
- Safe real-estate response rules (Fair Housing, legal/lending escalation, no invented listing facts)
- Conversation history sent to the server-side AI adapter
- Local, no-key demo replies when no model key has been configured

### Agency workspace
- Lead inbox with search, intent, status, budget, and assigned specialist
- Buyer, seller, and investor routing demonstration
- Automation command center with safe simulation mode
- Conversation intelligence dashboard
- Knowledge vault, team routing, and provider/compliance settings
- Leads persist in local browser storage for the demo

### Secure integrations
- Native Node server: no frontend secret exposure
- Server-side OpenRouter chat adapter
- Optional Google Apps Script connector for Google Sheets leads
- Health endpoint: `/api/health`

## Run locally — entirely free

Node 18+ is the only requirement.

```bash
cp .env.example .env
npm start
```

Open [http://localhost:8080](http://localhost:8080). With the sample empty `.env`, the product runs in safe demo mode with no API costs.

## Turn on real OpenRouter AI

1. Copy `.env.example` to `.env` if you have not already done so.
2. Add a client-owned OpenRouter key to `OPENROUTER_API_KEY`.
3. Set `OPENROUTER_MODEL` to an available model in that account. The example is a configurable free-model placeholder; availability can change on OpenRouter.
4. Restart `npm start`.

The key is read only by `server.js`; it is never placed in the browser or in git. For every paid client, use their own key/account or a metered agency account and track usage.

## Connect Google Sheets for live leads

1. Create a Google Sheet and copy its ID from the URL.
2. Open **Extensions → Apps Script**.
3. Copy `integrations/google-apps-script/Code.gs` into the editor.
4. Replace `PASTE_YOUR_GOOGLE_SHEET_ID_HERE` with the Sheet ID.
5. Deploy it as a **Web app**. The execution identity should be the Sheet owner. Choose the least-permissive access compatible with the deployment.
6. Add its deployment URL as `GOOGLE_SHEETS_WEBHOOK_URL` in `.env`.
7. Restart the server and submit a contact detail in the concierge chat to test it.

> Google Sheets is appropriate for the demo/early implementation. A production multi-client product should later use tenant-isolated Postgres/Supabase records, authenticated team members, encrypted secrets, audit logs, and a CRM integration.

## API endpoints

| Endpoint | Purpose |
| --- | --- |
| `GET /api/health` | Confirms server and integration mode |
| `POST /api/chat` | Server-side AI conversation; accepts `{ messages }` |
| `POST /api/leads` | Validated lead handoff; accepts name, email or phone, intent, summary, consent |

## Free mode vs production client implementation

| Capability | Free demo | Paid client implementation |
| --- | --- | --- |
| AI | Local safe demo; optional OpenRouter free model | Client-approved model and usage controls |
| Leads | Browser storage + optional Google Sheet | CRM / database with roles and audit logs |
| Follow-up | Visual safe simulation | Twilio SMS, email provider, consent management |
| Booking | Qualification/request experience | Calendly, Google/Outlook calendar, round robin |
| Listings | Curated knowledge cards | Approved IDX/MLS/provider feed where licensed |

## Safety requirements before US client launch

- Obtain explicit consent before SMS and support STOP/opt-out workflows.
- Apply Fair Housing-safe conversation rules and do not use protected-class data in routing or recommendations.
- Never claim listing availability, pricing, or market facts without an approved current data source.
- Use a human handoff for legal, tax, mortgage, accessibility, discrimination, or sensitive questions.
- Use a privacy policy, retention policy, authenticated staff access, rate limits, and production monitoring.

## Persistent lead workspace (current local deployment)

The local server keeps validated `POST /api/leads` submissions in `data/leads.json` (intentionally git-ignored). It also provides:

- `GET /api/leads` — retrieve locally persisted leads
- `PATCH /api/leads/:id` — update a lead's status, agent, budget, or location

This gives the demo a working persistent lead backend without an external service. For a real multi-client launch, replace this local file store with tenant-isolated Postgres/Supabase before collecting production customer data.
