import { useEffect, useState } from "react";

type Burst = { id: number; big: boolean };

const COLORS = ["#39ff88", "#f5c542", "#ff4d6d", "#4cc9f0", "#c77dff", "#ffffff"];

/** Full-screen 3D gold coin shower + confetti triggered by game wins. */
export function WinCelebration() {
  const [burst, setBurst] = useState<Burst | null>(null);

  useEffect(() => {
    let timer = 0;
    const onWin = (event: Event) => {
      const big = Boolean((event as CustomEvent<{ big?: boolean }>).detail?.big);
      setBurst({ id: Date.now(), big });
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setBurst(null), big ? 3200 : 2300);
    };
    window.addEventListener("appjet:win", onWin);
    return () => {
      window.removeEventListener("appjet:win", onWin);
      window.clearTimeout(timer);
    };
  }, []);

  if (!burst) return null;

  const rnd = (n: number) => {
    const x = Math.sin(n * 12.9898 + burst.id * 0.137) * 43758.5453;
    return x - Math.floor(x);
  };
  const count = burst.big ? 46 : 26;

  return (
    <div className="win-shower" aria-hidden="true" key={burst.id}>
      {Array.from({ length: count }, (_, i) => {
        const left = Math.round(rnd(i + 1) * 96);
        const delay = Math.round(rnd(i + 40) * 550);
        const duration = 1500 + Math.round(rnd(i + 80) * 1300);
        if (i % 4 === 0) {
          const color = COLORS[Math.floor(rnd(i + 120) * COLORS.length)] ?? "#f5c542";
          return (
            <span
              key={i}
              className="win-confetti"
              style={{
                left: `${left}%`,
                backgroundColor: color,
                animationDelay: `${delay}ms`,
                animationDuration: `${duration}ms`,
                transform: `rotate(${Math.round(rnd(i + 180) * 360)}deg)`,
              }}
            />
          );
        }
        const size = 22 + Math.round(rnd(i + 220) * (burst.big ? 34 : 22));
        return (
          <span
            key={i}
            className="win-coin gold-coin"
            style={{
              left: `${left}%`,
              width: `${size}px`,
              height: `${size}px`,
              fontSize: `${Math.max(8, Math.round(size * 0.28))}px`,
              animationDelay: `${delay}ms`,
              animationDuration: `${duration}ms`,
            }}
          >
            ETB
          </span>
        );
      })}
      <div className={burst.big ? "win-banner win-banner-big" : "win-banner"}>
        <span className="gold-text">{burst.big ? "BIG WIN!" : "WINNER!"}</span>
      </div>
    </div>
  );
}
