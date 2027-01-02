export const onRequest = async (context) => {
  const { request, env, ctx } = context;
  const url = new URL(request.url);

  // Vite/TanStack Start places compiled client assets under dist/client/ while the
  // Pages output root is dist/. Static lookups for /assets/*, /favicon.ico and
  // /robots.txt therefore miss at the output root. Rewrite those paths to the
  // client/ directory and serve them via the ASSETS binding before falling back
  // to SSR, so stylesheets and scripts load in production.
  const isAsset =
    url.pathname.startsWith('/assets/') ||
    url.pathname === '/favicon.ico' ||
    url.pathname === '/robots.txt';

  if (isAsset && env.ASSETS) {
    try {
      const assetUrl = new URL(request.url);
      assetUrl.pathname = '/client' + assetUrl.pathname;
      const asset = await env.ASSETS.fetch(
        new Request(assetUrl.toString(), request),
      );
      if (asset.status !== 404) {
        return asset;
      }
    } catch (err) {
      // fall through to SSR
    }
  }

  try {
    // Impor server TanStack Start (Nitro) yang menangani SSR.
    // dist/ dihasilkan oleh vite build selama Cloudflare Pages build.
    const server = await import('../dist/server/server.js');

    if (server.default && typeof server.default.fetch === 'function') {
      return server.default.fetch(request, env, ctx);
    }

    if (typeof server.fetch === 'function') {
      return server.fetch(request, env, ctx);
    }
  } catch (err) {
    console.error('SSR error:', err?.message ?? err);
  }

  return new Response('Not Found', { status: 404 });
};
