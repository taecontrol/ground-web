import Negotiator from "negotiator";
import { editions } from "./edition.js";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const match = url.pathname.match(/^(\/es)?\/docs(?:\/(.*?))?\/?$/);
    if (!match || !["GET", "HEAD"].includes(request.method)) return env.ASSETS.fetch(request);

    const [, locale = "", path = ""] = match;
    if (!path || editions.includes(path)) {
      url.pathname = `${locale}/docs/${path || editions[0]}/installation`;
      return Response.redirect(url, 302);
    }
    if (url.pathname.endsWith("/")) {
      url.pathname = url.pathname.slice(0, -1);
      return Response.redirect(url, 308);
    }
    const direct = path.endsWith(".md");
    if (path.endsWith(".html")) return env.ASSETS.fetch(request);

    const formats = ["text/markdown", "text/html"];
    if (request.headers.get("Sec-Fetch-Mode") === "navigate") formats.reverse();
    const type = direct ? "text/markdown" :
      new Negotiator({headers: {accept: request.headers.get("Accept") ?? "*/*"}}).mediaType(formats);
    if (!type) return new Response(null, {status: 406, headers: {Vary: "Accept, Sec-Fetch-Mode"}});

    url.pathname = `${locale}/docs/${path.replace(/\.md$/, "")}`;
    const alternate = url.pathname + ".md";
    if (type === "text/markdown") url.pathname = alternate;
    const asset = await env.ASSETS.fetch(new Request(url, request));
    if (asset.status === 404 && type === "text/markdown") {
      return new Response(request.method === "HEAD" ? null : locale ? "Página no encontrada." : "Page not found.",
        {status: 404, headers: {"Content-Type": "text/markdown; charset=utf-8", "Vary": "Accept, Sec-Fetch-Mode"}});
    }
    const response = new Response(asset.body, asset);
    response.headers.append("Vary", "Accept, Sec-Fetch-Mode");
    if (asset.ok) {
      response.headers.set("Content-Type", type + "; charset=utf-8");
      response.headers.set("Link", `<${alternate}>; rel="alternate"; type="text/markdown"`);
    }
    return response;
  },
};
