# Secret Santa

Next.js + Supabase + Vercel (functions in Frankfurt, `fra1`).

## Folders
- `app/` pages and server routes
- `lib/` server-only helpers
- `supabase/` SQL to paste into the Supabase SQL Editor, in number order

## Stage 1 setup
1. Supabase > SQL Editor > run `supabase/01_health.sql`.
2. Upload these files to a private GitHub repository (not the `.git` folder).
3. Vercel > Add New > Project > import the repository. Add `SUPABASE_URL` and `SUPABASE_SECRET_KEY`.
4. Deploy and open the site. Changing a variable later requires a redeploy.

## Test
The page should show "Database connected", region `fra1`, five query times and a page load time.
