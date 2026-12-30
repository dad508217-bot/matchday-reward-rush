import { ChevronDown, ChevronUp, Send } from "lucide-react";
import { useEffect, useRef, useState, type RefObject } from "react";
import { cn } from "@/lib/utils";

type Row = { name: string; stake: number; target: number; out: boolean };
const CHAT = [
  "🔥🔥🔥",
  "ዛሬ እድለኛ ነኝ!",
  "cash out early guys",
  "2x is safe 😎",
  "☕ jebena is hot today",
  "ወይኔ! 😭",
  "next round 10x 🚀",
  "እንኳን ደስ አለህ 💰",
  "who got 5x??",
];
const mkName = () =>
  `+251 9${Math.floor(Math.random() * 9)}•••${Math.floor(100 + Math.random() * 900)}`;

/** Collapsible live feed of other players' bets and cash-outs, with a quick emoji / chat bar. */
export function Feed({
  mRef,
  phase,
}: {
  mRef: RefObject<number>;
  phase: "wait" | "fly" | "crash";
}) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"bets" | "chat">("bets");
  const [rows, setRows] = useState<Row[]>([]);
  const [chat, setChat] = useState<{ who: string; text: string }[]>([]);
  const [msg, setMsg] = useState("");
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (phase === "wait") {
      setRows(
        Array.from({ length: 9 }, () => ({
          name: mkName(),
          stake: [10, 20, 50, 100, 250, 500, 1000][Math.floor(Math.random() * 7)] ?? 50,
          target: Math.round((1.15 + Math.random() * Math.random() * 7) * 100) / 100,
          out: false,
        })),
      );
      return;
    }
    if (phase !== "fly") return;
    const id = setInterval(() => {
      const m = mRef.current ?? 1;
      setRows((r) =>
        r.some((x) => !x.out && x.target <= m)
          ? r.map((x) => (!x.out && x.target <= m ? { ...x, out: true } : x))
          : r,
      );
    }, 300);
    return () => clearInterval(id);
  }, [phase, mRef]);

  useEffect(() => {
    const id = setInterval(() => {
      setChat((c) => [
        ...c.slice(-30),
        { who: mkName(), text: CHAT[Math.floor(Math.random() * CHAT.length)] ?? "🔥" },
      ]);
    }, 3800);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [chat, open, tab]);

  const say = (text: string) => {
    if (!text.trim()) return;
    setChat((c) => [...c.slice(-30), { who: "You", text: text.trim() }]);
    setMsg("");
    setTab("chat");
    setOpen(true);
  };
  const outCount = rows.filter((r) => r.out).length;
  return (
    <section aria-label="Live bets and chat" className="border-t bg-background/95">
      <div className="flex items-center gap-1 px-2 py-1">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="tap flex h-10 min-w-0 flex-1 items-center gap-2 rounded-md px-2 text-left text-xs font-bold"
        >
          {open ? <ChevronDown className="size-4" /> : <ChevronUp className="size-4" />}
          <span className="truncate">Live Bets &amp; Chat</span>
          <span className="text-muted-foreground">
            {rows.length} players · {outCount} out
          </span>
        </button>
        {["🔥", "🚀", "😂", "💰", "😭"].map((e) => (
          <button
            key={e}
            type="button"
            aria-label={`Send ${e}`}
            onClick={() => say(e)}
            className="tap grid size-10 place-items-center rounded-full text-lg"
          >
            {e}
          </button>
        ))}
      </div>
      {open && (
        <div className="h-44 px-3 pb-2">
          <div className="mb-1 flex gap-2 text-xs">
            {(["bets", "chat"] as const).map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={tab === k}
                onClick={() => setTab(k)}
                className={cn(
                  "h-8 rounded-full border px-3 font-bold",
                  tab === k ? "border-primary text-primary" : "text-muted-foreground",
                )}
              >
                {k === "bets" ? "Live Bets" : "Chat"}
              </button>
            ))}
          </div>
          {tab === "bets" ? (
            <ul className="h-32 space-y-1 overflow-y-auto text-xs">
              {rows.map((r, i) => (
                <li
                  key={i}
                  className={cn(
                    "flex justify-between rounded px-2 py-1 tabular-nums",
                    r.out
                      ? "bg-primary/15 text-primary"
                      : phase === "crash"
                        ? "text-muted-foreground line-through"
                        : "bg-card",
                  )}
                >
                  <span>{r.name}</span>
                  <span>{r.stake} ETB</span>
                  <span className="w-28 text-right">
                    {r.out ? `${r.target.toFixed(2)}x · +${Math.round(r.stake * r.target)}` : "—"}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <>
              <div className="h-[5.25rem] space-y-1 overflow-y-auto text-xs">
                {chat.map((c, i) => (
                  <p key={i}>
                    <b className={c.who === "You" ? "text-primary" : "text-muted-foreground"}>
                      {c.who}:
                    </b>{" "}
                    {c.text}
                  </p>
                ))}
                <div ref={end} />
              </div>
              <form
                className="mt-1 flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  say(msg);
                }}
              >
                <input
                  aria-label="Chat message"
                  value={msg}
                  onChange={(e) => setMsg(e.target.value)}
                  maxLength={80}
                  placeholder="Say something…"
                  className="h-10 min-w-0 flex-1 rounded-lg border bg-surface px-3 outline-hidden focus:border-primary"
                />
                <button
                  type="submit"
                  aria-label="Send message"
                  className="tap grid size-10 place-items-center rounded-lg bg-primary text-primary-foreground"
                >
                  <Send className="size-4" />
                </button>
              </form>
            </>
          )}
        </div>
      )}
    </section>
  );
}
