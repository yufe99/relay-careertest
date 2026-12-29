export default { async fetch(req, env) {
  const url = new URL(req.url);
  if (url.pathname === "/models") return Response.redirect(url.origin + "/models/", 301);
  if (url.pathname === "/robots.txt") {
    return new Response(
      "User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: https://relay.careertest.xyz/sitemap-models.xml\nSitemap: https://relay.careertest.xyz/sitemap.xml\n",
      { headers: { "content-type": "text/plain; charset=utf-8" } }
    );
  }
  if (url.pathname === "/sitemap.xml") {
    const asset = new URL("/sitemap-models.xml", url.origin);
    return env.ASSETS.fetch(new Request(asset, req));
  }
  return env.ASSETS.fetch(req);
}};
