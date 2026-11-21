import { createClient, run } from "./lib/api.mjs";
import { printDownload, submitTransfer, waitForDownload } from "./lib/transfer.mjs";

await run(async () => {
  const [url, ...extra] = process.argv.slice(2);
  if (!url || extra.length) {
    throw new Error("Usage: npm run unrestrict -- '<file-url>'");
  }
  const request = createClient();
  const initial = await submitTransfer(request, url);
  printDownload(await waitForDownload(request, initial.linkId, initial));
});
