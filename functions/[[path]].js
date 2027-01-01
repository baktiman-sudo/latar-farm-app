export const onRequest = async (context) => {
  const { request } = context;

  try {
    // Impor server TanStack Start (Nitro) yang menangani SSR
    const server = await import('../server/index.mjs');

    if (typeof server.fetch === 'function') {
      return server.fetch(request);
    }

    if (server.default && typeof server.default.fetch === 'function') {
      return server.default.fetch(request);
    }
  } catch (err) {
    console.error('SSR error:', err);
  }

  return new Response('Not Found', { status: 404 });
};
