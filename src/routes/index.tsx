import { createFileRoute } from "@tanstack/react-router";
import { Maximize2, Mic, MicOff, Minimize2, Moon, Power, Send, Sun } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { HolographicCanvas } from "../components/holographic-canvas";

type VulcanMode = "IDLE" | "LISTENING" | "SPEAKING" | "SLEEP" | "SHUTDOWN";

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
  const [conversation, setConversation] = useState<
    Array<{ role: "user" | "assistant"; content: string }>
  >([]);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const sendMessageRef = useRef<((text: string) => Promise<void>) | null>(null);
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

  const speak = (text: string, greeting = false) => {
    if (!("speechSynthesis" in window)) {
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
  };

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
  }, []);

  const sendMessage = async (text: string) => {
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
