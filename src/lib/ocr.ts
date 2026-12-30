// Receipt OCR and pure verification helpers.
// The OCR engine runs entirely in the browser from local assets under /ocr.
import {
  DEPOSIT_MAX,
  DEPOSIT_MIN,
  RECEIVING_ACCOUNTS,
  depositError,
} from "./rules";

export type ReceiptCheck = {
  ok: boolean;
  name: boolean;
  account: boolean;
  amount: number | null;
  method: string;
  expectedAccount: string;
  expectedName: string;
  missing: ("name" | "account" | "amount")[];
  reason: string;
};

const NAME = "Kalab Alelegn";

export function digits(text: string) {
  return text
    .replace(/[Oo]/g, "0")
    .replace(/[Il|]/g, "1")
    .replace(/[Ss]/g, "5") /* only for account matching; names are handled separately */
    .replace(/\D+/g, "");
}

function letters(text: string) {
  return text.toLowerCase().replace(/[^a-z]+/g, "");
}

function editDistance(a: string, b: string) {
  const dp = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0]!;
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cur = dp[j]!;
      dp[j] = Math.min(dp[j]! + 1, dp[j - 1]! + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
  }
  return dp[b.length]!;
}

/** Accepts OCR splits and tiny character errors in the recipient name. */
export function hasRecipientName(text: string) {
  const flat = letters(text);
  const target = letters(NAME);
  if (flat.includes(target)) return true;
  if (!flat.includes("kalab") && editDistance(flat, target) > 2) return false;
  // Slide a target-sized window over OCR text to tolerate extra receipt labels.
  const size = target.length;
  for (let i = 0; i <= Math.max(0, flat.length - size); i++) {
    const part = flat.slice(i, i + size);
    if (editDistance(part, target) <= Math.max(2, Math.floor(size * 0.18))) return true;
  }
  return false;
}

export function hasAccountNumber(text: string, method: string) {
  const account = RECEIVING_ACCOUNTS.find((a) => a.method === method);
  if (!account) return false;
  const compact = text.replace(/[^0-9OoIl|Ss]/g, "");
  const normalized = compact
    .replace(/[Oo]/g, "0")
    .replace(/[Il|]/g, "1")
    .replace(/Ss/g, "5");
  const expected = digits(account.number);
  if (normalized.includes(expected)) return true;
  // Some receipts print account numbers in 3-4 digit groups with separators.
  const everyDigit = digits(text);
  return everyDigit.includes(expected);
}

function cleanNumber(raw: string) {
  const s = raw
    .replace(/[Oo]/g, "0")
    .replace(/[Il|]/g, "1")
    .replace(/[,\s]/g, "")
    .replace(/[^\d.]/g, "");
  const n = Number(s);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
}

/** Extract the transaction amount (in ETB) from receipt OCR text. */
export function parseReceiptAmount(text: string): number | null {
  const candidates: number[] = [];
  const labeled =
    /(?:amount|total|transferred|sent|paid|transaction\s*amount|የተላከ|መጠን)[^\dOoIl]{0,24}(?:ETB|Br|Birr)?\s*[:=-]?\s*([0-9OoIl][0-9OoIl,.\s]{0,12})/gi;
  for (const m of text.matchAll(labeled)) {
    const n = cleanNumber(m[1] ?? "");
    if (n !== null && n >= DEPOSIT_MIN && n <= DEPOSIT_MAX) candidates.push(n);
  }
  const currency =
    /(?:ETB|Br|Birr)\s*[:=-]?\s*([0-9OoIl][0-9OoIl,.]{1,10}(?:\.\d{1,2})?)|([0-9OoIl][0-9OoIl,.]{1,10}(?:\.\d{1,2})?)\s*(?:ETB|Br|Birr)/gi;
  for (const m of text.matchAll(currency)) {
    const n = cleanNumber(m[1] ?? m[2] ?? "");
    if (n !== null && n >= DEPOSIT_MIN && n <= DEPOSIT_MAX) candidates.push(n);
  }
  if (candidates.length) return candidates[0]!;
  return null;
}

/** Verify recipient name, receiving account and amount from OCR text. */
export function verifyReceiptText(text: string, method: string): ReceiptCheck {
  const account = RECEIVING_ACCOUNTS.find((a) => a.method === method);
  const expectedAccount = account?.number ?? "";
  const nameOk = hasRecipientName(text);
  const accountOk = account ? hasAccountNumber(text, method) : false;
  const amount = parseReceiptAmount(text);
  const amountOk =
    amount !== null && depositError(amount) === null && amount <= DEPOSIT_MAX;

  const missing: ReceiptCheck["missing"] = [];
  if (!nameOk) missing.push("name");
  if (!accountOk) missing.push("account");
  if (!amountOk) missing.push("amount");

  let reason = "Receipt verified";
  if (!account) reason = "Choose a valid receiving method";
  else if (missing.length) {
    const parts = missing.map((x) =>
      x === "name"
        ? `recipient name "${NAME}"`
        : x === "account"
          ? `${method} account ${expectedAccount}`
          : `transaction amount between ${DEPOSIT_MIN} and ${DEPOSIT_MAX.toLocaleString("en-US")} ETB`,
    );
    reason = `Could not verify ${parts.join(", ")}. Upload a clearer receipt screenshot.`;
  }

  return {
    ok: missing.length === 0 && !!account,
    name: nameOk,
    account: accountOk,
    amount: amountOk ? amount : null,
    method,
    expectedAccount,
    expectedName: NAME,
    missing,
    reason,
  };
}

/** Run local Tesseract OCR against a receipt image. Browser-only. */
export async function recognizeReceipt(
  file: File,
  onProgress?: (pct: number) => void,
): Promise<string> {
  if (typeof window === "undefined") throw new Error("OCR requires a browser");
  const Tesseract = await import("tesseract.js");
  const worker = await Tesseract.createWorker("eng", 1, {
    workerPath: "/ocr/worker.min.js",
    corePath: "/ocr/core",
    langPath: "/ocr",
    workerBlobURL: false,
    logger: (m) => {
      if (m.status === "recognizing text" && typeof m.progress === "number") {
        onProgress?.(Math.round(m.progress * 100));
      }
    },
  });
  try {
    const result = await worker.recognize(file);
    return result.data.text ?? "";
  } finally {
    await worker.terminate();
  }
}
