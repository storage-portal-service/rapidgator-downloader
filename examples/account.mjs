/**
 * Fetch account / traffic (premium quota, remaining bytes).
 * API: GET /api/external/v1/account
 */
import { apiUrl, getApiKey } from "./lib/config.mjs";

const res = await fetch(apiUrl("/account"), {
  headers: {
    Authorization: `Bearer ${getApiKey()}`,
  },
});

const body = await res.json();
console.log(JSON.stringify(body, null, 2));
process.exit(res.ok ? 0 : 1);
