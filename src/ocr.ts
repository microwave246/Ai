import { createWorker, OEM } from 'tesseract.js';

export interface OcrResult {
  store: string | null;
  amount: number | null;
  date: string | null; // YYYY-MM-DD
}

const base = import.meta.env.BASE_URL;

export async function scanReceipt(image: Blob): Promise<OcrResult> {
  const worker = await createWorker('eng', OEM.LSTM_ONLY, {
    workerPath: `${base}tesseract/worker.min.js`,
    corePath: `${base}tesseract/core`,
    langPath: `${base}tesseract/lang-data`,
    cacheMethod: 'write',
    gzip: true,
  });

  try {
    const {
      data: { text },
    } = await worker.recognize(image);
    return parseReceiptText(text);
  } finally {
    await worker.terminate();
  }
}

export function parseReceiptText(text: string): OcrResult {
  const lines = text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  return {
    store: extractStore(lines),
    amount: extractAmount(lines),
    date: extractDate(lines),
  };
}

function extractStore(lines: string[]): string | null {
  for (const line of lines) {
    const cleaned = line.replace(/[*#_~|]+/g, ' ').replace(/\s+/g, ' ').trim();
    const nonSpace = cleaned.replace(/\s/g, '');
    if (nonSpace.length === 0) continue;

    // A store name line should be mostly letters, not digits/symbols/barcode
    // noise (which is common on the first few lines of a low-quality scan).
    const letters = cleaned.replace(/[^a-zA-Z]/g, '');
    const letterRatio = letters.length / nonSpace.length;
    if (letters.length >= 3 && letterRatio >= 0.6) {
      return cleaned.slice(0, 60);
    }
  }
  return null;
}

// Matches amounts in either decimal convention: "14.87", "1,234.56", "1.234,56".
const MONEY = /(\d{1,3}(?:[.,]\d{3})*[.,]\d{2})\b/g;

function normalizeAmount(raw: string): number {
  const decimalIndex = Math.max(raw.lastIndexOf(','), raw.lastIndexOf('.'));
  const intPart = raw.slice(0, decimalIndex).replace(/[.,]/g, '');
  const decPart = raw.slice(decimalIndex + 1);
  return Number(`${intPart}.${decPart}`);
}

function extractAmount(lines: string[]): number | null {
  const totalKeywords = /\b(total|amount due|balance due|grand total)\b/i;
  const subtotalKeywords = /\b(sub\s?total|subtotal)\b/i;

  for (const line of lines) {
    if (totalKeywords.test(line) && !subtotalKeywords.test(line)) {
      const match = [...line.matchAll(MONEY)];
      if (match.length > 0) {
        return normalizeAmount(match[match.length - 1][1]);
      }
    }
  }

  // Fallback: largest amount anywhere on the receipt
  let max: number | null = null;
  for (const line of lines) {
    for (const match of line.matchAll(MONEY)) {
      const value = normalizeAmount(match[1]);
      if (max === null || value > max) max = value;
    }
  }
  return max;
}

const DATE_PATTERNS: { regex: RegExp; toKey: (m: RegExpMatchArray) => string | null }[] = [
  {
    // MM/DD/YYYY or MM-DD-YYYY
    regex: /\b(\d{1,2})[/-](\d{1,2})[/-](\d{4})\b/,
    toKey: (m) => toDateKey(Number(m[3]), Number(m[1]), Number(m[2])),
  },
  {
    // MM/DD/YY or MM-DD-YY
    regex: /\b(\d{1,2})[/-](\d{1,2})[/-](\d{2})\b/,
    toKey: (m) => toDateKey(2000 + Number(m[3]), Number(m[1]), Number(m[2])),
  },
  {
    // YYYY-MM-DD
    regex: /\b(\d{4})-(\d{1,2})-(\d{1,2})\b/,
    toKey: (m) => toDateKey(Number(m[1]), Number(m[2]), Number(m[3])),
  },
];

const DATE_LABEL = /\b(date|purchased|sold|trans(?:action)?)\b/i;

function extractDate(lines: string[]): string | null {
  const today = new Date();

  // Tier 1: a date pattern on a line that's actually labeled as a date —
  // high confidence.
  for (const line of lines) {
    if (!DATE_LABEL.test(line)) continue;
    const key = findDateInLine(line, today);
    if (key) return key;
  }

  // Tier 2: an unlabeled date pattern, but only if it's essentially the
  // whole line. Product codes, barcodes, and lot numbers can accidentally
  // match a date shape (e.g. "2025 2 09 1 8C0000"), so only trust a bare
  // match when there's little else on the line to be a false positive.
  for (const line of lines) {
    const key = findDateInLine(line, today, { requireIsolated: true });
    if (key) return key;
  }

  return null;
}

function findDateInLine(
  line: string,
  today: Date,
  { requireIsolated = false }: { requireIsolated?: boolean } = {},
): string | null {
  for (const { regex, toKey } of DATE_PATTERNS) {
    const match = line.match(regex);
    if (!match) continue;

    if (requireIsolated) {
      const remainder = line.replace(match[0], '').replace(/[^a-zA-Z0-9]/g, '');
      if (remainder.length > 4) continue;
    }

    const key = toKey(match);
    if (key && isPlausibleReceiptDate(key, today)) return key;
  }
  return null;
}

function toDateKey(year: number, month: number, day: number): string | null {
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

function isPlausibleReceiptDate(key: string, today: Date): boolean {
  const date = new Date(key);
  if (Number.isNaN(date.getTime())) return false;
  const twoYearsAgo = new Date(today);
  twoYearsAgo.setFullYear(today.getFullYear() - 2);
  const oneDayAhead = new Date(today);
  oneDayAhead.setDate(today.getDate() + 1);
  return date >= twoYearsAgo && date <= oneDayAhead;
}
