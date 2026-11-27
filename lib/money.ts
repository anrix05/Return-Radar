/**
 * Parses an INR string (e.g. "499.99", "1,299.5", "0") into integer paise
 * without floating-point arithmetic errors.
 * Returns null for empty input, and throws on invalid format or negative values.
 */
export function parseInrToPaise(raw: string | number | null | undefined): number | null {
  if (raw === null || raw === undefined) return null;
  const cleaned = String(raw).trim().replace(/,/g, "");
  if (cleaned === "") return null;

  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) {
    throw new Error("Enter a valid non-negative INR amount with up to 2 decimal places.");
  }

  const [rupeesPart, paisePart = ""] = cleaned.split(".");
  const rupees = Number(rupeesPart);
  const paise = Number(paisePart.padEnd(2, "0"));
  const total = rupees * 100 + paise;

  if (!Number.isSafeInteger(total) || total < 0) {
    throw new Error("Amount is too large.");
  }

  return total;
}

/**
 * Formats integer paise into a plain decimal string suitable for form inputs.
 */
export function paiseToInrInput(paise: number | null | undefined): string {
  if (paise == null) return "";
  const whole = Math.floor(paise / 100);
  const frac = paise % 100;
  if (frac === 0) return String(whole);
  return `${whole}.${String(frac).padStart(2, "0")}`;
}

