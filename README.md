# EstateFlow AI

A premium, zero-cost-first real-estate AI concierge demo for agency sales.

## Run locally

No npm install is required for the current interactive product demo:

```bash
cd build
python3 -m http.server 8080
```

Then open `http://localhost:8080`.

## Current demo capabilities

- Premium buyer, seller, and investor AI-concierge experience
- Conversational qualification and simulated human routing
- Lead capture into an in-browser lead inbox (saved in browser `localStorage`)
- Premium admin workspace: leads, automations, intelligence, knowledge, team routing, and settings
- Compliance-first real-estate UX
- Responsive UI
- Safe demo automation mode—no messages are actually sent and no secrets are required

## Before a live client deployment

Do **not** put an OpenRouter or any provider API key in browser JavaScript. A production deployment needs a backend endpoint, environment variables, authentication, database, provider integrations, and consent/compliance review.

The next implementation stage will add a secure server-side OpenRouter adapter and a Google Apps Script/Sheets lead connector using client-owned credentials.
