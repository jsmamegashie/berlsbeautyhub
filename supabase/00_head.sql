-- BERLS BEAUTY HUB: paste this whole file into Supabase > SQL Editor and press Run. Once only.
-- FIRST change the email on the next line to the salon owner's sign-in email.
select set_config('berls.owner', 'OWNER@EXAMPLE.COM', false);
do $$ begin if current_setting('berls.owner') ilike 'owner@example.com' then
  raise exception 'Change OWNER@EXAMPLE.COM at the top of this file to the owner''s real email, then run it again.'; end if; end $$;

