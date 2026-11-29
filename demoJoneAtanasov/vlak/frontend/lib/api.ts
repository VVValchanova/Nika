import type { Locale } from "./locale";

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

export async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch("/api" + path, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    throw new ApiError("Няма връзка със сървъра. Опитайте отново.", 0);
  }
  if (!response.ok) {
    const result = await response.json().catch(() => null);
    const detail = typeof result?.detail === "string" ? result.detail : "Проверете въведените данни.";
    throw new ApiError(detail, response.status);
  }
  return response.status === 204 ? undefined as T : response.json();
}

export const message = (error: unknown) => error instanceof Error ? error.message : "Възникна грешка.";

export function localDate() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Sofia" }).format(new Date());
}

export const euros = (value: number, locale: Locale = "bg") => new Intl.NumberFormat(locale === "bg" ? "bg-BG" : "en-GB", {
  style: "currency", currency: "EUR",
}).format(value);

export function localTime(value: string, locale: Locale = "bg") {
  return new Intl.DateTimeFormat(locale === "bg" ? "bg-BG" : "en-GB", {
    timeZone: "Europe/Sofia", dateStyle: "medium", timeStyle: "short", hourCycle: "h23",
  }).format(new Date(value));
}
