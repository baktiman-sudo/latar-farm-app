# Latar Farm App

Aplikasi integrated farming (pertanian dan perternakan). Untuk pertanian ada tanaman durian, alpukat, kelapa, tanaman sela (sayur, cabe). Selain itu juga ada domba, cacing, dan ayam.

## Development

You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

The app will run at `http://localhost:5173` (or the port shown by Vite).

## Environment

Copy `.env.example` to `.env` and fill in your Supabase credentials:

```
SUPABASE_URL=your-supabase-project-url
SUPABASE_PUBLISHABLE_KEY=your-supabase-anon-key
VITE_SUPABASE_URL=your-supabase-project-url
VITE_SUPABASE_PUBLISHABLE_KEY=your-supabase-anon-key
```

## Database

This project uses Supabase. Migrations are in `supabase/migrations/`. Apply them to your Supabase project via the SQL Editor in the Supabase Dashboard.
