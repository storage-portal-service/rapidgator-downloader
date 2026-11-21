import { createClient, run } from "./lib/api.mjs";
import { printDownload, waitForDownload } from "./lib/transfer.mjs";

await run(async () => {
  const [linkId, ...extra] = process.argv.slice(2);
  if (!linkId || extra.length) {
    throw new Error("Usage: npm run link -- '<linkId>'");
  }
  printDownload(await waitForDownload(createClient(), linkId));
});
