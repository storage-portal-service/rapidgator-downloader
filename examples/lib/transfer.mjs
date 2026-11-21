import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { setTimeout as sleep } from "node:timers/promises";
import { ApiError } from "./api.mjs";

const retryDelays = new Map([
  [52, 600], // Insufficient traffic
  [54, 3600], // Daily host limit
  [55, 120], // Host concurrency
  [56, 120], // Low-speed slots
  [105, 60], // Maintenance
  [107, 120], // Server traffic pool
]);
const maxRetries = 3;
const maxPolls = 600;

function parseHttpUrl(value) {
  const url = new URL(value);
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) {
    throw new Error("Expected an HTTP(S) URL without embedded credentials.");
  }
  return url;
}

async function waitSeconds(seconds) {
  const milliseconds = Math.ceil(seconds * 1000);
  if (!Number.isFinite(seconds) || milliseconds < 1 || milliseconds > 2 ** 31 - 1) {
    throw new Error("API returned an unsupported wait interval.");
  }
  await sleep(milliseconds);
}

function askPassword(status) {
  if (!process.stdin.isTTY || !process.stderr.isTTY) {
    throw new Error(
      `API status ${status}: ${status === 109 ? "File password required" : "File password rejected"}. ` +
      "Set STORAGE_PORTAL_FILE_PASSWORD or run in an interactive terminal."
    );
  }

  return new Promise((resolve, reject) => {
    const muted = new Writable({ write(_chunk, _encoding, callback) { callback(); } });
    const input = createInterface({ input: process.stdin, output: muted, terminal: true, historySize: 0 });
    input.once("line", (password) => {
      resolve(password);
      input.close();
    });
    input.once("close", () => reject(new Error("File password prompt cancelled.")));
    console.error(status === 109 ? "Enter file password:" : "Incorrect password. Enter the corrected file password:");
  });
}

export async function submitTransfer(request, url) {
  try {
    parseHttpUrl(url);
  } catch {
    throw new Error("Provide a public HTTP(S) file URL without embedded credentials.");
  }

  let password = process.env.STORAGE_PORTAL_FILE_PASSWORD || undefined;
  for (let retries = 0; ; retries += 1) {
    try {
      const { data } = await request("/unrestrict", { method: "POST", body: { url, password } });
      return data;
    } catch (error) {
      if (!(error instanceof ApiError) || retries === maxRetries) throw error;

      if (error.status === 109 || error.status === 110) {
        password = await askPassword(error.status);
        if (!password) throw error;
        continue;
      }

      const fallback = retryDelays.get(error.status);
      if (fallback === undefined) throw error;
      const delay = error.retryInSeconds ?? fallback;
      if (!Number.isFinite(delay) || delay <= 0) throw error;
      console.error(`HTTP ${error.httpStatus}, API status ${error.status}: ${error.message}`);
      console.error(`Retry ${retries + 1}/${maxRetries} in ${delay}s.`);
      await waitSeconds(delay);
    }
  }
}

export async function waitForDownload(request, linkId, initial) {
  if (typeof linkId !== "string" || !linkId || /[\s\x00-\x1f\x7f-\x9f]/.test(linkId) ||
      linkId === "." || linkId === "..") {
    throw new Error("A valid linkId is required to poll the transfer.");
  }
  const path = `/link/${encodeURIComponent(linkId)}`;
  console.error(`Link ID: ${linkId}`);

  let data = initial;
  let polls = 0;
  if (!data) {
    ({ data } = await request(path));
    polls += 1;
  }
  while (true) {
    if (data.remote_status === "error") {
      throw new Error("The remote transfer failed.");
    }
    if (data.linkId !== linkId || typeof data.download_ready !== "boolean" ||
        typeof data.remote_status !== "string") {
      throw new Error("API returned an invalid transfer response.");
    }
    if (data.download_ready) {
      try {
        if (typeof data.link !== "string" || parseHttpUrl(data.link).protocol !== "https:") {
          throw new Error();
        }
      } catch {
        throw new Error("API reported the transfer ready without a valid HTTPS download URL.");
      }
      return data;
    }
    if (polls >= maxPolls) {
      throw new Error(`Transfer still pending after ${maxPolls} polls. Use npm run link with the link ID to continue.`);
    }
    await waitSeconds(data.poll_after_seconds ?? 2);
    ({ data } = await request(path));
    polls += 1;
  }
}

export function printDownload(data) {
  console.log("Direct URL:\n", data.link);
  console.log("\nFull payload:\n", JSON.stringify(data, null, 2));
}
