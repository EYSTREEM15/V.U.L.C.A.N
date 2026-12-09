# Vulcan — Virtual Utility Logistically Correcting All Nonsense

Vulcan's web workspace is a lightweight front-end preview built with TanStack Start, React, and CSS. The orb is animated with CSS; it does not use a WebGL particle engine, capture your screen, or run a local AI model. The chat is currently a local UI demo, not a connected AI assistant.

## Run the web app locally

1. Install Node.js (LTS) and Git. Bun is optional.
2. Clone this repository and enter its folder:

   ```sh
   git clone https://github.com/EYSTREEM15/virtual-utility-logistically-correcting-all-n.git
   cd virtual-utility-logistically-correcting-all-n
   ```

3. Install dependencies:

   ```sh
   npm install
   ```

   Or, if you use Bun:

   ```sh
   bun install
   ```

4. Start the development server:

   ```sh
   npm run dev
   ```

5. Open the local URL printed by Vite (typically `http://localhost:5173`). To check a production build, run `npm run build`.

## Desktop status

This repository does not currently include an Electron or Tauri shell, desktop launcher, or installer. The web development server is not a desktop application. A desktop edition would need a separate wrapper, operating-system packaging, permission review, and testing. The web-only chat interface does not automatically add chat to a future desktop edition.

## Performance and screen vision

The orb uses CSS gradients and transforms and is intended to be much lighter than a local vision model or a continuously rendered WebGL scene. The screen-vision toggle is only a UI explanation: this preview does not request screen-capture permission or analyze screenshots. For the NVIDIA GeForce GT 710 shown in the project reference, keep local screen-vision models disabled until tested on the actual machine; 2 GB dedicated VRAM can be limiting, and latency depends on model, CPU, drivers, and memory.

## Discord and Gmail

Neither service is connected yet. Real integrations require OAuth/API configuration and a secure server-side implementation. Keep bot tokens, OAuth credentials, and refresh tokens out of browser code; request minimum permissions; give users a way to revoke access; and ask for confirmation before Vulcan sends messages or emails. Do not paste credentials into chat or commit them to Git.

## Publishing

Use Lovable's publish/deploy workflow or configure a hosting provider that supports TanStack Start/SSR. Before publishing, connect a real AI backend if desired, put credentials in the host's secret manager, implement authentication and rate limits as appropriate, and set privacy/security disclosures accurately. The current chat demo does not transmit messages to a model.
