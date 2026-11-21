import { getConfig } from "./config.mjs";

export class ApiError extends Error {
  constructor(httpStatus, status, message, retryInSeconds) {
    super(message);
    this.httpStatus = httpStatus;
    this.status = status;
    this.retryInSeconds = retryInSeconds;
  }
}

export function createClient() {
  const { apiKey, origin } = getConfig();

  return async function request(path, { method = "GET", body } = {}) {
    const headers = { Accept: "application/json", Authorization: `Bearer ${apiKey}` };
    if (body !== undefined) headers["Content-Type"] = "application/json";

    const signal = AbortSignal.timeout(120_000);
    let response;
    let text;
    try {
      response = await fetch(`${origin}/api/external/v1${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        redirect: "manual",
        signal,
      });
      text = await response.text();
    } catch {
      throw new Error(signal.aborted ? "API request timed out." : "API request failed before a response was received.");
    }

    if (response.status >= 300 && response.status < 400) {
      throw new Error(`API request was redirected (HTTP ${response.status}). Check STORAGE_PORTAL_BASE_URL.`);
    }

    let payload;
    try {
      payload = JSON.parse(text);
    } catch {
      throw new Error(`Expected a JSON API response (HTTP ${response.status}).`);
    }

    if (payload?.success === false && Number.isInteger(payload.status) && typeof payload.msg === "string") {
      let message = payload.msg.replaceAll(apiKey, "[redacted]");
      if (body?.password) message = message.replaceAll(body.password, "[redacted]");
      message = message.replace(/[\x00-\x1f\x7f-\x9f]/g, " ");
      throw new ApiError(response.status, payload.status, message, payload.retry_in_seconds);
    }

    if (!response.ok || payload?.success !== true ||
        !payload.data || typeof payload.data !== "object" || Array.isArray(payload.data)) {
      throw new Error(`Unexpected API response (HTTP ${response.status}).`);
    }

    return payload;
  };
}

export async function run(main) {
  try {
    await main();
  } catch (error) {
    if (error instanceof ApiError) {
      console.error(`HTTP ${error.httpStatus}, API status ${error.status}: ${error.message}`);
      if (Number.isFinite(error.retryInSeconds) && error.retryInSeconds > 0) {
        console.error(`Server retry delay: ${error.retryInSeconds}s.`);
      }
      if (error.status === 111) {
        console.error("Open a Storage Portal support ticket to request personal API access.");
      }
    } else {
      console.error(error.message);
    }
    process.exitCode = 1;
  }
}
