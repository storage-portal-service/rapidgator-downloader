/**
 * Submit a file URL (e.g. Rapidgator), poll until the file is on the remote
 * cache, then print the direct HTTPS link for your downloader / curl / aria2.
 *
 * API:
 *   POST /api/external/v1/unrestrict
 *   GET  /api/external/v1/link/{linkId}
 */
import { apiUrl, getApiKey } from "./lib/config.mjs";

const fileUrl =
  process.argv[2] ||
  "https://rapidgator.net/file/example/example.avi";

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

const key = getApiKey();
const headers = {
  Authorization: `Bearer ${key}`,
  "Content-Type": "application/json",
};

const post = await fetch(apiUrl("/unrestrict"), {
  method: "POST",
  headers,
  body: JSON.stringify({ url: fileUrl }),
});

const initial = await post.json();
if (!post.ok || !initial.success) {
  console.error(JSON.stringify(initial, null, 2));
  process.exit(1);
}

const linkId = initial.data?.linkId;
if (!linkId) {
  console.error("No linkId in response:", initial);
  process.exit(1);
}

let data = initial.data;

if (data.remote_status === "error") {
  console.error("Remote error:", JSON.stringify(data, null, 2));
  process.exit(1);
}

let attempts = 0;
const maxAttempts = 600;

while (!data.download_ready && data.remote_status !== "error" && attempts < maxAttempts) {
  const waitSec = Number(data.poll_after_seconds) || 2;
  await sleep(waitSec * 1000);

  const poll = await fetch(apiUrl(`/link/${encodeURIComponent(linkId)}`), {
    headers: { Authorization: `Bearer ${key}` },
  });
  const json = await poll.json();
  if (!poll.ok || !json.success) {
    console.error(JSON.stringify(json, null, 2));
    process.exit(1);
  }
  data = json.data;
  attempts += 1;
  process.stderr.write(
    `[${data.remote_status}] download_ready=${data.download_ready}\n`
  );
}

if (data.remote_status === "error") {
  console.error("Remote error:", JSON.stringify(data, null, 2));
  process.exit(1);
}

if (!data.download_ready || !data.link) {
  console.error("Timed out or link not ready:", JSON.stringify(data, null, 2));
  process.exit(1);
}

console.log("Direct URL:\n", data.link);
console.log("\nFull payload:\n", JSON.stringify(data, null, 2));
