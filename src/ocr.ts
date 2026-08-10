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
    // Skip lines that are mostly digits/punctuation (phone numbers, addresses, dates)
    const letters = line.replace(/[^a-zA-Z]/g, '');
    if (letters.length >= 3) {
      return line.replace(/[*#_]+/g, '').trim().slice(0, 60);
    }
  }
  return null;
}

const MONEY = /\$?\s?(\d{1,4}\.\d{2})\b/g;

function extractAmount(lines: string[]): number | null {
  const totalKeywords = /\b(total|amount due|balance due|grand total)\b/i;
  const subtotalKeywords = /\b(sub\s?total|subtotal)\b/i;

  for (const line of lines) {
    if (totalKeywords.test(line) && !subtotalKeywords.test(line)) {
      const match = [...line.matchAll(MONEY)];
      if (match.length > 0) {
        return Number(match[match.length - 1][1]);
      }
    }
  }

  // Fallback: largest dollar amount anywhere on the receipt
  let max: number | null = null;
  for (const line of lines) {
    for (const match of line.matchAll(MONEY)) {
      const value = Number(match[1]);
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

function extractDate(lines: string[]): string | null {
  const today = new Date();
  for (const line of lines) {
    for (const { regex, toKey } of DATE_PATTERNS) {
      const match = line.match(regex);
      if (match) {
        const key = toKey(match);
        if (key && isPlausibleReceiptDate(key, today)) return key;
      }
    }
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
