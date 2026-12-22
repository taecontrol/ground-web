# Ground website

This site lets people explore a decision and its assigned work before installing [Ground](https://github.com/taecontrol/ground). The example uses fictional data. The screenshots show the Ground interface in English and Spanish.

Use Node.js 24 or later and npm. Run `npm ci`, then `npm run dev` for a local Cloudflare preview. Open `/` for English or `/es` for Spanish.

Edit the two language files in `src` together. Run `npx playwright install chromium` once, or set `CHROMIUM_PATH` to a local Chromium executable. Run `npm test` to build and test both languages.

`npm run build` writes the static site to `dist`. Sign in with `npx wrangler login` and check the account with `npx wrangler whoami`. If you have access to multiple accounts, set `CLOUDFLARE_ACCOUNT_ID` to the account that owns `taecontrol.com`. Run `npm run deploy` to publish the site at [ground.taecontrol.com](https://ground.taecontrol.com).
