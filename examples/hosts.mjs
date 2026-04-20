/**
 * List supported hosts (Rapidgator, Keep2share, NitroFlare, Turbobit, etc.)
 * with per-host limits and traffic hints.
 * API: GET /api/external/v1/hosts/grouped
 */
import { apiUrl, getApiKey } from "./lib/config.mjs";

const res = await fetch(apiUrl("/hosts/grouped"), {
  headers: {
    Authorization: `Bearer ${getApiKey()}`,
  },
});

const body = await res.json();
console.log(JSON.stringify(body, null, 2));
process.exit(res.ok ? 0 : 1);
