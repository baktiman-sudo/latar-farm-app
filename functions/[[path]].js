export const onRequest = async (context) => {
  const { request, env, ctx } = context;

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
