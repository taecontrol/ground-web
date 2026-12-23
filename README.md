# Ground website

This site lets people explore a decision and its assigned work before installing [Ground](https://github.com/taecontrol/ground). The example uses fictional data. The screenshots show the Ground interface in English and Spanish.

Use Node.js 24 or later and npm. Run `npm ci`, then `npm run dev` for a local Cloudflare preview. Open `/` for English or `/es` for Spanish.

Edit the two language files in `src` together. Run `npx playwright install chromium` once, or set `CHROMIUM_PATH` to a local Chromium executable. Run `npm test` to build and test both languages.

`npm run build` writes the static site to `dist`. Sign in with `npx wrangler login` and check the account with `npx wrangler whoami`. If you have access to multiple accounts, set `CLOUDFLARE_ACCOUNT_ID` to the account that owns `taecontrol.com`. Run `npm run deploy` to publish the site at [ground.taecontrol.com](https://ground.taecontrol.com).

## Documentation

Open `/docs` or `/es/docs` to start with the current release. Each link after the redirect includes the manual edition. Patch releases share an edition. Keep earlier editions in `edition.js` and put the current release first. A `null` entry after it publishes a preview of Ground's `main` branch. When the beta ships, update the installation commands to use its tag, replace `null` with the release number and move that edition first.

Edit the matching articles under `docs/<edition>/en` and `docs/<edition>/es`. Each Markdown file starts with one plain title and one introductory paragraph. Give every second-level heading a stable ID, such as `## Trusted proxy {#trusted-proxy}`. Keep the same IDs in the same order in both languages. Link to another article with a relative filename like `configuration.md`. Add new articles to the navigation in `docs.js`.

The build writes HTML, Markdown and a localized `llms.txt` index. The Cloudflare Worker negotiates the format for documentation requests. Browser navigation gets HTML. Clients that request Markdown or accept any format outside browser navigation get Markdown. Append `.md` to force Markdown even in a browser. The same article supplies both formats. Markdown links to screenshots instead of embedding them.

Run the preview through Wrangler to test the redirects and headers. For example, compare these requests against the same article.

```sh
curl -i -H 'Accept: text/html' http://localhost:8787/docs/0.4/installation
curl -i -H 'Accept: text/markdown' http://localhost:8787/docs/0.4/installation
```
