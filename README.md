# Vulcan — Virtual Utility Logistically Correcting All Nonsense

Vulcan is a web application built with TanStack Start and React. Its interface is a full-screen holographic console with a detailed Canvas 2D orb, status indicator, microphone and window controls, and a text input as a voice fallback. It gives one short greeting when opened, then stays quiet until the user asks something. It does not show weather, Gmail, Calendar, or screen-sharing buttons or panels.

The repository includes backend routes for AI chat, weather, Gmail, and Google Calendar. Gmail and Calendar actions are not currently exposed as voice commands in the interface, and the screen-sharing interface is not currently present. Do not treat those endpoints as user-ready features until they are configured, connected to the voice assistant, and tested. There is no Discord integration or desktop application.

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

When you connect, Google lets you choose which account to authorize; select the new Gmail account and approve the requested permissions. Vulcan can search and read messages, check unread inbox messages when asked, and prepare email sends or replies for your confirmation. Calendar routes support listing upcoming events and creating confirmed events. Gmail sending and destructive actions require explicit confirmation in the API request. Vulcan checks for unread messages when you ask; background or push notifications are not configured.

## Browser capabilities and privacy

- Voice recognition and speech output are browser features; support and permissions vary by browser. Vulcan gives one brief opening greeting, then stays quiet until asked. Press the microphone control to start listening, speak a request, and press it again to stop.
- Weather, Gmail, and Calendar backend routes require configuration and are not currently surfaced in the interface or connected to voice commands.

## Publishing

Use Lovable's publish/deploy workflow or a compatible TanStack Start host. Add all credentials as server-side secrets before enabling AI or Google integrations. The GitHub repository is source code, not itself a running public website.
