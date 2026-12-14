import { createFileRoute } from "@tanstack/react-router";
import {
  CalendarDays,
  Camera,
  Check,
  CloudSun,
  Mail,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  Moon,
  Power,
  RotateCcw,
  Send,
  Sun,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { FormEvent, useEffect, useRef, useState } from "react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "V.U.L.C.A.N." },
      { name: "description", content: "Virtual Utility Logistically Correcting All Nonsense." },
    ],
  }),
  component: VulcanConsole,
});

interface BrowserSpeechResultSet {
  length: number;
  [index: number]: {
    isFinal: boolean;
    [index: number]: { transcript: string };
  };
}

interface BrowserSpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  resultIndex: number;
  onresult: ((event: { resultIndex: number; results: BrowserSpeechResultSet }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

declare global {
  interface Window {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  }
}

function VulcanConsole() {
  const [status, setStatus] = useState<"IDLE" | "SLEEPING" | "OFFLINE">("IDLE");
  const [minimized, setMinimized] = useState(false);
  const [input, setInput] = useState("");
  const [caption, setCaption] = useState("Online. I'm listening.");
  const [conversation, setConversation] = useState<
    Array<{ role: "user" | "assistant"; content: string }>
  >([]);
  const [listening, setListening] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [capturing, setCapturing] = useState(false);
  const [gmailConnected, setGmailConnected] = useState(false);
  const [gmailOpen, setGmailOpen] = useState(false);
  const [gmailQuery, setGmailQuery] = useState("");
  const [gmailMessages, setGmailMessages] = useState<
    Array<{
      id: string;
      snippet?: string;
      payload?: { headers?: Array<{ name: string; value: string }> };
    }>
  >([]);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [calendarEvents, setCalendarEvents] = useState<
    Array<{
      id: string;
      summary?: string;
      start?: { dateTime?: string; date?: string };
      end?: { dateTime?: string; date?: string };
    }>
  >([]);
  const [weather, setWeather] = useState<{
    temperature?: number;
    code?: number;
    wind?: number;
  } | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const sendMessageRef = useRef<((text: string, image?: string) => Promise<void>) | null>(null);
  const listeningRef = useRef(listening);
  const statusRef = useRef(status);
  listeningRef.current = listening;
  statusRef.current = status;

  useEffect(() => {
    fetch("/api/gmail")
      .then((response) => response.status === 200)
      .then(setGmailConnected)
      .catch(() => setGmailConnected(false));

    const loadWeather = async (latitude: number, longitude: number) => {
      try {
        const response = await fetch(`/api/weather?lat=${latitude}&lon=${longitude}`);
        if (!response.ok) return;
        const data = (await response.json()) as {
          current?: { temperature_2m?: number; weather_code?: number; wind_speed_10m?: number };
        };
        setWeather({
          ...(data.current?.temperature_2m !== undefined
            ? { temperature: data.current.temperature_2m }
            : {}),
          ...(data.current?.weather_code !== undefined ? { code: data.current.weather_code } : {}),
          ...(data.current?.wind_speed_10m !== undefined
            ? { wind: data.current.wind_speed_10m }
            : {}),
        });
      } catch {
        setWeather(null);
      }
    };
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => void loadWeather(coords.latitude, coords.longitude),
        () => void loadWeather(51.5074, -0.1278),
        { maximumAge: 300000 },
      );
    }

    const params = new URLSearchParams(window.location.search);
    if (params.get("gmail") === "connected") setGmailConnected(true);
  }, []);

  useEffect(() => {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) return;
    const recognition = new Recognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";
    recognition.onresult = (event) => {
      let finalText = "";
      let interimText = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i]?.[0];
        if (!result) continue;
        const text = result.transcript.trim();
        if (event.results[i]?.isFinal) finalText += text;
        else interimText += text;
      }
      if (interimText) setCaption(interimText);
      if (!finalText) return;
      const wakeText = finalText.toLowerCase();
      const wakeMatch = wakeText.match(/(?:hey\s+)?vulcan(?:[,.!:\s]+)?(.*)$/);
      if (wakeMatch) {
        listeningRef.current = true;
        setListening(true);
        statusRef.current = "IDLE";
        setStatus("IDLE");
        const command = wakeMatch[1]?.trim();
        if (command) void sendMessageRef.current?.(command);
      } else if (listeningRef.current) {
        void sendMessageRef.current?.(finalText);
      }
    };
    recognition.onerror = () => {
      listeningRef.current = false;
      setListening(false);
    };
    recognition.onend = () => {
      if (listeningRef.current && statusRef.current === "IDLE") {
        try {
          recognition.start();
        } catch {
          listeningRef.current = false;
          setListening(false);
        }
      }
    };
    recognitionRef.current = recognition;
    return () => {
      recognition.stop();
    };
  }, []);

  const speak = (text: string) => {
    if (!voiceEnabled || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1;
    utterance.pitch = 0.95;
    window.speechSynthesis.speak(utterance);
  };

  const sendMessage = async (text: string, image?: string) => {
    const cleanText = text.trim();
    if (!cleanText && !image) return;
    if (status === "SLEEPING" || status === "OFFLINE") setStatus("IDLE");
    setConversation((current) => [
      ...current,
      { role: "user", content: cleanText || "Please analyze this screen." },
    ]);
    setCaption(cleanText || "Analyzing the shared screen...");
    setInput("");
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: cleanText, image, history: conversation }),
      });
      const data = (await response.json()) as { reply?: string; error?: string };
      const reply = data.reply || data.error || "I could not complete that request.";
      setConversation((current) => [...current, { role: "assistant", content: reply }]);
      setCaption(reply);
      speak(reply);
    } catch {
      const reply = "The assistant service is unavailable.";
      setConversation((current) => [...current, { role: "assistant", content: reply }]);
      setCaption(reply);
      speak(reply);
    }
  };
  sendMessageRef.current = sendMessage;

  const toggleListening = () => {
    const recognition = recognitionRef.current;
    if (!recognition) {
      setCaption("Voice recognition is not supported in this browser.");
      return;
    }
    if (listening) {
      listeningRef.current = false;
      recognition.stop();
      setListening(false);
      setCaption("Voice listening paused.");
      return;
    }
    try {
      recognition.start();
      listeningRef.current = true;
      setListening(true);
      setCaption('Listening. Say "Hey Vulcan".');
    } catch {
      listeningRef.current = false;
      setListening(false);
    }
  };

  const captureScreen = async () => {
    if (!navigator.mediaDevices?.getDisplayMedia) {
      setCaption("Screen capture is not supported in this browser.");
      return;
    }
    setCapturing(true);
    let stream: MediaStream | null = null;
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      const video = document.createElement("video");
      video.srcObject = stream;
      await video.play();
      const canvas = document.createElement("canvas");
      canvas.width = Math.min(video.videoWidth, 1280);
      canvas.height = Math.min(video.videoHeight, 720);
      const context = canvas.getContext("2d");
      context?.drawImage(video, 0, 0, canvas.width, canvas.height);
      const image = canvas.toDataURL("image/jpeg", 0.72);
      await sendMessage(
        "Describe this shared screen and identify anything that needs attention.",
        image,
      );
    } catch {
      setCaption("Screen sharing was cancelled or denied.");
    } finally {
      stream?.getTracks().forEach((track) => track.stop());
      setCapturing(false);
    }
  };

  const submitMessage = (event: FormEvent) => {
    event.preventDefault();
    void sendMessage(input);
  };

  const loadGmail = async () => {
    if (!gmailConnected) {
      window.location.href = "/api/google-auth";
      return;
    }
    const response = await fetch(
      `/api/gmail?action=messages&q=${encodeURIComponent(gmailQuery)}&max=10`,
    );
    if (!response.ok) return;
    const data = (await response.json()) as { messages?: typeof gmailMessages };
    setGmailMessages(data.messages || []);
  };

  const loadCalendar = async () => {
    if (!gmailConnected) {
      window.location.href = "/api/google-auth";
      return;
    }
    const response = await fetch("/api/calendar");
    if (!response.ok) {
      setCaption("Could not load Google Calendar events.");
      return;
    }
    const data = (await response.json()) as { events?: typeof calendarEvents };
    setCalendarEvents(data.events || []);
    setCalendarOpen(true);
  };

  const createCalendarEvent = async () => {
    const summary = window.prompt("Event title");
    if (!summary) return;
    const start = window.prompt("Start date and time (ISO 8601, e.g. 2026-12-15T10:00:00-05:00)");
    if (!start) return;
    const end = window.prompt("End date and time (ISO 8601)");
    if (!end) return;
    if (!window.confirm(`Create "${summary}" in your Google Calendar?`)) return;
    const response = await fetch("/api/calendar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ summary, start, end, confirm: true }),
    });
    setCaption(
      response.ok ? `Calendar event created: ${summary}.` : "Could not create the calendar event.",
    );
    if (response.ok) void loadCalendar();
  };

  const gmailDraft = async () => {
    const to = window.prompt("Recipient email");
    if (!to) return;
    const subject = window.prompt("Subject");
    if (!subject) return;
    const body = window.prompt("Draft message");
    if (body === null) return;
    const response = await fetch("/api/gmail", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "draft", to, subject, body }),
    });
    setCaption(response.ok ? "Gmail draft created." : "Could not create the Gmail draft.");
  };

  const gmailSend = async () => {
    const to = window.prompt("Recipient email");
    if (!to) return;
    const subject = window.prompt("Subject");
    if (!subject) return;
    const body = window.prompt("Message");
    if (body === null) return;
    if (!window.confirm(`Send this email to ${to}?`)) return;
    const response = await fetch("/api/gmail", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "send", to, subject, body, confirmed: true }),
    });
    setCaption(response.ok ? `Email sent to ${to}.` : "Could not send the email.");
  };

  return (
    <main
      className={`vulcan-console ${minimized ? "is-minimized" : ""} ${status !== "IDLE" ? "is-standby" : ""}`}
    >
      <div className="space-stars" aria-hidden="true" />
      <div className="space-glow" aria-hidden="true" />
      <div className="floor-horizon" aria-hidden="true" />
      <div className="floor-grid" aria-hidden="true" />
      <div className="screen-frame" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </div>

      <div className="system-status" aria-live="polite">
        {status}
      </div>
      <header className="vulcan-heading">
        <h1>V.U.L.C.A.N.</h1>
        <p>VIRTUAL UTILITY LOGISTICALLY CORRECTING ALL NONSENSE</p>
      </header>
      <nav className="system-controls" aria-label="Vulcan controls">
        <button
          type="button"
          aria-label={listening ? "Stop voice listening" : "Start voice listening"}
          title={listening ? "Stop listening" : "Listen"}
          onClick={toggleListening}
          className={listening ? "is-active" : ""}
          style={{ display: "grid", placeItems: "center", width: 31, height: 28, padding: 0 }}
        >
          {listening ? (
            <MicOff size={15} aria-hidden="true" />
          ) : (
            <Mic size={15} aria-hidden="true" />
          )}
        </button>
        <button
          type="button"
          aria-label={capturing ? "Cancel screen sharing" : "Share and analyze screen"}
          title="Screen vision"
          onClick={() => void captureScreen()}
          className={capturing ? "is-active" : ""}
          style={{ display: "grid", placeItems: "center", width: 31, height: 28, padding: 0 }}
        >
          <Camera size={15} aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label={voiceEnabled ? "Mute Vulcan voice" : "Enable Vulcan voice"}
          title={voiceEnabled ? "Mute voice" : "Enable voice"}
          onClick={() => setVoiceEnabled((value) => !value)}
          style={{ display: "grid", placeItems: "center", width: 31, height: 28, padding: 0 }}
        >
          {voiceEnabled ? (
            <Volume2 size={15} aria-hidden="true" />
          ) : (
            <VolumeX size={15} aria-hidden="true" />
          )}
        </button>
        <button
          type="button"
          aria-label={minimized ? "Restore Vulcan orb" : "Minimize Vulcan orb"}
          title={minimized ? "Restore" : "Minimize"}
          onClick={() => setMinimized((value) => !value)}
          style={{ display: "grid", placeItems: "center", width: 31, height: 28, padding: 0 }}
        >
          {minimized ? (
            <Maximize2 size={15} aria-hidden="true" />
          ) : (
            <Minimize2 size={15} aria-hidden="true" />
          )}
        </button>
        <button
          type="button"
          aria-label={status === "SLEEPING" ? "Wake Vulcan" : "Put Vulcan to sleep"}
          title={status === "SLEEPING" ? "Wake" : "Sleep"}
          onClick={() => setStatus((value) => (value === "SLEEPING" ? "IDLE" : "SLEEPING"))}
          style={{ display: "grid", placeItems: "center", width: 31, height: 28, padding: 0 }}
        >
          {status === "SLEEPING" ? (
            <Sun size={15} aria-hidden="true" />
          ) : (
            <Moon size={15} aria-hidden="true" />
          )}
        </button>
        <button
          type="button"
          aria-label={status === "OFFLINE" ? "Restart Vulcan" : "Shut down Vulcan"}
          title={status === "OFFLINE" ? "Restart" : "Shut down"}
          onClick={() => setStatus((value) => (value === "OFFLINE" ? "IDLE" : "OFFLINE"))}
          style={{ display: "grid", placeItems: "center", width: 31, height: 28, padding: 0 }}
        >
          {status === "OFFLINE" ? (
            <RotateCcw size={15} aria-hidden="true" />
          ) : (
            <Power size={15} aria-hidden="true" />
          )}
        </button>
      </nav>

      <section className="orb-space" aria-label="Vulcan's holographic orb">
        <div className="orb-aura" />
        <div className="orbit orbit-outer" />
        <div className="orbit orbit-cross" />
        <div className="orbit orbit-inner" />
        <div className="hologram-orb">
          <div className="orb-lattice" />
          <div className="energy-loop loop-a" />
          <div className="energy-loop loop-b" />
          <div className="energy-loop loop-c" />
          <div className="energy-loop loop-d" />
          <div className="orb-center" />
          <div className="orb-sheen" />
          <div className="orb-stars" />
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: "11%",
              borderRadius: "50%",
              opacity: 0.78,
              background:
                "repeating-conic-gradient(from 2deg at 50% 50%, transparent 0deg 5deg, rgb(225 235 255 / 27%) 5.2deg 5.6deg, transparent 6deg 11deg)",
              maskImage:
                "radial-gradient(ellipse, transparent 0 29%, #000 33% 68%, transparent 75%)",
            }}
          />
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: "14%",
              border: "1px solid rgb(232 240 255 / 35%)",
              borderRadius: "50%",
              transform: "rotateX(68deg) rotateZ(18deg)",
              boxShadow: "0 0 8px rgb(202 222 255 / 28%)",
            }}
          />
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: "9% 22%",
              border: "1px solid rgb(220 231 255 / 29%)",
              borderRadius: "50%",
              transform: "rotateY(64deg) rotateZ(-24deg)",
            }}
          />
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: "5%",
              borderRadius: "50%",
              opacity: 0.65,
              background:
                "radial-gradient(ellipse at 29% 27%, rgb(255 255 255 / 52%) 0 1px, transparent 3px), radial-gradient(ellipse at 72% 34%, rgb(220 233 255 / 70%) 0 1px, transparent 3px), radial-gradient(ellipse at 35% 70%, rgb(255 255 255 / 72%) 0 1px, transparent 3px), radial-gradient(ellipse at 63% 62%, rgb(205 224 255 / 72%) 0 1px, transparent 3px), radial-gradient(ellipse at 49% 18%, rgb(255 255 255 / 72%) 0 1px, transparent 3px)",
            }}
          />
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: "-10%",
              borderRadius: "50%",
              background:
                "conic-gradient(from 40deg, transparent 0deg, rgb(224 237 255 / 32%) 25deg, transparent 40deg, transparent 105deg, rgb(232 241 255 / 27%) 132deg, transparent 150deg, transparent 245deg, rgb(220 234 255 / 25%) 268deg, transparent 290deg)",
              maskImage:
                "radial-gradient(ellipse, transparent 0 58%, #000 61% 66%, transparent 70%)",
            }}
          />
        </div>
        <div className="orb-floor-reflection" />
        {status !== "IDLE" && (
          <div className="orb-state-message">
            {status === "SLEEPING" ? "VULCAN IN STANDBY" : "VULCAN OFFLINE"}
          </div>
        )}
      </section>

      {!minimized && (
        <section className="assistant-dock" aria-label="Vulcan assistant">
          <div className="live-status" aria-label="Live service status">
            <button type="button" onClick={() => void loadGmail()} title="Open Gmail">
              {gmailConnected ? <Check size={12} /> : <Mail size={12} />}
              Gmail {gmailConnected ? "Connected" : "Setup"}
            </button>
            <button
              type="button"
              onClick={() => setGmailOpen((value) => !value)}
              title="Gmail actions"
            >
              <Mail size={12} /> Actions
            </button>
            <button type="button" onClick={() => void loadCalendar()} title="Google Calendar">
              <CalendarDays size={12} /> Calendar
            </button>
            {weather && (
              <button
                type="button"
                onClick={() => sendMessage("Give me the current weather summary.")}
                title="Live weather"
              >
                <CloudSun size={12} /> {Math.round(weather.temperature ?? 0)} C
              </button>
            )}
          </div>

          <div className="voice-caption" aria-live="polite">
            {conversation.length > 0 && (
              <p className="caption-user">
                {conversation[conversation.length - 1]?.role === "user" ? "You: " : "Vulcan: "}
                {conversation[conversation.length - 1]?.content}
              </p>
            )}
            <p>{caption}</p>
          </div>

          <form className="assistant-input" onSubmit={submitMessage}>
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder='Ask Vulcan, or say "Hey Vulcan"...'
              aria-label="Message Vulcan"
            />
            <button type="submit" aria-label="Send message" title="Send">
              <Send size={15} />
            </button>
          </form>
        </section>
      )}

      {gmailOpen && (
        <aside className="gmail-panel" aria-label="Gmail actions">
          <div className="gmail-panel-head">
            <strong>
              <Mail size={14} /> Gmail
            </strong>
            <button
              type="button"
              onClick={() => setGmailOpen(false)}
              aria-label="Close Gmail actions"
            >
              <X size={15} />
            </button>
          </div>
          <div className="gmail-actions">
            <button type="button" onClick={() => void loadGmail()}>
              {gmailConnected ? "Refresh inbox" : "Connect Gmail"}
            </button>
            <button type="button" onClick={() => void gmailDraft()} disabled={!gmailConnected}>
              Create draft
            </button>
            <button type="button" onClick={() => void gmailSend()} disabled={!gmailConnected}>
              Send email
            </button>
          </div>
          <input
            value={gmailQuery}
            onChange={(event) => setGmailQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") void loadGmail();
            }}
            placeholder="Search Gmail"
            aria-label="Search Gmail"
          />
          <div className="gmail-messages">
            {gmailMessages.map((message) => {
              const headers = message.payload?.headers || [];
              const subject =
                headers.find((header) => header.name.toLowerCase() === "subject")?.value ||
                "(No subject)";
              const from =
                headers.find((header) => header.name.toLowerCase() === "from")?.value || "";
              return (
                <article key={message.id}>
                  <strong>{subject}</strong>
                  <span>{from}</span>
                </article>
              );
            })}
          </div>
        </aside>
      )}
      {calendarOpen && (
        <aside className="gmail-panel calendar-panel" aria-label="Google Calendar events">
          <div className="gmail-panel-head">
            <strong>
              <CalendarDays size={14} /> Calendar
            </strong>
            <button
              type="button"
              onClick={() => setCalendarOpen(false)}
              aria-label="Close calendar"
            >
              <X size={15} />
            </button>
          </div>
          <div className="gmail-actions">
            <button type="button" onClick={() => void loadCalendar()}>
              Refresh events
            </button>
            <button type="button" onClick={() => void createCalendarEvent()}>
              Create event
            </button>
          </div>
          <div className="gmail-messages">
            {calendarEvents.map((event) => (
              <article key={event.id}>
                <strong>{event.summary || "(Untitled event)"}</strong>
                <span>{event.start?.dateTime || event.start?.date || "Time not set"}</span>
              </article>
            ))}
            {calendarEvents.length === 0 && <span>No upcoming events returned.</span>}
          </div>
        </aside>
      )}
    </main>
  );
}
