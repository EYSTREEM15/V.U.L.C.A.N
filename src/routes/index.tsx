import { createFileRoute } from "@tanstack/react-router";
import { Maximize2, Minimize2, Moon, Power, RotateCcw, Sun } from "lucide-react";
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
        <button
          type="button"
          aria-label={minimized ? "Restore Vulcan orb" : "Minimize Vulcan orb"}
          title={minimized ? "Restore" : "Minimize"}
          onClick={() => setMinimized((value) => !value)}
          style={{ display: "grid", placeItems: "center", width: 31, height: 28, padding: 0 }}
        >{minimized ? <Maximize2 size={15} aria-hidden="true" /> : <Minimize2 size={15} aria-hidden="true" />}</button>
        <button
          type="button"
          aria-label={status === "SLEEPING" ? "Wake Vulcan" : "Put Vulcan to sleep"}
          title={status === "SLEEPING" ? "Wake" : "Sleep"}
          onClick={() => setStatus((value) => value === "SLEEPING" ? "IDLE" : "SLEEPING")}
          style={{ display: "grid", placeItems: "center", width: 31, height: 28, padding: 0 }}
        >{status === "SLEEPING" ? <Sun size={15} aria-hidden="true" /> : <Moon size={15} aria-hidden="true" />}</button>
        <button
          type="button"
          aria-label={status === "OFFLINE" ? "Restart Vulcan" : "Shut down Vulcan"}
          title={status === "OFFLINE" ? "Restart" : "Shut down"}
          onClick={() => setStatus((value) => value === "OFFLINE" ? "IDLE" : "OFFLINE")}
          style={{ display: "grid", placeItems: "center", width: 31, height: 28, padding: 0 }}
        >{status === "OFFLINE" ? <RotateCcw size={15} aria-hidden="true" /> : <Power size={15} aria-hidden="true" />}</button>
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
          <div aria-hidden="true" style={{
            position: "absolute", inset: "11%", borderRadius: "50%", opacity: 0.78,
            background: "repeating-conic-gradient(from 2deg at 50% 50%, transparent 0deg 5deg, rgb(225 235 255 / 27%) 5.2deg 5.6deg, transparent 6deg 11deg)",
            maskImage: "radial-gradient(ellipse, transparent 0 29%, #000 33% 68%, transparent 75%)",
          }} />
          <div aria-hidden="true" style={{
            position: "absolute", inset: "14%", border: "1px solid rgb(232 240 255 / 35%)", borderRadius: "50%",
            transform: "rotateX(68deg) rotateZ(18deg)", boxShadow: "0 0 8px rgb(202 222 255 / 28%)",
          }} />
          <div aria-hidden="true" style={{
            position: "absolute", inset: "9% 22%", border: "1px solid rgb(220 231 255 / 29%)", borderRadius: "50%",
            transform: "rotateY(64deg) rotateZ(-24deg)",
          }} />
          <div aria-hidden="true" style={{
            position: "absolute", inset: "5%", borderRadius: "50%", opacity: 0.65,
            background: "radial-gradient(ellipse at 29% 27%, rgb(255 255 255 / 52%) 0 1px, transparent 3px), radial-gradient(ellipse at 72% 34%, rgb(220 233 255 / 70%) 0 1px, transparent 3px), radial-gradient(ellipse at 35% 70%, rgb(255 255 255 / 72%) 0 1px, transparent 3px), radial-gradient(ellipse at 63% 62%, rgb(205 224 255 / 72%) 0 1px, transparent 3px), radial-gradient(ellipse at 49% 18%, rgb(255 255 255 / 72%) 0 1px, transparent 3px)",
          }} />
          <div aria-hidden="true" style={{
            position: "absolute", inset: "-10%", borderRadius: "50%",
            background: "conic-gradient(from 40deg, transparent 0deg, rgb(224 237 255 / 32%) 25deg, transparent 40deg, transparent 105deg, rgb(232 241 255 / 27%) 132deg, transparent 150deg, transparent 245deg, rgb(220 234 255 / 25%) 268deg, transparent 290deg)",
            maskImage: "radial-gradient(ellipse, transparent 0 58%, #000 61% 66%, transparent 70%)",
          }} />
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
