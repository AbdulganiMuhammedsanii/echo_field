/** Normalize a US phone input to E.164 (+1XXXXXXXXXX). Returns null if invalid. */
export function normalizeToE164(input: string): string | null {
  const digits = input.replace(/\D/g, "");
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  if (digits.length >= 11 && input.trim().startsWith("+")) {
    const withPlus = `+${digits}`;
    if (/^\+[1-9]\d{7,14}$/.test(withPlus)) return withPlus;
  }
  return null;
}

export function isValidE164(phone: string): boolean {
  return /^\+[1-9]\d{7,14}$/.test(phone);
}

export function formatPhoneDisplay(e164: string): string {
  const digits = e164.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("1")) {
    const d = digits.slice(1);
    return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
  }
  return e164;
}

export function maskPhone(e164: string): string {
  const digits = e164.replace(/\D/g, "");
  if (digits.length >= 4) return `••• ••• ${digits.slice(-4)}`;
  return "••••";
}
