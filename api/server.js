import serverEntry from '@tanstack/react-start/server-entry';

// Vercel Edge Runtime handler — TanStack Start's serverEntry has a `fetch(request, env, ctx)
// method (Cloudflare Workers signature). We pass empty env/ctx since Vercel doesn't provide them.
export default async function handler(request) {
  try {
    return await serverEntry.fetch(request, {}, {});
  } catch (error) {
    console.error(error);
    return new Response('Internal Server Error', { status: 500 });
  }
}
