import { useEffect, useRef } from "react";

type OrbMode = "IDLE" | "LISTENING" | "SPEAKING" | "SLEEP" | "SHUTDOWN";

type Particle = {
  x: number;
  y: number;
  z: number;
  size: number;
  spark: boolean;
  mist: boolean;
};

function createRandom(seed: number) {
  return () => {
    let value = (seed += 0x6d2b79f5);
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function createParticles() {
  const random = createRandom(847291);
  const points: Particle[] = [];
  const latitudeSteps = 28;
  const longitudeSteps = 56;

  for (let latitude = 1; latitude < latitudeSteps; latitude += 1) {
    const phi = (latitude / latitudeSteps) * Math.PI;
    const rowCount = Math.max(12, Math.round(longitudeSteps * Math.sin(phi)));
    for (let longitude = 0; longitude < rowCount; longitude += 1) {
      const theta = (longitude / rowCount) * Math.PI * 2;
      points.push({
        x: Math.sin(phi) * Math.cos(theta),
        y: -Math.cos(phi),
        z: Math.sin(phi) * Math.sin(theta),
        size: random() > 0.978 ? 1.8 : 0.75 + random() * 0.5,
        spark: random() > 0.978,
        mist: false,
      });
    }
  }

  const gridDimension = 6;
  for (let gx = -gridDimension; gx <= gridDimension; gx += 1) {
    for (let gy = -gridDimension; gy <= gridDimension; gy += 1) {
      for (let gz = -gridDimension; gz <= gridDimension; gz += 1) {
        const x = gx / (gridDimension + 0.5);
        const y = gy / (gridDimension + 0.5);
        const z = gz / (gridDimension + 0.5);
        if (Math.hypot(x, y, z) <= 0.86) {
          points.push({ x, y, z, size: 0.7, spark: random() > 0.99, mist: false });
        }
      }
    }
  }

  for (let index = 0; index < 620; index += 1) {
    const theta = random() * Math.PI * 2;
    const phi = Math.acos(2 * random() - 1);
    const radius = 1.02 + random() * 0.09;
    points.push({
      x: Math.sin(phi) * Math.cos(theta) * radius,
      y: -Math.cos(phi) * radius,
      z: Math.sin(phi) * Math.sin(theta) * radius,
      size: 0.55 + random() * 0.65,
      spark: false,
      mist: true,
    });
  }

  return points;
}

function rotatePoint(point: Particle, time: number) {
  const rotateY = time * 0.22;
  const rotateX = Math.sin(time * 0.13) * 0.12;
  const x = point.x * Math.cos(rotateY) + point.z * Math.sin(rotateY);
  const z = -point.x * Math.sin(rotateY) + point.z * Math.cos(rotateY);
  return {
    x,
    y: point.y * Math.cos(rotateX) - z * Math.sin(rotateX),
    z: point.y * Math.sin(rotateX) + z * Math.cos(rotateX),
  };
}

export function HolographicCanvas({ mode, minimized }: { mode: OrbMode; minimized: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d", { alpha: true });
    if (!canvas || !context) return;

    const particles = createParticles();
    const random = createRandom(12873);
    const stars = Array.from({ length: 85 }, () => ({
      x: random(),
      y: random() * 0.72,
      radius: 0.45 + random() * 0.9,
      alpha: 0.08 + random() * 0.3,
      phase: random() * Math.PI * 2,
    }));
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 0;
    let height = 0;
    let lastFrame = 0;
    let elapsed = 0;
    let animationId = 0;

    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      width = bounds.width;
      height = bounds.height;
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();

    const drawWireOrb = (
      centerX: number,
      centerY: number,
      radius: number,
      time: number,
      brightness: number,
    ) => {
      context.save();
      context.translate(centerX, centerY);
      context.strokeStyle = `rgba(208, 222, 245, ${0.22 * brightness})`;
      context.lineWidth = 0.8;

      for (let line = 0; line < 13; line += 1) {
        const angle = (line / 13) * Math.PI + time * 0.12;
        context.beginPath();
        context.ellipse(
          0,
          0,
          radius * Math.abs(Math.cos(angle)),
          radius,
          angle * 0.18,
          0,
          Math.PI * 2,
        );
        context.stroke();
      }
      for (let line = -5; line <= 5; line += 1) {
        const y = (line / 6) * radius;
        const ringRadius = Math.sqrt(Math.max(0, radius * radius - y * y));
        context.beginPath();
        context.ellipse(0, y, ringRadius, ringRadius * 0.15, 0, 0, Math.PI * 2);
        context.stroke();
      }
      context.restore();
    };

    const draw = (timestamp: number) => {
      animationId = requestAnimationFrame(draw);
      if (timestamp - lastFrame < (reducedMotion ? 1000 / 10 : 1000 / 30)) return;
      lastFrame = timestamp;
      elapsed += reducedMotion
        ? 0
        : (mode === "LISTENING" ? 1.15 : mode === "SPEAKING" ? 0.8 : 1) / 30;
      if (width <= 0 || height <= 0) return;

      const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      context.clearRect(0, 0, width, height);

      for (const star of stars) {
        const twinkle = reducedMotion ? 0.8 : 0.65 + 0.35 * Math.sin(elapsed * 1.4 + star.phase);
        context.fillStyle = `rgba(195, 212, 238, ${star.alpha * twinkle})`;
        context.beginPath();
        context.arc(star.x * width, star.y * height, star.radius, 0, Math.PI * 2);
        context.fill();
      }

      const centerX = width * 0.5;
      const centerY = height * (minimized ? 0.43 : 0.405);
      const radius = Math.min(width, height) * (minimized ? 0.065 : 0.245);
      const sleeping = mode === "SLEEP";
      const shutdown = mode === "SHUTDOWN";
      const brightness = shutdown ? 0.02 : sleeping ? 0.26 : 1;
      const orbRadius = shutdown ? 0 : radius;

      const horizonY = height * 0.725;
      const floorGradient = context.createLinearGradient(0, horizonY, 0, height);
      floorGradient.addColorStop(0, `rgba(14, 19, 30, ${0.45 * brightness})`);
      floorGradient.addColorStop(1, "rgba(4, 6, 10, 0.96)");
      context.fillStyle = floorGradient;
      context.fillRect(0, horizonY, width, height - horizonY);
      context.strokeStyle = `rgba(175, 197, 230, ${0.18 * brightness})`;
      context.beginPath();
      context.moveTo(0, horizonY);
      context.lineTo(width, horizonY);
      context.stroke();
      context.save();
      context.beginPath();
      context.rect(0, horizonY, width, height - horizonY);
      context.clip();
      for (let index = -22; index <= 22; index += 1) {
        const ratio = index / 22;
        context.strokeStyle = `rgba(145, 172, 212, ${0.12 * (1 - Math.abs(ratio) * 0.65) * brightness})`;
        context.beginPath();
        context.moveTo(centerX + ratio * width * 0.46, horizonY);
        context.lineTo(centerX + ratio * width * 1.4, height);
        context.stroke();
      }
      for (let row = 0; row < 15; row += 1) {
        const progress = (row + ((elapsed * 0.16) % 1)) / 15;
        const y = horizonY + Math.pow(progress, 2.35) * (height - horizonY);
        context.strokeStyle = `rgba(150, 178, 218, ${Math.sin(progress * Math.PI * 0.85) * 0.16 * brightness})`;
        context.beginPath();
        context.moveTo(0, y);
        context.lineTo(width, y);
        context.stroke();
      }
      context.restore();

      context.save();
      context.translate(centerX, centerY);
      context.rotate(elapsed * 0.035);
      for (const scale of [1.46, 1.48, 1.78, 2.08]) {
        context.beginPath();
        context.ellipse(0, 0, orbRadius * scale * 0.72, orbRadius * scale, 0, 0, Math.PI * 2);
        context.strokeStyle = `rgba(177, 195, 230, ${0.09 * brightness})`;
        context.lineWidth = 1;
        context.stroke();
      }
      context.restore();

      if (orbRadius > 0.5) {
        const aura = context.createRadialGradient(
          centerX,
          centerY,
          radius * 0.1,
          centerX,
          centerY,
          radius * 1.28,
        );
        aura.addColorStop(0, `rgba(180, 203, 245, ${0.16 * brightness})`);
        aura.addColorStop(0.55, `rgba(95, 119, 181, ${0.12 * brightness})`);
        aura.addColorStop(1, "rgba(6, 8, 13, 0)");
        context.fillStyle = aura;
        context.beginPath();
        context.arc(centerX, centerY, radius * 1.28, 0, Math.PI * 2);
        context.fill();

        drawWireOrb(centerX, centerY, radius, elapsed, brightness);
        const projected = particles.map((particle) => {
          const point = rotatePoint(particle, elapsed);
          const perspective = 3.4 / (3.4 - point.z);
          return {
            particle,
            x: centerX + point.x * radius * perspective,
            y: centerY + point.y * radius * perspective,
            z: point.z,
            scale: perspective,
          };
        });
        projected.sort((a, b) => a.z - b.z);
        for (const point of projected) {
          const depth = Math.max(0.15, (point.z + 1.2) / 2.2);
          const alpha = (point.particle.mist ? 0.2 : 0.22 + depth * 0.48) * brightness;
          context.fillStyle = point.particle.spark
            ? `rgba(255, 255, 255, ${Math.min(1, alpha * 1.5)})`
            : `rgba(${180 + Math.round(depth * 55)}, ${199 + Math.round(depth * 40)}, 238, ${alpha})`;
          const size = point.particle.size * point.scale;
          context.fillRect(point.x - size / 2, point.y - size / 2, size, size);
        }

        const core = context.createRadialGradient(
          centerX,
          centerY,
          1,
          centerX,
          centerY,
          radius * 0.19,
        );
        core.addColorStop(0, "#ffffff");
        core.addColorStop(0.24, "#fff8e4");
        core.addColorStop(0.48, "rgba(218, 231, 255, 0.72)");
        core.addColorStop(1, "rgba(186, 211, 255, 0)");
        context.fillStyle = core;
        context.beginPath();
        context.arc(centerX, centerY, radius * 0.19, 0, Math.PI * 2);
        context.fill();
        context.shadowBlur = 22;
        context.shadowColor = "rgba(218, 231, 255, 0.8)";
        context.fillStyle = "rgba(255, 251, 230, 0.95)";
        context.beginPath();
        context.arc(centerX, centerY, radius * 0.075, 0, Math.PI * 2);
        context.fill();
        context.shadowBlur = 0;
      }
    };

    animationId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(animationId);
      observer.disconnect();
    };
  }, [mode, minimized]);

  return <canvas ref={canvasRef} className="holo-canvas" aria-hidden="true" />;
}
