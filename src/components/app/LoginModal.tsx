import { useState } from "react";
import { COUNTRIES } from "@/lib/countries";
import { useT } from "@/lib/i18n";
import { signInOnline, signUpOnline } from "@/lib/online";
import { validEmail, validIntlPhone, validPassword } from "@/lib/rules";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Sheet, btnGhost, btnPrimary, inputCls } from "./ui";

export function LoginModal() {
  const t = useT();
  const open = useApp((s) => s.ui.login);
  const [mode, setMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [ci, setCi] = useState(0);
  const [picking, setPicking] = useState(false);
  const [countryQuery, setCountryQuery] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState(false);
  const [busy, setBusy] = useState(false);
  const country = COUNTRIES[ci] ?? COUNTRIES[0]!;
  const close = () => {
    useApp.getState().setUi({ login: false });
    setPassword("");
    setError("");
    setConfirmation(false);
    setPicking(false);
    setCountryQuery("");
  };
  const changeMode = (next: typeof mode) => {
    setMode(next);
    setError("");
    setConfirmation(false);
  };
  const submit = async () => {
    if (!validEmail(email)) return setError("Enter a valid email address");
    if (!validPassword(password)) return setError("Password must be at least 6 characters");
    const fullPhone = `+${country[2]}${phone}`;
    if (mode === "sign-up" && !validIntlPhone(country[2], phone))
      return setError(
        country[2] === "251" ? "Enter 9 digits starting with 9 or 7" : "Enter a valid phone number",
      );
    setBusy(true);
    setError("");
    if (mode === "sign-in") {
      const result = await signInOnline(email, password);
      setBusy(false);
      if (result) return setError(result);
      useApp.getState().toast("info", "Welcome to 4-3-3 BET", email.trim().toLowerCase());
      close();
      return;
    }
    const result = await signUpOnline(email, password, fullPhone);
    setBusy(false);
    if (result.error) return setError(result.error);
    if (result.confirmation) {
      setConfirmation(true);
      setPassword("");
      return;
    }
    useApp.getState().toast("info", "Account created", "Welcome to 4-3-3 BET");
    close();
  };
  const query = countryQuery.trim().toLowerCase().replace(/^\+/, "");
  const countries = COUNTRIES.map((x, i) => [x, i] as const).filter(
    ([x]) => !query || x[1].toLowerCase().includes(query) || x[2].startsWith(query),
  );
  return (
    <Sheet
      open={open}
      onClose={close}
      title={mode === "sign-in" ? t("Sign in") : t("Create account")}
    >
      <form
        noValidate
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            aria-pressed={mode === "sign-in"}
            onClick={() => changeMode("sign-in")}
            className={cn(btnGhost, mode === "sign-in" && "border-primary text-primary")}
          >
            {t("Sign in")}
          </button>
          <button
            type="button"
            aria-pressed={mode === "sign-up"}
            onClick={() => changeMode("sign-up")}
            className={cn(btnGhost, mode === "sign-up" && "border-primary text-primary")}
          >
            {t("Create account")}
          </button>
        </div>
        <div>
          <label htmlFor="lg-email" className="mb-1 block text-sm text-muted-foreground">
            {t("Email address")}
          </label>
          <input
            id="lg-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="name@gmail.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputCls}
          />
        </div>
        {mode === "sign-up" && (
          <div>
            <label htmlFor="lg-phone" className="mb-1 block text-sm text-muted-foreground">
              {t("Phone number")}
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                aria-expanded={picking}
                aria-label={`Country code: ${country[1]} +${country[2]}`}
                onClick={() => setPicking((v) => !v)}
                className="tap flex h-12 shrink-0 items-center gap-1 rounded-lg border bg-secondary px-3 font-bold"
              >
                {country[0]} +{country[2]} <span className="text-xs text-muted-foreground">▾</span>
              </button>
              <input
                id="lg-phone"
                inputMode="numeric"
                autoComplete="tel-national"
                maxLength={country[2] === "251" ? 9 : 12}
                placeholder={country[2] === "251" ? "9XX XXX XXX" : "Phone number"}
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                className={inputCls + " min-w-0"}
              />
            </div>
            {picking && (
              <div className="mt-2 rounded-lg border bg-card p-2">
                <input
                  autoFocus
                  aria-label={t("Search country")}
                  placeholder={t("Search country")}
                  value={countryQuery}
                  onChange={(e) => setCountryQuery(e.target.value)}
                  className={inputCls + " h-11"}
                />
                <ul className="mt-2 max-h-52 overflow-y-auto overscroll-contain">
                  {countries.map(([x, i]) => (
                    <li key={x[1]}>
                      <button
                        type="button"
                        onClick={() => {
                          setCi(i);
                          setPicking(false);
                          setCountryQuery("");
                          setPhone("");
                          setError("");
                        }}
                        className={cn(
                          "tap flex h-11 w-full items-center gap-2 rounded-md px-2 text-left text-sm",
                          i === ci && "bg-primary/15 text-primary",
                        )}
                      >
                        <span>{x[0]}</span>
                        <span className="min-w-0 flex-1 truncate">{x[1]}</span>
                        <b className="tabular-nums">+{x[2]}</b>
                      </button>
                    </li>
                  ))}
                  {!countries.length && (
                    <li className="p-3 text-center text-sm text-muted-foreground">—</li>
                  )}
                </ul>
              </div>
            )}
          </div>
        )}
        <div>
          <label htmlFor="lg-pw" className="mb-1 block text-sm text-muted-foreground">
            {t("Password")}
          </label>
          <input
            id="lg-pw"
            type="password"
            autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
            placeholder="••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputCls}
          />
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {t(error)}
          </p>
        )}
        {confirmation && (
          <p
            role="status"
            className="rounded-lg border border-primary bg-primary/10 p-3 text-sm font-medium text-primary"
          >
            {t("Check your email to confirm your account. Then return here and sign in.")}
          </p>
        )}
        <button type="submit" disabled={busy} className={btnPrimary + " w-full"}>
          {busy ? t("Please wait…") : mode === "sign-in" ? t("Sign in") : t("Create account")}
        </button>
        <p className="text-center text-xs text-muted-foreground">
          {t("Your password is secured by Supabase and is never saved on this device. 18+ only.")}
        </p>
      </form>
    </Sheet>
  );
}
