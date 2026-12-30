import { Link } from "@tanstack/react-router";
import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import hero1 from "@/assets/hero1.jpg.asset.json";
import hero2 from "@/assets/hero2.jpg.asset.json";
import hero3 from "@/assets/hero3.jpg.asset.json";
import jebena from "@/assets/jebena.jpg.asset.json";
import aviator from "@/assets/aviator.jpg.asset.json";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const SLIDES = [
  {
    img: hero1.url,
    a: "THE",
    b: "WINNING FORMATION",
    sub: "100% FIRST DEPOSIT BONUS",
    cta: "BET NOW",
    to: "/wallet",
  },
  {
    img: hero3.url,
    a: "REAL ODDS",
    b: "REAL RESULTS",
    sub: "OFFICIAL FOOTBALL SCORES · AUTOMATIC PAYOUTS",
    cta: "BET NOW",
    to: "/live",
  },
  {
    img: "",
    a: "FEATURED",
    b: "GAMES",
    sub: "JEBENA POUR & AVIATOR",
    cta: "PLAY NOW",
    to: "/casino",
  },
  {
    img: hero2.url,
    a: "500K ETB",
    b: "SUPER JACKPOT",
    sub: "30,000 ETB AGENT PROGRAM",
    cta: "JOIN NOW",
    to: "/jackpot",
  },
] as const;

export function Hero() {
  const t = useT();
  const ref = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    setPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  const go = (n: number) => {
    const el = ref.current;
    const child = el?.children[n] as HTMLElement | undefined;
    if (el && child)
      el.scrollTo({
        left: child.offsetLeft - (el.clientWidth - child.clientWidth) / 2,
        behavior: "smooth",
      });
  };
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => go((i + 1) % SLIDES.length), 4000);
    return () => clearInterval(id);
  }, [playing, i]);
  const onScroll = () => {
    const el = ref.current;
    if (!el) return;
    const mid = el.scrollLeft + el.clientWidth / 2;
    let best = 0;
    Array.from(el.children).forEach((c, k) => {
      const h = c as HTMLElement;
      if (
        Math.abs(h.offsetLeft + h.clientWidth / 2 - mid) <
        Math.abs((el.children[best] as HTMLElement).offsetLeft + h.clientWidth / 2 - mid)
      )
        best = k;
    });
    if (best !== i) setI(best);
  };
  return (
    <section aria-label="Promotions" className="pt-4">
      <div
        ref={ref}
        onScroll={onScroll}
        className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto px-4"
      >
        {SLIDES.map((s, k) => (
          <Link
            key={s.b}
            to={s.to}
            className="relative isolate aspect-[23/10] w-full shrink-0 snap-center overflow-hidden rounded-2xl border border-primary/30 bg-surface"
          >
            {s.img ? (
              <img
                src={s.img}
                alt=""
                width={1200}
                height={675}
                fetchPriority={k === 0 ? "high" : "low"}
                className="absolute inset-0 -z-10 size-full object-cover object-right"
              />
            ) : (
              <div className="absolute inset-y-0 right-0 -z-10 flex w-3/5 items-center justify-end gap-2 pr-3">
                <img
                  src={jebena.url}
                  alt="Jebena Pour"
                  width={512}
                  height={512}
                  fetchPriority="low"
                  className="aspect-square w-[46%] -rotate-6 rounded-xl border border-gold/50 object-cover"
                />
                <img
                  src={aviator.url}
                  alt="VIP Aviator"
                  width={512}
                  height={512}
                  fetchPriority="low"
                  className="aspect-square w-[46%] rotate-6 rounded-xl border border-primary/50 object-cover"
                />
              </div>
            )}
            <div className="absolute inset-0 -z-10 bg-linear-to-r from-surface via-surface/70 to-transparent" />
            <div className="flex h-full max-w-[62%] flex-col justify-center gap-1 pl-5">
              <p className="text-[1.45rem] font-black italic leading-[1.05] tracking-tight">
                {s.a} <span className="neon-text">{s.b}</span>
              </p>
              <p className="text-xs font-medium tracking-wide">{s.sub}</p>
              <span className="mt-1.5 inline-flex h-9 w-fit items-center rounded-md bg-gold-grad px-4 text-sm font-black text-gold-foreground shadow-gold">
                {t(s.cta)}
              </span>
            </div>
          </Link>
        ))}
      </div>
      <div className="mt-1 flex items-center justify-center gap-1">
        {SLIDES.map((s, k) => (
          <button
            key={s.b}
            type="button"
            aria-label={`Promo ${k + 1}`}
            onClick={() => {
              setPlaying(false);
              go(k);
            }}
            className="grid h-8 place-items-center px-1"
          >
            <span
              className={cn(
                "h-1.5 rounded-full transition-all",
                k === i ? "w-6 bg-foreground" : "w-3 bg-muted-foreground/40",
              )}
            />
          </button>
        ))}
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          className="tap ml-1 grid size-8 place-items-center rounded-full text-muted-foreground"
        >
          {playing ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
          <span className="sr-only">{playing ? "Pause promotions" : "Play promotions"}</span>
        </button>
      </div>
    </section>
  );
}
