export const onRequest = async (context) => {
  const { request, env, ctx } = context;

  try {
    // Impor server TanStack Start (Nitro) yang menangani SSR
    const server = await import('../dist/server/server.js');

    if (server.default && typeof server.default.fetch === 'function') {
      return server.default.fetch(request, env, ctx);
    }
  } catch (err) {
    console.error('SSR error:', err);
  }

  return new Response('Not Found', { status: 404 });
};