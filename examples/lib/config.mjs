import "dotenv/config";

export function getConfig() {
  const apiKey = process.env.STORAGE_PORTAL_API_KEY?.trim();
  if (!apiKey || apiKey === "obb_your_key_here") {
    throw new Error("Set STORAGE_PORTAL_API_KEY in your environment or .env.");
  }

  let base;
  try {
    base = new URL(process.env.STORAGE_PORTAL_BASE_URL || "https://www.storage-portal.com");
  } catch {
    throw new Error("STORAGE_PORTAL_BASE_URL must be a valid portal origin.");
  }

  const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(base.hostname);
  if (
    (base.protocol !== "https:" && !(loopback && base.protocol === "http:")) ||
    base.username || base.password || base.search || base.hash || base.pathname !== "/"
  ) {
    throw new Error("STORAGE_PORTAL_BASE_URL must be an HTTPS origin (HTTP is allowed on loopback).");
  }

  return { apiKey, origin: base.origin };
}
