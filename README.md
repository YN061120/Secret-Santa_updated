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

## Stage 2
1. Run `supabase/02_app.sql`.
2. Add `MODERATOR_CODE` (20+ characters) and `APP_SECRET` (32+) in Vercel. Changing `APP_SECRET` breaks all participant codes.
3. Upload the files to GitHub, then open `/moderator`.

Logs: Supabase > Table Editor > `history` (actions) and `access_log` (IP and lookup link).

## Decided for Stage 4
Gift photos are stored as `Sender-Receiver.ext` using the two people's names (spaces become `_`).
Supabase Storage does not accept Arabic letters in file names, so Arabic names need an English spelling for the file.
Shared photo links use a random token, not the file name.

## Stage 3
Run `supabase/03_draw.sql`, then upload the files. Participants use `/`; the speed test moved to `/test`.

If you add someone after draws have started and the dashboard says they cannot be matched, reset one person's draw.

## Stage 4
Run `supabase/04_gift.sql` then `supabase/05_assign.sql`. Photos are stored under random ASCII paths; a photo opened from its link is named Sender-Recipient.
Test: draw, upload, submit, export, cancel a link, assign by hand.
