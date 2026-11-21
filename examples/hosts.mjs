import { createClient, run } from "./lib/api.mjs";

await run(async () => {
  const [mode, ...extra] = process.argv.slice(2);
  if ((mode !== undefined && mode !== "--flat") || extra.length) {
    throw new Error("Usage: npm run hosts [-- --flat]");
  }
  const request = createClient();
  const path = mode === "--flat" ? "/hosts" : "/hosts/grouped";
  console.log(JSON.stringify(await request(path), null, 2));
});
