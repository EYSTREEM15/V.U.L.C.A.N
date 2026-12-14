# Vulcan — Virtual Utility Logistically Correcting All Nonsense

Vulcan is a web application built with TanStack Start, React, and CSS. Its web UI includes browser voice input/output, an AI chat endpoint, screen sharing for AI analysis, weather, Gmail, and Google Calendar API routes. AI and Google services require the environment configuration below. The orb is CSS animated; there is no Discord integration or desktop application.

## Run locally

Requirements: Node.js LTS, Git, and a modern browser.

```sh
git clone https://github.com/EYSTREEM15/V.U.L.C.A.N.git
cd V.U.L.C.A.N
npm install
npm run dev
```

Open the local URL printed by Vite. Stop the server with `Ctrl+C`. Run `npm run build` to create a production build.

## Configure AI

The server calls the Lovable AI gateway. Add `LOVABLE_API_KEY` to Lovable project secrets (or the local server environment). The optional `VULCAN_AI_MODEL` setting defaults to `google/gemini-2.5-flash`. Never expose API keys through `VITE_*` variables or commit them.

## Configure Google Gmail and Calendar

Create a Google Cloud OAuth client for a web application, enable the Gmail API and Google Calendar API, and add the exact callback URL to the OAuth client’s authorized redirect URIs:

```text
https://YOUR_PUBLISHED_HOST/api/google-callback
```

Set these server-side environment variables in the hosting provider's secret manager:

```text
GOOGLE_CLIENT_ID
GOOGLE_CLIENT_SECRET
GOOGLE_REDIRECT_URI
GOOGLE_SESSION_SECRET
```

`GOOGLE_REDIRECT_URI` must exactly match the authorized callback URL. Generate a strong `GOOGLE_SESSION_SECRET` (for example, `openssl rand -hex 32`). Vulcan uses OAuth state validation and an encrypted, HttpOnly cookie for Google tokens. The requested Google scopes include Gmail modify access and Calendar access. Google may require OAuth consent-screen configuration or verification before public use.

Gmail supports listing/searching messages, creating drafts, sending messages after confirmation, and API routes for label changes and moving messages to trash. Calendar routes support listing upcoming events and creating confirmed events. Gmail sending and destructive actions require explicit confirmation in the API request.

## Browser capabilities and privacy

- Voice recognition and speech output are browser features; support and permissions vary by browser. Start listening with the microphone control and say “Hey Vulcan.”
- Screen sharing is opt-in each time. A shared frame is sent to the configured AI gateway for analysis and is not stored by Vulcan.
- Weather uses Open-Meteo and browser location permission; if location is unavailable, the app uses London as a fallback.
- Gmail and Calendar data are accessed only after Google OAuth consent. Revoke access from your Google Account when no longer needed.

## Publishing

Use Lovable's publish/deploy workflow or a compatible TanStack Start host. Add all credentials as server-side secrets before enabling AI or Google integrations. The GitHub repository is source code, not itself a running public website.
