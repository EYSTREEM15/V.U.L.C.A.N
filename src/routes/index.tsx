import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "V.U.L.C.A.N." },
      { name: "description", content: "Virtual Utility Logistically Correcting All Nonsense." },
    ],
  }),
  component: VulcanConsole,
});

function VulcanConsole() {
  const [status, setStatus] = useState<"IDLE" | "SLEEPING" | "OFFLINE">("IDLE");
  const [minimized, setMinimized] = useState(false);

  return (
    <main className={`vulcan-console ${minimized ? "is-minimized" : ""} ${status !== "IDLE" ? "is-standby" : ""}`}>
      <div className="space-stars" aria-hidden="true" />
      <div className="space-glow" aria-hidden="true" />
      <div className="floor-horizon" aria-hidden="true" />
      <div className="floor-grid" aria-hidden="true" />
      <div className="screen-frame" aria-hidden="true"><i /><i /><i /><i /></div>

      <div className="system-status" aria-live="polite">{status}</div>
      <header className="vulcan-heading">
        <h1>V.U.L.C.A.N.</h1>
        <p>VIRTUAL UTILITY LOGISTICALLY CORRECTING ALL NONSENSE</p>
      </header>
      <nav className="system-controls" aria-label="Vulcan controls">
        <button type="button" onClick={() => setMinimized((value) => !value)}>{minimized ? "Restore" : "Minimize"}</button>
        <button type="button" onClick={() => setStatus((value) => value === "SLEEPING" ? "IDLE" : "SLEEPING")}>{status === "SLEEPING" ? "Wake" : "Sleep"}</button>
        <button type="button" onClick={() => setStatus((value) => value === "OFFLINE" ? "IDLE" : "OFFLINE")}>{status === "OFFLINE" ? "Restart" : "Shut down"}</button>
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
        </div>
        <div className="orb-floor-reflection" />
        {status !== "IDLE" && <div className="orb-state-message">{status === "SLEEPING" ? "VULCAN IN STANDBY" : "VULCAN OFFLINE"}</div>}
      </section>

      {!minimized && <section className="voice-caption" aria-label="Conversation captions">
        <p>Online. I'm listening.</p>
        <p className="caption-user">Hey Vulcan, what is the weather like?</p>
        <p>Warm and clear, sir. Thirty-one degrees, so leave the jacket.</p>
      </section>}
    </main>
  );
}
