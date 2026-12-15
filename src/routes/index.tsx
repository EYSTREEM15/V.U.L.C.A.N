import { createFileRoute } from "@tanstack/react-router";
import {
  Camera,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  Moon,
  Power,
  Send,
  Sun,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { HolographicCanvas } from "../components/holographic-canvas";

type VulcanMode = "IDLE" | "LISTENING" | "SPEAKING" | "SLEEP" | "SHUTDOWN";
type PendingAction =
  | { type: "send"; to: string; subject: string; body: string }
  | { type: "reply"; to: string; subject: string; body: string; messageId: string }
  | { type: "calendar"; summary: string; start: string; end: string; description?: string };
type ChatResponse = {
  reply?: string;
  error?: string;
  openGmail?: boolean;
  connectGoogle?: boolean;
  confirmation?: PendingAction;
};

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
  const [mode, setMode] = useState<VulcanMode>("IDLE");
  const [minimized, setMinimized] = useState(false);
  const [input, setInput] = useState("");
  const [caption, setCaption] = useState("");
  const [muted, setMuted] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [actionLink, setActionLink] = useState<"gmail" | "google" | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [conversation, setConversation] = useState<
    Array<{ role: "user" | "assistant"; content: string }>
  >([]);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const sendMessageRef = useRef<((text: string, image?: string) => Promise<void>) | null>(null);
  const greetedRef = useRef(false);
  const listeningRef = useRef(listening);
  const modeRef = useRef(mode);
  listeningRef.current = listening;
  modeRef.current = mode;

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
        setMode("LISTENING");
        const command = wakeMatch[1]?.trim();
        if (command) void sendMessageRef.current?.(command);
      } else if (modeRef.current === "LISTENING" || listeningRef.current) {
        void sendMessageRef.current?.(finalText);
      }
    };
    recognition.onerror = () => {
      listeningRef.current = false;
      setListening(false);
      setMode("IDLE");
    };
    recognition.onend = () => {
      if (listeningRef.current && modeRef.current === "LISTENING") {
        try {
          recognition.start();
        } catch {
          listeningRef.current = false;
          setListening(false);
          setMode("IDLE");
        }
      }
    };
    recognitionRef.current = recognition;
    return () => {
      recognition.stop();
    };
  }, []);

  const speak = useCallback(
    (text: string, greeting = false) => {
      if (muted || !("speechSynthesis" in window)) {
        setMode("IDLE");
        return;
      }
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "en-GB";
      utterance.rate = greeting ? 0.96 : 1;
      utterance.pitch = 0.94;
      utterance.onstart = () => setMode("SPEAKING");
      utterance.onend = () => setMode("IDLE");
      utterance.onerror = () => setMode("IDLE");
      window.speechSynthesis.speak(utterance);
    },
    [muted],
  );

  useEffect(() => {
    if (greetedRef.current) return;
    greetedRef.current = true;

    const hour = new Date().getHours();
    const greeting =
      hour < 12
        ? "Good morning. Systems are ready. What shall we tackle?"
        : hour < 18
          ? "Good afternoon. I'm ready when you are. What can I take off your hands?"
          : "Good evening. Everything is ready. What would you like to work on?";
    setCaption(greeting);
    speak(greeting, true);
  }, [speak]);

  const sendMessage = async (text: string, image?: string) => {
    const cleanText = text.trim();
    if (!cleanText) return;
    if (modeRef.current === "SLEEP" || modeRef.current === "SHUTDOWN") setMode("IDLE");
    setConversation((current) => [...current, { role: "user", content: cleanText }]);
    setInput("");
    setCaption("");
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: cleanText,
          history: conversation,
          localDateTime: new Date().toLocaleString(),
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          ...(image ? { image } : {}),
        }),
      });
      const data = (await response.json()) as ChatResponse;
      const reply = data.reply || data.error || "I could not complete that request.";
      setPendingAction(data.confirmation || null);
      setActionLink(data.openGmail ? "gmail" : data.connectGoogle ? "google" : null);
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

  const submitMessage = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void sendMessage(input);
  };

  const captureScreen = async () => {
    if (!navigator.mediaDevices?.getDisplayMedia) {
      setCaption("Screen capture is not supported in this browser.");
      return;
    }
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const video = document.createElement("video");
      video.srcObject = stream;
      video.muted = true;
      await video.play();
      const maxDimension = 1440;
      const scale = Math.min(1, maxDimension / Math.max(video.videoWidth, video.videoHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(video.videoWidth * scale);
      canvas.height = Math.round(video.videoHeight * scale);
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Could not prepare the screen capture.");
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      await sendMessageRef.current?.(
        "Describe what you see on my screen and help with what I asked.",
        canvas.toDataURL("image/jpeg", 0.78),
      );
    } catch (error) {
      setCaption(
        error instanceof Error ? error.message : "Screen capture was cancelled or failed.",
      );
    } finally {
      stream?.getTracks().forEach((track) => track.stop());
    }
  };

  const confirmAction = async () => {
    if (!pendingAction || actionBusy) return;
    setActionBusy(true);
    try {
      const isCalendar = pendingAction.type === "calendar";
      const requestBody =
        pendingAction.type === "calendar"
          ? {
              summary: pendingAction.summary,
              start: pendingAction.start,
              end: pendingAction.end,
              description: pendingAction.description,
              confirm: true,
            }
          : { ...pendingAction, action: pendingAction.type, confirmed: true };
      const response = await fetch(isCalendar ? "/api/calendar" : "/api/gmail", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error || "That action could not be completed.");
      const reply = isCalendar
        ? "The event has been added to your calendar."
        : "The email has been sent.";
      setCaption(reply);
      setConversation((current) => [...current, { role: "assistant", content: reply }]);
      speak(reply);
      setPendingAction(null);
    } catch (error) {
      const reply = error instanceof Error ? error.message : "That action could not be completed.";
      setCaption(reply);
      speak(reply);
    } finally {
      setActionBusy(false);
    }
  };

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
      setMode("IDLE");
      setCaption("Voice listening paused.");
      return;
    }
    try {
      recognition.start();
      listeningRef.current = true;
      setListening(true);
      setMode("LISTENING");
      setCaption('Listening. Say "Hey Vulcan".');
    } catch {
      listeningRef.current = false;
      setListening(false);
      setMode("IDLE");
    }
  };

  return (
    <main
      className={`vulcan-console console-stage state-${mode.toLowerCase()}${minimized ? " state-minimized" : ""}`}
    >
      <HolographicCanvas mode={mode} minimized={minimized} />
      <div className="scanline-overlay" aria-hidden="true" />

      <button
        className="status-indicator"
        type="button"
        onClick={toggleListening}
        title="Toggle voice listening"
        aria-live="polite"
      >
        {mode}
      </button>
      <header className="vulcan-heading">
        <h1>V.U.L.C.A.N.</h1>
        <p>VIRTUAL UTILITY LOGISTICALLY CORRECTING ALL NONSENSE</p>
      </header>
      <nav className="window-controls" aria-label="Console window controls">
        <button
          className={`ctrl-btn icon-btn ${listening ? "is-active" : ""}`}
          type="button"
          aria-label={listening ? "Stop voice listening" : "Start voice listening"}
          title={listening ? "Stop listening" : "Listen"}
          onClick={toggleListening}
        >
          {listening ? (
            <MicOff size={15} aria-hidden="true" />
          ) : (
            <Mic size={15} aria-hidden="true" />
          )}
        </button>
        <button
          className="ctrl-btn icon-btn"
          type="button"
          aria-label="Screen vision"
          title="Screen vision"
          onClick={() => void captureScreen()}
        >
          <Camera size={15} aria-hidden="true" />
        </button>
        <button
          className={`ctrl-btn icon-btn ${muted ? "is-active" : ""}`}
          type="button"
          aria-label={muted ? "Unmute Vulcan" : "Mute Vulcan"}
          title={muted ? "Unmute" : "Mute"}
          onClick={() => {
            setMuted((current) => {
              if (!current) window.speechSynthesis?.cancel();
              return !current;
            });
          }}
        >
          {muted ? (
            <VolumeX size={15} aria-hidden="true" />
          ) : (
            <Volume2 size={15} aria-hidden="true" />
          )}
        </button>
        <button
          className={`ctrl-btn icon-btn ${minimized ? "is-active" : ""}`}
          type="button"
          aria-label={minimized ? "Restore Vulcan orb" : "Minimize Vulcan orb"}
          title={minimized ? "Restore" : "Minimize"}
          onClick={() => setMinimized((value) => !value)}
        >
          {minimized ? (
            <Maximize2 size={15} aria-hidden="true" />
          ) : (
            <Minimize2 size={15} aria-hidden="true" />
          )}
        </button>
        <button
          className={`ctrl-btn icon-btn ${mode === "SLEEP" ? "is-active" : ""}`}
          type="button"
          aria-label={mode === "SLEEP" ? "Wake Vulcan" : "Put Vulcan to sleep"}
          title={mode === "SLEEP" ? "Wake" : "Sleep"}
          onClick={() => {
            if (modeRef.current === "SLEEP") {
              setMode("IDLE");
              return;
            }
            listeningRef.current = false;
            recognitionRef.current?.stop();
            setListening(false);
            window.speechSynthesis?.cancel();
            setMode("SLEEP");
          }}
        >
          {mode === "SLEEP" ? (
            <Sun size={15} aria-hidden="true" />
          ) : (
            <Moon size={15} aria-hidden="true" />
          )}
        </button>
        <button
          className={`ctrl-btn icon-btn ${mode === "SHUTDOWN" ? "is-active" : ""}`}
          type="button"
          aria-label="Shut down Vulcan"
          title="Shut down"
          onClick={() => {
            listeningRef.current = false;
            recognitionRef.current?.stop();
            setListening(false);
            window.speechSynthesis?.cancel();
            setMode("SHUTDOWN");
          }}
        >
          <Power size={15} aria-hidden="true" />
        </button>
      </nav>
      <div className="screen-frame" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </div>

      {!minimized && caption && (
        <section className="voice-caption" aria-live="polite">
          <p>{caption}</p>
          {actionLink === "gmail" && (
            <a href="https://mail.google.com/" target="_blank" rel="noreferrer">
              Open Gmail
            </a>
          )}
          {actionLink === "google" && <a href="/api/google-auth">Connect Google</a>}
          {pendingAction && (
            <div className="pending-action" aria-label="Review requested action">
              {pendingAction.type === "calendar" ? (
                <>
                  <strong>{pendingAction.summary}</strong>
                  <span>
                    {pendingAction.start} – {pendingAction.end}
                  </span>
                  {pendingAction.description && <span>{pendingAction.description}</span>}
                </>
              ) : (
                <>
                  <strong>To: {pendingAction.to}</strong>
                  <span>Subject: {pendingAction.subject}</span>
                  <p>{pendingAction.body}</p>
                </>
              )}
              <div className="pending-action-buttons">
                <button type="button" onClick={() => void confirmAction()} disabled={actionBusy}>
                  {actionBusy
                    ? "Working…"
                    : pendingAction.type === "calendar"
                      ? "Confirm & add"
                      : "Confirm & send"}
                </button>
                <button type="button" onClick={() => setPendingAction(null)} disabled={actionBusy}>
                  Cancel
                </button>
              </div>
            </div>
          )}
        </section>
      )}
      {!minimized && (
        <form className="assistant-composer" onSubmit={submitMessage}>
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Type to Vulcan if your microphone isn't working"
            aria-label="Type a message to Vulcan"
          />
          <button type="submit" aria-label="Send message" disabled={!input.trim()}>
            <Send size={16} aria-hidden="true" />
          </button>
        </form>
      )}

      <div className="minimized-bar">
        <span className="minimized-dot" />
        <span className="minimized-label">V.U.L.C.A.N. // MINIMIZED</span>
        <button className="ctrl-btn" type="button" onClick={() => setMinimized(false)}>
          Restore
        </button>
      </div>

      {mode === "SHUTDOWN" && (
        <div className="shutdown-overlay">
          <div className="shutdown-status">V.U.L.C.A.N. CORE OFFLINE</div>
          <button className="boot-btn" type="button" onClick={() => setMode("IDLE")}>
            BOOT SYSTEM
          </button>
        </div>
      )}
    </main>
  );
}
