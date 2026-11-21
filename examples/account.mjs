import { createClient, run } from "./lib/api.mjs";

await run(async () => {
  const request = createClient();
  console.log(JSON.stringify(await request("/account"), null, 2));
});
