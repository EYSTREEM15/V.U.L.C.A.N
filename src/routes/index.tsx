import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowRight,
  AudioLines,
  Check,
  ChevronDown,
  CircleHelp,
  Command,
  ExternalLink,
  EyeOff,
  Gauge,
  Mail,
  MessageCircle,
  Mic,
  Monitor,
  MoreHorizontal,
  Paperclip,
  Send,
  Settings2,
  ShieldCheck,
  Sparkles,
  Unplug,
  X,
  Zap,
} from "lucide-react";
import { useState, type FormEvent } from "react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Vulcan — Virtual Utility Logistically Correcting All Nonsense" },
      {
        name: "description",
        content:
          "Meet Vulcan, your lightweight AI assistant workspace. Chat on the web, review setup guidance, and connect your tools when ready.",
      },
      { property: "og:title", content: "Vulcan — Your assistant, in orbit" },
      {
        property: "og:description",
        content: "A lightweight web workspace for Virtual Utility Logistically Correcting All Nonsense.",
      },
    ],
  }),
  component: VulcanHome,
});

type ChatMessage = { role: "user" | "assistant"; text: string };

const initialMessages: ChatMessage[] = [
  {
    role: "assistant",
    text: "Hey! I’m Vulcan — Virtual Utility Logistically Correcting All Nonsense. Ask me something, or tell me what you’re trying to get done.",
  },
];

function assistantReply(prompt: string) {
  const text = prompt.toLowerCase();
  if (text.includes("screen") || text.includes("vision") || text.includes("screenshot")) {
    return "Screen vision is intentionally off in this lightweight preview. Your GT 710 has 2 GB of dedicated VRAM, so running a local vision model may be slow or unsupported. Paste text or describe what’s on screen for now; you can add an optional vision service later and benchmark it before enabling it.";
  }
  if (text.includes("discord") || text.includes("gmail") || text.includes("email")) {
    return "Discord and Gmail aren’t connected yet. To make that real, configure OAuth/API access in a secure backend, request only the scopes you need, store tokens as server-side secrets, then add explicit permission and confirmation flows. Never paste passwords or API tokens into this chat.";
  }
  if (text.includes("lag") || text.includes("slow") || text.includes("gpu")) {
    return "This preview uses a small CSS-animated orb and local interface state, not a local AI model, so it should be light on your GPU. Response speed depends on whichever AI service you connect later. Keep screen vision disabled unless a real-device test shows acceptable latency.";
  }
  if (text.includes("desktop") || text.includes("install")) {
    return "This repository currently contains the web app only; there isn’t a packaged desktop build yet. For the web preview, run `npm install` and `npm run dev`. A desktop edition needs a separate shell such as Tauri or Electron, plus its own packaging and permission review.";
  }
  return "I’m the Vulcan interface preview. This chat currently runs locally in your browser and doesn’t send your message to an AI service. Connect a backend model endpoint to enable real AI responses; keep credentials server-side.";
}

