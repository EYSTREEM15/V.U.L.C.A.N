import { createFileRoute } from "@tanstack/react-router";
import { Maximize2, Mic, MicOff, Minimize2, Moon, Power, RotateCcw, Send, Sun } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";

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
  const [caption, setCaption] = useState("");
  const [conversation, setConversation] = useState<
    Array<{ role: "user" | "assistant"; content: string }>
  >([]);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const sendMessageRef = useRef<((text: string) => Promise<void>) | null>(null);
  const greetedRef = useRef(false);
  const listeningRef = useRef(listening);
  const statusRef = useRef(status);
  listeningRef.current = listening;
  statusRef.current = status;

  useEffect(() => {
    if (greetedRef.current) return;
    greetedRef.current = true;

    const hour = new Date().getHours();
    const greeting = `${hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening"}. Vulcan is online and ready when you are.`;
    setCaption(greeting);

    if ("speechSynthesis" in window) {
      const utterance = new SpeechSynthesisUtterance(greeting);
      utterance.lang = "en-GB";
      utterance.rate = 0.96;
      utterance.pitch = 0.94;
      window.speechSynthesis.speak(utterance);
    }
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
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1;
    utterance.pitch = 0.95;
    window.speechSynthesis.speak(utterance);
  };

  const sendMessage = async (text: string) => {
    const cleanText = text.trim();
    if (!cleanText) return;
    if (status === "SLEEPING" || status === "OFFLINE") setStatus("IDLE");
    setConversation((current) => [...current, { role: "user", content: cleanText }]);
    setInput("");
    setCaption("");
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: cleanText, history: conversation }),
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

  const submitMessage = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void sendMessage(input);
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

      {!minimized && caption && (
        <section className="voice-caption" aria-live="polite">
          <p>{caption}</p>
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
    </main>
  );
}
