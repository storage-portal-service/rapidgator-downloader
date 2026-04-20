import "dotenv/config";

const base =
  process.env.STORAGE_PORTAL_BASE_URL?.replace(/\/$/, "") ||
  "https://www.storage-portal.com";
const apiKey = process.env.STORAGE_PORTAL_API_KEY;

export function getApiKey() {
  if (!apiKey) {
    console.error(
      "Missing STORAGE_PORTAL_API_KEY. Copy .env.example to .env and set your key."
    );
    process.exit(1);
  }
  return apiKey;
}

export function apiUrl(path) {
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${base}/api/external/v1${p}`;
}
