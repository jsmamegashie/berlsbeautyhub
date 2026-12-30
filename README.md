# Berls Beauty Hub
One app for clients, stylists and the salon admin. Until the Supabase keys are set, the site shows the menu but says online booking opens soon. `VITE_DEMO=1` runs it on sample data.

## Finish the setup: Supabase
1. Create a Supabase project called Berls Beauty Hub (London region).
2. Authentication > Sign In / Providers: turn OFF "Allow new users to sign up".
3. Authentication > Users > Add user: the owner's email and a strong password, with auto-confirm on.
4. SQL Editor: paste `supabase/setup.sql`, change the owner email at the top, press Run.
5. In Vercel > Project > Settings > Environment Variables add `VITE_SUPABASE_URL` (project URL) and `VITE_SUPABASE_KEY` (the **publishable** key, never the secret key). Redeploy. Booking and team sign-in switch on.
6. Sign in at `/team`, open More: check every price, add stylists and hours, WhatsApp and MoMo, and real photos.
7. For each stylist who signs in, add a user in Supabase with the same email as in More > Team. They sign in at `/team` and can add it to their home screen as **Berls Team**.

## Work on it
`npm install`, `npm run dev`, `npm run build`, `npm test`.
Set `PGURL` to a local Postgres loaded with `tests/shim.sql`, `supabase/01_schema.sql` and `supabase/02_starting_menu.sql` to test the real database rules too.

## Photos
Files in `src/photos` are stand-ins from Pexels (free licence, no credit needed). They are not Berls’ clients. Upload real work in Team > More > Styles before launch, and replace `hero.webp` and `hair.webp` when you have a hero photo.
