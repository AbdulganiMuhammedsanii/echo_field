const PHONE_KEY = "fieldcall:v1:technician-phones";
const CALL_ENABLED_KEY = "fieldcall:v1:twilio-onsite-call-enabled";

type PhoneBook = Record<string, string>;

function readBook(): PhoneBook {
  try {
    const raw = localStorage.getItem(PHONE_KEY);
    return raw ? (JSON.parse(raw) as PhoneBook) : {};
  } catch {
    return {};
  }
}

function writeBook(book: PhoneBook): void {
  try {
    localStorage.setItem(PHONE_KEY, JSON.stringify(book));
  } catch {
    // private mode
  }
}

export function getTechnicianPhone(technicianId: string): string | null {
  return readBook()[technicianId] ?? null;
}

export function setTechnicianPhone(technicianId: string, e164: string): void {
  const book = readBook();
  book[technicianId] = e164;
  writeBook(book);
}

export function clearTechnicianPhone(technicianId: string): void {
  const book = readBook();
  delete book[technicianId];
  writeBook(book);
}

export function isOnSiteCallEnabled(): boolean {
  try {
    const v = localStorage.getItem(CALL_ENABLED_KEY);
    return v !== "false";
  } catch {
    return true;
  }
}

export function setOnSiteCallEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(CALL_ENABLED_KEY, enabled ? "true" : "false");
  } catch {
    // ignore
  }
}