function VulcanHome() {
  const [messages, setMessages] = useState(initialMessages);
  const [draft, setDraft] = useState("");
  const [activeTab, setActiveTab] = useState<"Overview" | "Setup" | "Connections">("Overview");
  const [screenVision, setScreenVision] = useState(false);
  const [notice, setNotice] = useState("");

  function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setMessages((current) => [
      ...current,
      { role: "user", text },
      { role: "assistant", text: assistantReply(text) },
    ]);
    setDraft("");
  }

  function connectNotice(service: string) {
    setNotice(`${service} integration is not connected yet. Add OAuth and secure server-side token handling before enabling it.`);
    window.setTimeout(() => setNotice(""), 5000);
  }

  return (
    <main className="vulcan-shell min-h-screen bg-[#090b12] text-slate-100">
      <aside className="vulcan-sidebar hidden border-r border-white/[0.07] bg-[#0b0d15] lg:flex lg:flex-col">
        <a href="#home" className="flex items-center gap-3 px-6 py-6" aria-label="Vulcan home">
          <span className="vulcan-brand-mark"><Sparkles size={18} /></span>
          <span className="text-[15px] font-semibold tracking-wide">VULCAN</span>
        </a>
        <div className="px-4 pt-3">
          <p className="px-3 pb-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">Workspace</p>
          {(["Overview", "Setup", "Connections"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] transition ${activeTab === tab ? "bg-white/[0.08] text-white" : "text-slate-400 hover:bg-white/[0.04] hover:text-slate-200"}`}
            >
              {tab === "Overview" ? <Sparkles size={16} /> : tab === "Setup" ? <Command size={16} /> : <Unplug size={16} />}
              {tab}
              {tab === "Connections" && <span className="ml-auto size-1.5 rounded-full bg-amber-400" />}
            </button>
          ))}
        </div>
        <div className="mt-auto p-4">
          <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-300"><ShieldCheck size={14} className="text-emerald-400" /> Local preview</div>
            <p className="mt-2 text-[11px] leading-5 text-slate-500">Messages stay in this tab. No AI or external account is connected yet.</p>
          </div>
          <button type="button" onClick={() => setNotice("Settings are a preview. No account or model configuration is connected.")} className="mt-4 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs text-slate-400 hover:bg-white/[0.04]"><Settings2 size={15} /> Settings <MoreHorizontal size={16} className="ml-auto" /></button>
        </div>
      </aside>

      <section id="home" className="vulcan-main min-w-0">
        <header className="flex h-[68px] items-center justify-between border-b border-white/[0.07] px-5 sm:px-8">
          <div className="flex items-center gap-3 lg:hidden"><span className="vulcan-brand-mark size-8"><Sparkles size={15} /></span><span className="text-sm font-semibold tracking-widest">VULCAN</span></div>
          <div className="hidden items-center gap-2 text-[12px] text-slate-400 lg:flex"><span className="text-slate-600">Workspace</span><span>/</span><span className="text-slate-200">{activeTab}</span></div>
          <div className="ml-auto flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-[11px] text-slate-400"><span className="size-1.5 rounded-full bg-emerald-400" /> Web preview <ChevronDown size={13} /></div>
        </header>

        {activeTab === "Overview" && (
          <div className="mx-auto grid max-w-[1440px] gap-5 p-4 sm:p-7 xl:grid-cols-[minmax(0,1.15fr)_minmax(390px,0.85fr)] xl:p-9">
            <section className="flex min-h-[660px] flex-col overflow-hidden rounded-[26px] border border-white/[0.08] bg-[#0e111a]">
              <div className="flex items-center justify-between px-6 pt-6">
                <div><p className="text-[11px] font-medium uppercase tracking-[0.2em] text-slate-500">Your assistant</p><h1 className="mt-1 text-lg font-medium tracking-tight">Meet Vulcan</h1></div>
                <button type="button" aria-label="More assistant options" onClick={() => setNotice("Vulcan preview · lightweight orb animation · screen vision off")} className="rounded-lg p-2 text-slate-500 hover:bg-white/[0.05] hover:text-slate-200"><MoreHorizontal size={18} /></button>
              </div>
              <div className="vulcan-orb-stage relative mx-5 mt-5 flex min-h-[270px] flex-1 items-center justify-center overflow-hidden rounded-[22px] border border-white/[0.045] sm:min-h-[330px]">
                <div className="orb-grid" />
                <div className="orb-halo" />
                <div className="orb-ring orb-ring-a" />
                <div className="orb-ring orb-ring-b" />
                <div className="orb-ring orb-ring-c" />
                <div className="orb-sphere"><span className="orb-core" /><span className="orb-scan" /></div>
                <div className="orb-sparks" aria-hidden="true">{Array.from({ length: 22 }, (_, index) => <i key={index} style={{ "--i": index } as React.CSSProperties} />)}</div>
                <div className="absolute bottom-5 left-5 flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] text-slate-500"><span className="size-1.5 rounded-full bg-amber-400 shadow-[0_0_10px_#fbbf24]" /> Orb active</div>
                <div className="absolute right-5 top-5 rounded-full border border-white/[0.08] bg-black/20 px-2.5 py-1 text-[10px] text-slate-500"><Zap size={11} className="mr-1 inline text-amber-400" /> Lightweight mode</div>
              </div>
              <div className="grid grid-cols-2 gap-3 p-5 sm:p-6">
                <div className="rounded-2xl border border-white/[0.06] bg-white/[0.025] p-4"><div className="flex items-center gap-2 text-xs text-slate-300"><Gauge size={14} className="text-emerald-400" /> Performance</div><p className="mt-2 text-[11px] leading-5 text-slate-500">CSS orb only · no local model running</p></div>
                <button type="button" onClick={() => setScreenVision((value) => !value)} className="rounded-2xl border border-white/[0.06] bg-white/[0.025] p-4 text-left transition hover:border-white/[0.12]"><div className="flex items-center gap-2 text-xs text-slate-300">{screenVision ? <Monitor size={14} className="text-amber-300" /> : <EyeOff size={14} className="text-slate-500" />} Screen vision <span className={`ml-auto rounded-full px-2 py-0.5 text-[9px] ${screenVision ? "bg-amber-400/10 text-amber-300" : "bg-white/[0.05] text-slate-500"}`}>{screenVision ? "Optional" : "Off"}</span></div><p className="mt-2 text-[11px] leading-5 text-slate-500">{screenVision ? "Preview toggle only. No screen capture is implemented." : "Off to protect speed and orb quality."}</p></button>
              </div>
            </section>

            <section className="flex min-h-[660px] flex-col overflow-hidden rounded-[26px] border border-white/[0.08] bg-[#0e111a]">
              <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4 sm:px-6">
                <div className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-xl border border-amber-400/15 bg-amber-300/[0.08] text-amber-300"><MessageCircle size={16} /></span><div><h2 className="text-sm font-medium">Chat with Vulcan</h2><p className="mt-0.5 text-[10px] text-slate-500">Local interface preview · not connected to AI</p></div></div>
                <button type="button" aria-label="Clear chat" onClick={() => setMessages(initialMessages)} className="rounded-lg p-2 text-slate-500 hover:bg-white/[0.05] hover:text-slate-200"><X size={15} /></button>
              </div>
              <div className="flex-1 space-y-5 overflow-y-auto p-5 sm:p-6" aria-live="polite">
                {messages.map((message, index) => (
                  <div key={`${index}-${message.role}`} className={`flex gap-3 ${message.role === "user" ? "justify-end" : ""}`}>
                    {message.role === "assistant" && <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg border border-amber-300/10 bg-amber-300/[0.06] text-amber-300"><Sparkles size={13} /></span>}
                    <div className={`max-w-[88%] rounded-2xl px-4 py-3 text-[12px] leading-6 ${message.role === "user" ? "rounded-tr-md bg-violet-500/20 text-violet-50" : "rounded-tl-md border border-white/[0.055] bg-white/[0.025] text-slate-300"}`}>{message.text}</div>
                  </div>
                ))}
                <div className="pl-10 text-[10px] text-slate-600">Try asking about lag, screen vision, Discord, Gmail, or desktop setup.</div>
              </div>
              <form onSubmit={sendMessage} className="m-4 rounded-2xl border border-white/[0.09] bg-[#0a0c13] p-2 sm:m-5">
                <label htmlFor="vulcan-message" className="sr-only">Message Vulcan</label>
                <textarea id="vulcan-message" value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }} rows={2} placeholder="Message Vulcan…" className="block w-full resize-none bg-transparent px-3 py-2 text-xs leading-5 text-slate-200 outline-none placeholder:text-slate-600" />
                <div className="flex items-center justify-between px-1 pb-1 pt-2"><div className="flex items-center gap-1"><button type="button" aria-label="Attachments unavailable" onClick={() => setNotice("Attachments are not enabled in this preview.")} className="rounded-lg p-2 text-slate-600 hover:bg-white/[0.05]"><Paperclip size={14} /></button><button type="button" aria-label="Voice input unavailable" onClick={() => setNotice("Voice input is not enabled in this preview.")} className="rounded-lg p-2 text-slate-600 hover:bg-white/[0.05]"><Mic size={14} /></button><span className="ml-2 hidden items-center gap-1 text-[10px] text-slate-600 sm:flex"><AudioLines size={12} /> Shift + Enter for a new line</span></div><button type="submit" disabled={!draft.trim()} aria-label="Send message" className="grid size-8 place-items-center rounded-xl bg-violet-500 text-white transition hover:bg-violet-400 disabled:cursor-not-allowed disabled:opacity-40"><Send size={14} /></button></div>
              </form>
            </section>

            <section className="grid gap-4 sm:grid-cols-3 xl:col-span-2">
              <button type="button" onClick={() => setActiveTab("Setup")} className="flex items-start gap-3 rounded-2xl border border-white/[0.07] bg-[#0e111a] p-5 text-left transition hover:border-white/[0.13]"><span className="grid size-9 shrink-0 place-items-center rounded-xl bg-violet-400/10 text-violet-300"><Command size={16} /></span><span><span className="block text-xs font-medium">Run Vulcan</span><span className="mt-1 block text-[11px] leading-5 text-slate-500">Web steps and desktop status <ArrowRight size={12} className="ml-1 inline" /></span></span></button>
              <button type="button" onClick={() => setActiveTab("Connections")} className="flex items-start gap-3 rounded-2xl border border-white/[0.07] bg-[#0e111a] p-5 text-left transition hover:border-white/[0.13]"><span className="grid size-9 shrink-0 place-items-center rounded-xl bg-sky-400/10 text-sky-300"><Unplug size={16} /></span><span><span className="block text-xs font-medium">Connect your tools</span><span className="mt-1 block text-[11px] leading-5 text-slate-500">Discord and Gmail setup notes <ArrowRight size={12} className="ml-1 inline" /></span></span></button>
              <div className="flex items-start gap-3 rounded-2xl border border-white/[0.07] bg-[#0e111a] p-5"><span className="grid size-9 shrink-0 place-items-center rounded-xl bg-amber-400/10 text-amber-300"><EyeOff size={16} /></span><div><p className="text-xs font-medium">Screen vision</p><p className="mt-1 text-[11px] leading-5 text-slate-500">Off by default. Enable only after testing on your hardware.</p></div></div>
            </section>
          </div>
        )}

        {activeTab === "Setup" && <SetupPanel />}
        {activeTab === "Connections" && <ConnectionsPanel onConnect={connectNotice} />}
      </section>

      {notice && <div role="status" className="fixed bottom-5 left-1/2 z-50 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-start gap-3 rounded-xl border border-white/10 bg-[#1a1d27] px-4 py-3 text-xs leading-5 text-slate-200 shadow-2xl"><CircleHelp size={15} className="mt-0.5 shrink-0 text-amber-300" />{notice}<button type="button" aria-label="Dismiss" onClick={() => setNotice("")}><X size={14} /></button></div>}
    </main>
  );
}

function SetupPanel() {
  return (
    <div className="mx-auto max-w-4xl p-5 sm:p-9">
      <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-amber-300">Getting started</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Run Vulcan</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-400">The connected repository currently contains a web application. These steps run the web preview locally; a native desktop app has not been built in this project yet.</p>
      <div className="mt-7 grid gap-5 lg:grid-cols-2">
        <article className="rounded-2xl border border-white/[0.08] bg-[#0e111a] p-6"><div className="flex items-center gap-2 text-sm font-medium"><Monitor size={17} className="text-violet-300" /> Web app — available now</div><ol className="mt-5 space-y-4 text-xs leading-5 text-slate-400"><li><span className="mr-2 text-violet-300">01</span>Install Node.js (LTS) and Git.</li><li><span className="mr-2 text-violet-300">02</span>Clone <code className="rounded bg-white/[0.06] px-1.5 py-1 text-slate-300">https://github.com/EYSTREEM15/virtual-utility-logistically-correcting-all-n.git</code></li><li><span className="mr-2 text-violet-300">03</span>Open the project folder in a terminal.</li><li><span className="mr-2 text-violet-300">04</span>Run <code className="rounded bg-white/[0.06] px-1.5 py-1 text-slate-300">npm install</code> (or <code className="rounded bg-white/[0.06] px-1.5 py-1 text-slate-300">bun install</code>).</li><li><span className="mr-2 text-violet-300">05</span>Run <code className="rounded bg-white/[0.06] px-1.5 py-1 text-slate-300">npm run dev</code>, then open the local address Vite prints (usually <code className="rounded bg-white/[0.06] px-1.5 py-1 text-slate-300">http://localhost:5173</code>).</li><li><span className="mr-2 text-violet-300">06</span>For a production build, run <code className="rounded bg-white/[0.06] px-1.5 py-1 text-slate-300">npm run build</code>. Deploy the generated app with a host configured for TanStack Start/SSR.</li></ol></article>
        <article className="rounded-2xl border border-white/[0.08] bg-[#0e111a] p-6"><div className="flex items-center gap-2 text-sm font-medium"><Command size={17} className="text-amber-300" /> Desktop app — not packaged yet</div><p className="mt-4 text-xs leading-6 text-slate-400">There is no desktop launcher or installer in the current repository, so there are no honest desktop run steps yet. To make one, choose a desktop shell (Tauri is the lighter option; Electron is another), wrap this web UI, define safe permissions, then build and test an installer for your operating system.</p><div className="mt-4 rounded-xl border border-amber-300/10 bg-amber-300/[0.045] p-4 text-[11px] leading-5 text-amber-100/70"><ShieldCheck size={14} className="mr-2 inline text-amber-300" />Do not install an unofficial desktop binary. Only run a signed build from a source you trust.</div><p className="mt-4 text-[11px] leading-5 text-slate-500">The web chat in this preview is web-only. It does not add chat UI to a future desktop build automatically.</p></article>
      </div>
      <div className="mt-5 rounded-2xl border border-white/[0.07] bg-[#0e111a] p-5"><div className="flex items-center gap-2 text-xs font-medium"><Gauge size={15} className="text-emerald-300" /> Performance on your GT 710</div><p className="mt-2 text-xs leading-6 text-slate-500">The current orb is made from lightweight CSS gradients and transforms; it does not run a vision model or use a WebGL particle simulation. This should avoid the extra GPU load and orb-quality tradeoff described in your screenshot. Actual performance still depends on browser, drivers, and other apps. Screen vision is off by default; the toggle here is informational only and does not capture your screen.</p></div>
    </div>
  );
}

function ConnectionsPanel({ onConnect }: { onConnect: (service: string) => void }) {
  return (
    <div className="mx-auto max-w-4xl p-5 sm:p-9">
      <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-sky-300">Integrations</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Bring your tools in</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-400">Discord and Gmail are not connected in this preview. Each needs a secure, permission-based integration before Vulcan can read or send anything.</p>
      <div className="mt-7 grid gap-4 md:grid-cols-2">
        <IntegrationCard icon={<MessageCircle size={17} />} title="Discord" description="Create a Discord application and bot, invite it only to the server you choose, and grant the smallest set of permissions needed. Keep the bot token on a backend; never put it in browser code." onClick={() => onConnect("Discord")} />
        <IntegrationCard icon={<Mail size={17} />} title="Gmail" description="Set up a Google Cloud OAuth consent screen and Gmail API scopes. Start read-only, use OAuth consent, protect refresh tokens server-side, and request send permission only if you really need it." onClick={() => onConnect("Gmail")} />
      </div>
      <div className="mt-5 rounded-2xl border border-white/[0.07] bg-[#0e111a] p-5"><div className="flex items-center gap-2 text-xs font-medium"><ShieldCheck size={15} className="text-emerald-300" /> Before enabling an integration</div><ul className="mt-3 space-y-2 text-xs leading-5 text-slate-500"><li>• Use a backend/API route to perform authorized calls; never expose tokens or secret keys in frontend bundles.</li><li>• Ask for specific scopes, explain what Vulcan will do, and let users revoke access.</li><li>• Require user confirmation before sending messages, emails, or making consequential changes.</li><li>• Add secure token storage, error handling, audit logs, and privacy/deletion controls.</li></ul></div>
    </div>
  );
}

function IntegrationCard({ icon, title, description, onClick }: { icon: React.ReactNode; title: string; description: string; onClick: () => void }) {
  return <article className="rounded-2xl border border-white/[0.08] bg-[#0e111a] p-6"><div className="flex items-center justify-between"><span className="flex items-center gap-3 text-sm font-medium"><span className="grid size-9 place-items-center rounded-xl bg-white/[0.05] text-slate-300">{icon}</span>{title}</span><span className="rounded-full border border-white/[0.08] px-2.5 py-1 text-[10px] text-slate-500">Not connected</span></div><p className="mt-4 text-xs leading-6 text-slate-500">{description}</p><button type="button" onClick={onClick} className="mt-5 inline-flex items-center gap-2 rounded-lg border border-white/[0.09] px-3 py-2 text-xs text-slate-300 transition hover:bg-white/[0.05]">View setup notes <ExternalLink size={12} /></button></article>;
}
