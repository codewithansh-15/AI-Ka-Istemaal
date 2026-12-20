export interface ResilienceOptions {
  timeoutMs?: number;
  retries?: number;
  baseDelayMs?: number;
}

let consecutiveFailures = 0;
let circuitOpenUntil = 0;

export function getCircuitState(): { state: "closed" | "open"; consecutiveFailures: number } {
  if (Date.now() < circuitOpenUntil) {
    return { state: "open", consecutiveFailures };
  }
  return { state: "closed", consecutiveFailures };
}

export async function fetchWithResilience(
  input: RequestInfo | URL,
  init: RequestInit = {},
  options: ResilienceOptions = {}
): Promise<Response> {
  const { timeoutMs = 8000, retries = 2, baseDelayMs = 200 } = options;

  if (Date.now() < circuitOpenUntil) {
    throw new Error("Circuit breaker is temporarily open due to repeated failures.");
  }

  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(input, { ...init, signal: controller.signal });
      clearTimeout(timer);
      if (res.status >= 500 && attempt < retries) {
        await new Promise((r) => setTimeout(r, baseDelayMs * Math.pow(2, attempt)));
        continue;
      }
      consecutiveFailures = 0;
      return res;
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
      consecutiveFailures += 1;
      if (consecutiveFailures >= 5) {
        circuitOpenUntil = Date.now() + 15_000;
      }
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, baseDelayMs * Math.pow(2, attempt)));
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error("Request failed after retries.");
}
