-- BERLS BEAUTY HUB: paste this whole file into Supabase > SQL Editor and press Run. Once only.
-- FIRST change the email on the next line to the salon owner's sign-in email.
select set_config('berls.owner', 'OWNER@EXAMPLE.COM', false);
do $$ begin if current_setting('berls.owner') ilike 'owner@example.com' then
  raise exception 'Change OWNER@EXAMPLE.COM at the top of this file to the owner''s real email, then run it again.'; end if; end $$;

-- Berls Beauty Hub: tables, rules and every action the app can take.
-- Tables are closed to the public. The app only talks to the functions below,
-- and each one checks who is calling. Run once in the Supabase SQL editor.

create table staff(
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 60),
  email text unique,
  role text not null default 'stylist' check (role in ('admin','stylist')),
  bookable boolean not null default true,
  active boolean not null default true,
  sort int not null default 0
);
create table staff_hours(
  staff_id uuid not null references staff on delete cascade,
  dow int not null check (dow between 0 and 6),            -- 0 = Sunday
  open_min int not null, close_min int not null,
  primary key (staff_id, dow),
  check (open_min >= 0 and close_min <= 1440 and open_min < close_min)
);
create table time_off(
  staff_id uuid not null references staff on delete cascade,
  day date not null, primary key (staff_id, day)
);
create table photos(
  id uuid primary key default gen_random_uuid(),
  data text not null check (data ~ '^data:image/(jpeg|png|webp);base64,' and length(data) < 420000),
  created_at timestamptz not null default now()
);
create table services(
  id uuid primary key default gen_random_uuid(),
  slug text unique not null check (slug ~ '^[a-z0-9-]+$'),
  category text not null, name text not null, blurb text not null default '',
  look text not null default 'sleek',
  price int not null check (price >= 0),
  long_extra int not null default 0 check (long_extra >= 0),
  minutes int not null check (minutes between 15 and 720),
  photo_id uuid references photos on delete set null,
  active boolean not null default true, sort int not null default 0
);
create table addons(
  id uuid primary key default gen_random_uuid(),
  name text not null, price int not null check (price >= 0),
  minutes int not null default 0 check (minutes between 0 and 240),
  active boolean not null default true, sort int not null default 0
);
create table staff_services(
  staff_id uuid not null references staff on delete cascade,
  service_id uuid not null references services on delete cascade,
  primary key (staff_id, service_id)
);
create table clients(
  id uuid primary key default gen_random_uuid(),
  phone text unique not null, name text not null,
  note text not null default '', hair text not null default '',
  birthday text check (birthday ~ '^(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$'),   -- month and day only
  tags jsonb not null default '[]', offers_ok boolean not null default false,
  created_at timestamptz not null default now()
);
create table client_log(
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients on delete cascade,
  kind text not null check (kind in ('note','message','followup')),
  body text not null check (length(body) between 1 and 600),
  due date, done boolean not null default false, by_name text not null default '',
  created_at timestamptz not null default now()
);
create index on client_log (client_id);
create table quotes(
  id uuid primary key default gen_random_uuid(),
  token uuid unique not null default gen_random_uuid(),
  client_id uuid not null references clients on delete cascade,
  details text not null default '', hair_length text not null default '',
  photo_id uuid references photos on delete set null,
  status text not null default 'open' check (status in ('open','quoted','booked','declined')),
  price int, minutes int, reply text not null default '',
  created_at timestamptz not null default now()
);
create table bookings(
  id uuid primary key default gen_random_uuid(),
  token uuid unique not null default gen_random_uuid(),
  client_id uuid not null references clients on delete restrict,
  staff_id uuid not null references staff on delete restrict,
  service_id uuid references services on delete restrict,
  quote_id uuid references quotes on delete set null,
  title text not null,
  day date not null, start_min int not null, end_min int not null,
  hair_length text not null default '', addons jsonb not null default '[]',
  note text not null default '', inspo jsonb not null default '[]',
  photo_id uuid references photos on delete set null,
  total int not null, deposit int not null,
  deposit_paid int not null default 0, balance_paid int not null default 0,
  deposit_ref text not null default '',
  photo_ok boolean not null default false,
  status text not null default 'pending'
    check (status in ('pending','confirmed','completed','no_show','cancelled','expired')),
  hold_until timestamptz, created_at timestamptz not null default now(),
  check (start_min >= 0 and end_min <= 1440 and start_min < end_min)
);
create index on bookings (day, staff_id);
create index on bookings (client_id);
create table reviews(
  booking_id uuid primary key references bookings on delete cascade,
  rating int not null check (rating between 1 and 5),
  body text not null default '', shown boolean not null default false,
  created_at timestamptz not null default now()
);
create table settings(
  id boolean primary key default true check (id),
  area text not null default 'Laterbiokorshie, Accra', address text not null default '',
  hours_text text not null default 'Tuesday to Sunday, 9am to 7pm',
  whatsapp text not null default '', instagram text not null default '',
  momo_number text not null default '', momo_name text not null default '',
  deposit_pct int not null default 20 check (deposit_pct between 0 and 100),
  hold_minutes int not null default 120 check (hold_minutes between 15 and 2880),
  notice_hours int not null default 3 check (notice_hours between 0 and 168),
  change_hours int not null default 24 check (change_hours between 0 and 168),
  max_days int not null default 45 check (max_days between 7 and 180)
);
insert into settings default values;

do $$ declare t text; begin
  foreach t in array array['staff','staff_hours','time_off','photos','services','addons','staff_services',
    'clients','client_log','quotes','bookings','reviews','settings'] loop
    execute format('alter table %I enable row level security', t);
    execute format('revoke all on %I from anon, authenticated', t);
  end loop; end $$;

-- ---------- private helpers ----------
create schema if not exists private;

create function private.now_local() returns timestamp language sql stable as
$$ select now() at time zone 'Africa/Accra' $$;

create function private.me() returns staff language sql stable security definer set search_path=public as $$
  select s.* from staff s join auth.users u on lower(u.email)=lower(s.email)
  where u.id = auth.uid() and u.email_confirmed_at is not null and s.active $$;

create function private.need_admin() returns void language plpgsql stable security definer set search_path=public as $$
begin if coalesce((private.me()).role,'') <> 'admin' then
  raise exception 'Sign in as an admin to do this.' using errcode='42501'; end if; end $$;

create function private.clean_phone(p text) returns text language plpgsql immutable as $$
declare d text := regexp_replace(coalesce(p,''),'\D','','g'); begin
  if d like '00%' then d := substr(d,3); end if;
  if d ~ '^0\d{9}$' then d := '233'||substr(d,2); end if;
  if d !~ '^[1-9]\d{8,14}$' then raise exception 'Check the WhatsApp number. It should look like 024 123 4567.'; end if;
  return d; end $$;

create function private.save_photo(p text) returns uuid language plpgsql security definer set search_path=public as $$
declare i uuid; begin
  if coalesce(p,'')='' then return null; end if;
  if (private.me()).id is null and (select count(*) from photos where created_at > now()-interval '1 hour') >= 60 then
    raise exception 'Too many photos right now. Send it on WhatsApp instead.'; end if;
  insert into photos(data) values(p) returning id into i; return i; end $$;

create function private.client(p_name text, p_phone text) returns uuid language plpgsql security definer set search_path=public as $$
declare i uuid; n text := btrim(coalesce(p_name,'')); ph text := private.clean_phone(p_phone); begin
  if length(n) not between 2 and 80 then raise exception 'Enter your name.'; end if;
  insert into clients(phone,name) values(ph,n)
    on conflict(phone) do update set phone=excluded.phone returning id into i;
  return i; end $$;

-- A booking blocks the chair if it is confirmed or done, or if its hold is still running.
create function private.blocks(b bookings) returns boolean language sql stable as $$
  select b.status in ('confirmed','completed') or (b.status='pending' and (b.hold_until is null or b.hold_until > now())) $$;

create function private.free(p_service uuid, p_staff uuid, p_minutes int, p_from date, p_days int, p_skip uuid, p_admin boolean)
returns table(day date, start_min int, staff_id uuid) language sql stable security definer set search_path=public as $$
  select d.day, m.start_min, s.id
  from settings st
  cross join lateral (select (p_from+i)::date as day from generate_series(0, least(greatest(p_days,1),62)-1) i) d
  join staff s on s.active and s.bookable and (p_staff is null or s.id=p_staff)
  join staff_hours h on h.staff_id=s.id and h.dow=extract(dow from d.day)
  cross join lateral (select g as start_min from generate_series(h.open_min, h.close_min-p_minutes, 30) g) m
  where (p_service is null or exists(select 1 from staff_services x where x.staff_id=s.id and x.service_id=p_service))
    and d.day <= private.now_local()::date + st.max_days
    and d.day + make_interval(mins=>m.start_min) >=
        private.now_local() + case when p_admin then interval '-30 minutes' else make_interval(hours=>st.notice_hours) end
    and not exists(select 1 from time_off t where t.staff_id=s.id and t.day=d.day)
    and not exists(select 1 from bookings b where b.staff_id=s.id and b.day=d.day and b.id is distinct from p_skip
      and private.blocks(b) and b.start_min < m.start_min+p_minutes and b.end_min > m.start_min) $$;

create function private.addon_rows(p jsonb) returns table(id uuid, name text, price int, minutes int)
language sql stable security definer set search_path=public as $$
  select a.id,a.name,a.price,a.minutes from addons a
  where a.active and a.id::text in (select jsonb_array_elements_text(coalesce(p,'[]'))) order by a.sort $$;

create function private.booking_json(b bookings, p_admin boolean) returns jsonb language sql stable security definer set search_path=public as $$
  select jsonb_build_object('id',b.id,'title',b.title,'service_id',b.service_id,'day',b.day,'start',b.start_min,'end',b.end_min,
    'staff_id',b.staff_id,'staff',s.name,'client',c.name,'hair',c.hair,'hair_length',b.hair_length,'addons',b.addons,'note',b.note,
    'inspo',b.inspo,'photo_id',b.photo_id,'total',b.total,'deposit',b.deposit,'deposit_paid',b.deposit_paid,
    'balance_paid',b.balance_paid,'photo_ok',b.photo_ok,'hold_until',b.hold_until,'claimed',b.deposit_ref<>'',
    'status',case when b.status='pending' and not private.blocks(b) then 'expired' else b.status end,
    'visits',(select count(*) from bookings x where x.client_id=b.client_id and x.status='completed'))
  || case when p_admin then jsonb_build_object('phone',c.phone,'client_id',c.id,'token',b.token,'deposit_ref',b.deposit_ref) else '{}' end
  from staff s, clients c where s.id=b.staff_id and c.id=b.client_id $$;

-- ---------- anyone ----------
create function site_info() returns jsonb language sql stable security definer set search_path=public as $$
  select jsonb_build_object(
    'settings', (select to_jsonb(s)-'id' from settings s),
    'services', coalesce((select jsonb_agg(to_jsonb(s)-'active' order by s.sort,s.name) from services s where s.active),'[]'),
    'addons', coalesce((select jsonb_agg(to_jsonb(a)-'active' order by a.sort) from addons a where a.active),'[]'),
    'staff', coalesce((select jsonb_agg(jsonb_build_object('id',t.id,'name',t.name,
        'services',(select coalesce(jsonb_agg(x.service_id),'[]') from staff_services x where x.staff_id=t.id)) order by t.sort,t.name)
        from staff t where t.active and t.bookable),'[]'),
    'reviews', coalesce((select jsonb_agg(r order by r.created_at desc) from (
        select v.rating,v.body,b.title,split_part(c.name,' ',1) as name,v.created_at from reviews v
        join bookings b on b.id=v.booking_id join clients c on c.id=b.client_id where v.shown order by v.created_at desc limit 12) r),'[]')) $$;

create function get_photo(p_id uuid) returns text language sql stable security definer set search_path=public as
$$ select data from photos where id=p_id $$;

create function free_slots(p_service uuid default null, p_staff uuid default null, p_addons jsonb default '[]',
  p_from date default null, p_days int default 14, p_token uuid default null, p_quote uuid default null, p_walkin boolean default false)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare m int; skip uuid; svc uuid := p_service; adm boolean := coalesce(p_walkin and (private.me()).role='admin',false); begin
  if p_token is not null then
    select b.end_min-b.start_min,b.id,b.service_id into m,skip,svc from bookings b where b.token=p_token;
  elsif p_quote is not null then
    select q.minutes into m from quotes q where q.token=p_quote and q.status='quoted'; svc := null;
  elsif svc is null then m := 60;
  else select s.minutes + coalesce((select sum(a.minutes) from private.addon_rows(p_addons) a),0) into m from services s where s.id=svc and s.active;
  end if;
  if m is null then raise exception 'That style is not available.'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('day',f.day,'start',f.start_min,'staff',f.ids) order by f.day,f.start_min)
    from (select x.day,x.start_min,jsonb_agg(x.staff_id) ids
      from private.free(svc,p_staff,m,greatest(coalesce(p_from,private.now_local()::date),private.now_local()::date),p_days,skip,adm) x
      group by 1,2) f),'[]'); end $$;

create function create_booking(p jsonb) returns jsonb language plpgsql security definer set search_path=public as $$
declare st settings; sv services; q quotes; adm boolean := coalesce((p->>'walkin')::boolean and (private.me()).role='admin',false);
  c uuid; m int; tot int; dep int; ads jsonb; who uuid; b bookings; ttl text;
  d date := (p->>'day')::date; s0 int := (p->>'start')::int; len text := left(coalesce(p->>'hair_length',''),20); begin
  select * into st from settings;
  lock table bookings in share row exclusive mode;      -- two people can never take the same chair
  if coalesce(p->>'quote','')<>'' then
    select * into q from quotes where token=(p->>'quote')::uuid and status='quoted' for update;
    if q.id is null then raise exception 'This quote has already been used or is not ready.'; end if;
    c := q.client_id; m := q.minutes; tot := q.price; ttl := 'Custom style'; ads := '[]'; len := q.hair_length;
  else
    select * into sv from services where id=(p->>'service')::uuid and active;
    if sv.id is null then raise exception 'That style is not available.'; end if;
    c := private.client(p->>'name',p->>'phone');
    if (p->>'offers_ok')::boolean then update clients set offers_ok=true where id=c; end if;
    if not adm and (select count(*) from bookings x where x.client_id=c and x.status='pending' and private.blocks(x)) >= 2 then
      raise exception 'You already have bookings waiting for a deposit. Pay or cancel those first.'; end if;
    select coalesce(jsonb_agg(jsonb_build_object('name',a.name,'price',a.price)),'[]'),
      sv.price+coalesce(sum(a.price),0), sv.minutes+coalesce(sum(a.minutes),0)
      into ads,tot,m from private.addon_rows(p->'addons') a;
    if len='Long' then tot := tot+sv.long_extra; end if;
    ttl := sv.name;
  end if;
  select f.staff_id into who from private.free(case when q.id is null then sv.id end,nullif(p->>'staff','')::uuid,m,d,1,null,adm) f
    where f.day=d and f.start_min=s0
    order by (select count(*) from bookings x where x.staff_id=f.staff_id and x.day=d and private.blocks(x)), random() limit 1;
  if who is null then raise exception 'That time has just been taken. Pick another one.' using errcode='P0002'; end if;
  dep := ceil(tot*st.deposit_pct/100.0);
  insert into bookings(client_id,staff_id,service_id,quote_id,title,day,start_min,end_min,hair_length,addons,note,inspo,photo_id,
      total,deposit,photo_ok,status,hold_until)
    values(c,who,sv.id,q.id,ttl,d,s0,s0+m,len,ads,left(coalesce(p->>'note',''),600),
      case when jsonb_typeof(p->'inspo')='array' and jsonb_array_length(p->'inspo')<=8 then p->'inspo' else '[]' end,
      coalesce(q.photo_id,private.save_photo(p->>'photo')),tot,case when adm then 0 else dep end,coalesce((p->>'photo_ok')::boolean,false),
      case when adm or dep=0 then 'confirmed' else 'pending' end,
      case when adm or dep=0 then null else now()+make_interval(mins=>st.hold_minutes) end) returning * into b;
  if q.id is not null then update quotes set status='booked' where id=q.id; end if;
  return jsonb_build_object('token',b.token); end $$;

create function my_booking(p_token uuid) returns jsonb language plpgsql stable security definer set search_path=public as $$
declare b bookings; st settings; begin
  select * into b from bookings where token=p_token; if b.id is null then return null; end if;
  select * into st from settings;
  return private.booking_json(b,false) - 'visits' - 'hair' || jsonb_build_object('token',b.token,
    'can_change', b.status in ('pending','confirmed') and private.blocks(b)
      and b.day+make_interval(mins=>b.start_min) > private.now_local()+make_interval(hours=>st.change_hours),
    'review',(select jsonb_build_object('rating',r.rating,'body',r.body) from reviews r where r.booking_id=b.id)); end $$;

create function claim_deposit(p_token uuid, p_ref text) returns void language plpgsql security definer set search_path=public as $$
begin
  if length(btrim(coalesce(p_ref,''))) < 2 then raise exception 'Enter the name on the MoMo account you paid from.'; end if;
  lock table bookings in share row exclusive mode;
  update bookings b set deposit_ref=left(btrim(p_ref),80), hold_until=null
    where token=p_token and status='pending' and private.blocks(b);
  if not found then raise exception 'This hold has ended. Message the salon so they can sort out your payment.'; end if; end $$;

create function move_booking(p_token uuid, p_day date, p_start int) returns void language plpgsql security definer set search_path=public as $$
declare b bookings; who uuid; begin
  lock table bookings in share row exclusive mode;
  select * into b from bookings where token=p_token;
  if not coalesce((my_booking(p_token)->>'can_change')::boolean,false) then raise exception 'It is too late to change this online. Message the salon.'; end if;
  select f.staff_id into who from private.free(b.service_id,null,b.end_min-b.start_min,p_day,1,b.id,false) f
    where f.day=p_day and f.start_min=p_start order by (f.staff_id=b.staff_id) desc limit 1;
  if who is null then raise exception 'That time has just been taken. Pick another one.'; end if;
  update bookings set day=p_day,start_min=p_start,end_min=p_start+(b.end_min-b.start_min),staff_id=who where id=b.id; end $$;

create function cancel_booking(p_token uuid) returns void language plpgsql security definer set search_path=public as $$
begin
  if not coalesce((my_booking(p_token)->>'can_change')::boolean,false) then raise exception 'It is too late to cancel this online. Message the salon.'; end if;
  update bookings set status='cancelled',hold_until=null where token=p_token; end $$;

create function add_review(p_token uuid, p_rating int, p_body text) returns void language plpgsql security definer set search_path=public as $$
declare i uuid; begin
  select id into i from bookings where token=p_token and status='completed';
  if i is null then raise exception 'You can review after your appointment.'; end if;
  insert into reviews(booking_id,rating,body) values(i,p_rating,left(btrim(coalesce(p_body,'')),500))
    on conflict(booking_id) do update set rating=excluded.rating,body=excluded.body,shown=false; end $$;

create function request_quote(p jsonb) returns jsonb language plpgsql security definer set search_path=public as $$
declare c uuid; t uuid; begin
  c := private.client(p->>'name',p->>'phone');
  if length(btrim(coalesce(p->>'details','')))<5 and coalesce(p->>'photo','')='' then raise exception 'Add a photo or describe the style.'; end if;
  if (select count(*) from quotes where client_id=c and status='open')>=3 then raise exception 'You already have quotes waiting. The salon will reply soon.'; end if;
  insert into quotes(client_id,details,hair_length,photo_id) values(c,left(coalesce(p->>'details',''),600),left(coalesce(p->>'hair_length',''),20),
    private.save_photo(p->>'photo')) returning token into t;
  return jsonb_build_object('token',t); end $$;

create function my_quote(p_token uuid) returns jsonb language sql stable security definer set search_path=public as $$
  select to_jsonb(q)-'client_id'-'id' from quotes q where token=p_token $$;

-- ---------- signed-in team ----------
create function whoami() returns jsonb language sql stable security definer set search_path=public as $$
  select jsonb_build_object('id',m.id,'name',m.name,'role',m.role) from private.me() m where m.id is not null $$;

create function my_day(p_day date) returns jsonb language plpgsql stable security definer set search_path=public as $$
declare m staff := private.me(); begin
  if m.id is null then raise exception 'Sign in first.' using errcode='42501'; end if;
  return jsonb_build_object(
    'bookings',coalesce((select jsonb_agg(private.booking_json(b,false) order by b.start_min) from bookings b
      where b.staff_id=m.id and b.day=p_day and (b.status in ('confirmed','completed','no_show') or private.blocks(b))),'[]'),
    'week',coalesce((select jsonb_object_agg(x.day,x.n) from (select b.day,count(*) n from bookings b where b.staff_id=m.id
      and b.day between p_day-7 and p_day+21 and b.status in ('confirmed','completed') group by 1) x),'{}'),
    'off',exists(select 1 from time_off t where t.staff_id=m.id and t.day=p_day),
    'hours',(select jsonb_build_object('open',h.open_min,'close',h.close_min) from staff_hours h where h.staff_id=m.id and h.dow=extract(dow from p_day)),
    'month_done',(select count(*) from bookings b where b.staff_id=m.id and b.status='completed' and date_trunc('month',b.day)=date_trunc('month',p_day))); end $$;

create function finish_booking(p_id uuid, p_status text, p_balance int default 0) returns void language plpgsql security definer set search_path=public as $$
declare m staff := private.me(); b bookings; begin
  select * into b from bookings where id=p_id for update;
  if m.id is null or b.id is null or (m.role<>'admin' and b.staff_id<>m.id) then raise exception 'This is not your booking.' using errcode='42501'; end if;
  if p_status not in ('completed','no_show') then raise exception 'Unknown status.'; end if;
  if b.status<>'confirmed' then raise exception 'Only a confirmed booking can be finished.'; end if;
  if b.day > private.now_local()::date then raise exception 'This appointment has not happened yet.'; end if;
  if p_balance < 0 or p_balance > b.total*3 then raise exception 'Check the balance amount.'; end if;
  update bookings set status=p_status, balance_paid=case when p_status='completed' then p_balance else 0 end where id=p_id; end $$;

-- ---------- admin ----------
create function admin_today() returns jsonb language plpgsql stable security definer set search_path=public as $$
declare t date := private.now_local()::date; begin perform private.need_admin();
  return jsonb_build_object('day',t,
    'bookings',coalesce((select jsonb_agg(private.booking_json(b,true) order by b.start_min) from bookings b where b.day=t and (b.status in ('confirmed','completed','no_show') or private.blocks(b))),'[]'),
    'deposits',coalesce((select jsonb_agg(private.booking_json(b,true) order by (b.deposit_ref='') , b.created_at) from bookings b where b.status='pending' and private.blocks(b)),'[]'),
    'tomorrow',coalesce((select jsonb_agg(private.booking_json(b,true) order by b.start_min) from bookings b where b.day=t+1 and b.status='confirmed'),'[]'),
    'quotes',(select count(*) from quotes where status='open'),
    'reviews',(select count(*) from reviews where not shown),
    'followups',coalesce((select jsonb_agg(jsonb_build_object('id',l.id,'body',l.body,'due',l.due,'client_id',c.id,'client',c.name,'phone',c.phone) order by l.due) from client_log l join clients c on c.id=l.client_id where l.kind='followup' and not l.done and l.due<=t),'[]'),
    'birthdays',coalesce((select jsonb_agg(jsonb_build_object('client_id',c.id,'client',c.name,'phone',c.phone,'day',d.day) order by d.day) from generate_series(0,6) i cross join lateral (select t+i as day) d join clients c on c.birthday=to_char(d.day,'MM-DD')),'[]')); end $$;

create function admin_bookings(p_from date, p_to date) returns jsonb language plpgsql stable security definer set search_path=public as $$
begin perform private.need_admin();
  return coalesce((select jsonb_agg(private.booking_json(b,true) order by b.day,b.start_min) from bookings b where b.day between p_from and p_to),'[]'); end $$;

create function admin_deposit(p_id uuid, p_amount int) returns void language plpgsql security definer set search_path=public as $$
declare b bookings; begin perform private.need_admin();
  lock table bookings in share row exclusive mode;
  select * into b from bookings where id=p_id;
  if b.status is distinct from 'pending' then raise exception 'This booking is not waiting for a deposit.'; end if;
  if p_amount < 0 or p_amount > b.total then raise exception 'Check the deposit amount.'; end if;
  if exists(select 1 from bookings x where x.id<>b.id and x.staff_id=b.staff_id and x.day=b.day and private.blocks(x)
    and x.start_min<b.end_min and x.end_min>b.start_min) then raise exception 'The hold ended and someone else now has this time.'; end if;
  update bookings set status='confirmed',deposit_paid=p_amount,hold_until=null where id=p_id; end $$;

create function admin_cancel(p_id uuid) returns void language plpgsql security definer set search_path=public as $$
begin perform private.need_admin();
  update bookings set status='cancelled',hold_until=null where id=p_id and status in ('pending','confirmed');
  if not found then raise exception 'This booking is already closed.'; end if; end $$;

create function admin_move(p_id uuid, p_day date, p_start int, p_staff uuid) returns void language plpgsql security definer set search_path=public as $$
declare b bookings; who uuid; begin perform private.need_admin();
  lock table bookings in share row exclusive mode;
  select * into b from bookings where id=p_id;
  if b.id is null or b.status not in ('pending','confirmed') then raise exception 'This booking is already closed.'; end if;
  select f.staff_id into who from private.free(b.service_id,p_staff,b.end_min-b.start_min,p_day,1,b.id,true) f
    where f.day=p_day and f.start_min=p_start order by (f.staff_id=b.staff_id) desc limit 1;
  if who is null then raise exception 'That time has just been taken. Pick another one.'; end if;
  update bookings set day=p_day,start_min=p_start,end_min=p_start+(b.end_min-b.start_min),staff_id=who where id=p_id; end $$;

create function admin_day_off(p_staff uuid, p_day date, p_off boolean) returns void language plpgsql security definer set search_path=public as $$
begin perform private.need_admin();
  if p_off then insert into time_off values(p_staff,p_day) on conflict do nothing; else delete from time_off where staff_id=p_staff and day=p_day; end if; end $$;

create function admin_quotes() returns jsonb language plpgsql stable security definer set search_path=public as $$
begin perform private.need_admin();
  return coalesce((select jsonb_agg(to_jsonb(q)||jsonb_build_object('client',c.name,'phone',c.phone) order by (q.status<>'open'),q.created_at desc)
    from (select * from quotes order by created_at desc limit 100) q join clients c on c.id=q.client_id),'[]'); end $$;

create function admin_reply_quote(p_id uuid, p_price int, p_minutes int, p_reply text, p_decline boolean default false) returns void
language plpgsql security definer set search_path=public as $$
begin perform private.need_admin();
  if not p_decline and (coalesce(p_price,0)<=0 or coalesce(p_minutes,0) not between 15 and 720) then raise exception 'Enter a price and how long it takes.'; end if;
  update quotes set price=p_price,minutes=p_minutes,reply=left(coalesce(p_reply,''),400),status=case when p_decline then 'declined' else 'quoted' end
    where id=p_id and status in ('open','quoted');
  if not found then raise exception 'This quote is already closed.'; end if; end $$;

create function admin_lists() returns jsonb language plpgsql stable security definer set search_path=public as $$
begin perform private.need_admin();
  return jsonb_build_object(
    'services',coalesce((select jsonb_agg(to_jsonb(s) order by s.sort,s.name) from services s),'[]'),
    'addons',coalesce((select jsonb_agg(to_jsonb(a) order by a.sort) from addons a),'[]'),
    'staff',coalesce((select jsonb_agg(to_jsonb(t)||jsonb_build_object(
      'services',(select coalesce(jsonb_agg(x.service_id),'[]') from staff_services x where x.staff_id=t.id),
      'hours',(select coalesce(jsonb_object_agg(h.dow,jsonb_build_array(h.open_min,h.close_min)),'{}') from staff_hours h where h.staff_id=t.id),
      'off',(select coalesce(jsonb_agg(o.day order by o.day),'[]') from time_off o where o.staff_id=t.id and o.day>=private.now_local()::date)) order by t.sort,t.name) from staff t),'[]'),
    'settings',(select to_jsonb(s)-'id' from settings s),
    'reviews',coalesce((select jsonb_agg(jsonb_build_object('id',v.booking_id,'rating',v.rating,'body',v.body,'shown',v.shown,'client',c.name,'title',b.title) order by v.created_at desc)
      from reviews v join bookings b on b.id=v.booking_id join clients c on c.id=b.client_id),'[]')); end $$;

create function admin_save_service(p jsonb) returns uuid language plpgsql security definer set search_path=public as $$
declare i uuid := nullif(p->>'id','')::uuid; ph uuid; begin perform private.need_admin();
  if btrim(coalesce(p->>'name',''))='' then raise exception 'Give the style a name.'; end if;
  ph := private.save_photo(p->>'photo');
  if i is null then
    insert into services(slug,category,name,blurb,look,price,long_extra,minutes,photo_id,active,sort)
    values(btrim(regexp_replace(lower(p->>'name'),'[^a-z0-9]+','-','g'),'-')||'-'||substr(gen_random_uuid()::text,1,4),p->>'category',btrim(p->>'name'),coalesce(p->>'blurb',''),
      coalesce(p->>'look','sleek'),(p->>'price')::int,coalesce((p->>'long_extra')::int,0),(p->>'minutes')::int,ph,coalesce((p->>'active')::boolean,true),99) returning id into i;
    insert into staff_services select s.id,i from staff s where s.bookable;
  else
    update services set category=p->>'category',name=btrim(p->>'name'),blurb=coalesce(p->>'blurb',''),look=coalesce(p->>'look',look),price=(p->>'price')::int,
      long_extra=coalesce((p->>'long_extra')::int,0),minutes=(p->>'minutes')::int,active=coalesce((p->>'active')::boolean,true),photo_id=coalesce(ph,photo_id) where id=i;
  end if; return i; end $$;

create function admin_save_addon(p jsonb) returns void language plpgsql security definer set search_path=public as $$
begin perform private.need_admin();
  if btrim(coalesce(p->>'name',''))='' then raise exception 'Give the add-on a name.'; end if;
  if nullif(p->>'id','') is null then insert into addons(name,price,minutes,sort) values(btrim(p->>'name'),(p->>'price')::int,coalesce((p->>'minutes')::int,0),99);
  else update addons set name=btrim(p->>'name'),price=(p->>'price')::int,minutes=coalesce((p->>'minutes')::int,0),active=coalesce((p->>'active')::boolean,true) where id=(p->>'id')::uuid; end if; end $$;

create function admin_save_staff(p jsonb) returns uuid language plpgsql security definer set search_path=public as $$
declare i uuid := nullif(p->>'id','')::uuid; me staff := private.me(); begin perform private.need_admin();
  if btrim(coalesce(p->>'name',''))='' then raise exception 'Enter a name.'; end if;
  if i=me.id and (p->>'role'<>'admin' or not coalesce((p->>'active')::boolean,true) or lower(coalesce(p->>'email',''))<>lower(me.email)) then
    raise exception 'You cannot remove your own admin access or change your own sign-in email.'; end if;
  if i is null then insert into staff(name,email,role,bookable,active,sort) values(btrim(p->>'name'),nullif(lower(btrim(p->>'email')),''),p->>'role',(p->>'bookable')::boolean,true,99) returning id into i;
  else update staff set name=btrim(p->>'name'),email=nullif(lower(btrim(p->>'email')),''),role=p->>'role',bookable=(p->>'bookable')::boolean,active=coalesce((p->>'active')::boolean,true) where id=i; end if;
  delete from staff_services where staff_id=i;
  insert into staff_services select i,x::uuid from jsonb_array_elements_text(coalesce(p->'services','[]')) x;
  delete from staff_hours where staff_id=i;
  insert into staff_hours select i,k::int,(v->>0)::int,(v->>1)::int from jsonb_each(coalesce(p->'hours','{}')) e(k,v);
  delete from time_off where staff_id=i and day>=private.now_local()::date;
  insert into time_off select distinct i,x::date from jsonb_array_elements_text(coalesce(p->'off','[]')) x on conflict do nothing;
  return i; end $$;

create function admin_save_settings(p jsonb) returns void language plpgsql security definer set search_path=public as $$
declare w text := coalesce(p->>'whatsapp',''); begin perform private.need_admin();
  if w<>'' then w := private.clean_phone(w); end if;
  update settings set area=p->>'area',address=coalesce(p->>'address',''),hours_text=p->>'hours_text',whatsapp=w,
    instagram=regexp_replace(coalesce(p->>'instagram',''),'^.*/|[^A-Za-z0-9._]','','g'),momo_number=coalesce(p->>'momo_number',''),momo_name=coalesce(p->>'momo_name',''),
    deposit_pct=(p->>'deposit_pct')::int,hold_minutes=(p->>'hold_minutes')::int,notice_hours=(p->>'notice_hours')::int,change_hours=(p->>'change_hours')::int,max_days=(p->>'max_days')::int where id; end $$;

create function admin_clients() returns jsonb language plpgsql stable security definer set search_path=public as $$
begin perform private.need_admin();
  return coalesce((select jsonb_agg(x order by x.last desc nulls last,x.name) from (
    select c.id,c.name,c.phone,c.birthday,c.tags,c.offers_ok,c.created_at::date as since,count(b.id) filter (where b.status='completed') visits,
      coalesce(sum(b.deposit_paid+b.balance_paid) filter (where b.status in ('completed','no_show','confirmed')),0) spent,
      count(b.id) filter (where b.status='no_show') no_shows,max(b.day) filter (where b.status='completed') as last,
      min(b.day) filter (where b.status='confirmed' and b.day>=private.now_local()::date) as next,
      case when count(b.id) filter (where b.status='completed')>1 then round((max(b.day) filter (where b.status='completed')-min(b.day) filter (where b.status='completed'))::numeric/(count(b.id) filter (where b.status='completed')-1))::int end as gap,
      (select max(l.created_at) from client_log l where l.client_id=c.id and l.kind='message') as messaged
    from clients c left join bookings b on b.client_id=c.id where c.phone not like 'removed%' group by c.id) x),'[]'); end $$;

create function admin_client(p_id uuid) returns jsonb language plpgsql stable security definer set search_path=public as $$
begin perform private.need_admin();
  return (select to_jsonb(c)||jsonb_build_object(
    'bookings',coalesce((select jsonb_agg(private.booking_json(b,true) order by b.day desc,b.start_min desc) from (select * from bookings where client_id=c.id order by day desc limit 60) b),'[]'),
    'log',coalesce((select jsonb_agg(to_jsonb(l)-'client_id' order by l.created_at desc) from (select * from client_log where client_id=c.id order by created_at desc limit 60) l),'[]')) from clients c where c.id=p_id); end $$;

create function admin_save_client(p jsonb) returns uuid language plpgsql security definer set search_path=public as $$
declare i uuid := nullif(p->>'id','')::uuid; begin perform private.need_admin();
  if length(btrim(coalesce(p->>'name','')))<2 then raise exception 'Enter a name.'; end if;
  if i is null then
    if exists(select 1 from clients where phone=private.clean_phone(p->>'phone')) then raise exception 'You already have a client with this number.'; end if;
    i := private.client(p->>'name',p->>'phone');
  else
    if exists(select 1 from clients where phone=private.clean_phone(p->>'phone') and id<>i) then raise exception 'Another client already has this number.'; end if;
    update clients set phone=private.clean_phone(p->>'phone') where id=i;
  end if;
  update clients set name=left(btrim(p->>'name'),80),note=left(coalesce(p->>'note',''),600),hair=left(coalesce(p->>'hair',''),600),birthday=nullif(p->>'birthday',''),
    tags=case when jsonb_typeof(p->'tags')='array' and jsonb_array_length(p->'tags')<=12 then p->'tags' else '[]' end,offers_ok=coalesce((p->>'offers_ok')::boolean,false) where id=i;
  return i; end $$;

create function admin_log(p_client uuid, p_kind text, p_body text, p_due date default null) returns void language plpgsql security definer set search_path=public as $$
begin perform private.need_admin();
  if btrim(coalesce(p_body,''))='' then raise exception 'Write something first.'; end if;
  if p_kind='followup' and p_due is null then raise exception 'Pick a day for the reminder.'; end if;
  insert into client_log(client_id,kind,body,due,by_name) values(p_client,p_kind,left(btrim(p_body),600),p_due,(private.me()).name); end $$;

create function admin_log_done(p_id uuid, p_done boolean) returns void language plpgsql security definer set search_path=public as $$
begin perform private.need_admin(); update client_log set done=p_done where id=p_id; end $$;

-- Wipes someone's personal details but keeps the takings right.
create function admin_forget_client(p_id uuid) returns void language plpgsql security definer set search_path=public as $$
begin perform private.need_admin();
  if exists(select 1 from bookings b where b.client_id=p_id and b.day>=private.now_local()::date and (b.status='confirmed' or (b.status='pending' and private.blocks(b)))) then
    raise exception 'They still have a booking coming up. Cancel it first.'; end if;
  delete from photos where id in (select photo_id from bookings where client_id=p_id union select photo_id from quotes where client_id=p_id);
  delete from quotes where client_id=p_id; delete from client_log where client_id=p_id;
  delete from reviews where booking_id in (select id from bookings where client_id=p_id);
  update bookings set note='',deposit_ref='',inspo='[]',photo_ok=false,token=gen_random_uuid() where client_id=p_id;
  update clients set name='Removed client',phone='removed-'||id,note='',hair='',birthday=null,tags='[]',offers_ok=false where id=p_id; end $$;

create function admin_money(p_month date) returns jsonb language plpgsql stable security definer set search_path=public as $$
declare a date := date_trunc('month',p_month)::date; z date := (date_trunc('month',p_month)+interval '1 month')::date; begin perform private.need_admin();
  return (with b as (select x.*,s.name sname,x.deposit_paid+x.balance_paid paid from bookings x join staff s on s.id=x.staff_id where x.day>=a and x.day<z and x.status in ('confirmed','completed','no_show','cancelled'))
    select jsonb_build_object('received',coalesce(sum(paid),0),
      'still_due',coalesce(sum(total-paid) filter (where status='confirmed'),0),
      'done',count(*) filter (where status='completed'),'no_shows',count(*) filter (where status='no_show'),
      'services',(select coalesce(jsonb_agg(y order by y.paid desc),'[]') from (select title as name,sum(paid) paid,count(*) n from b where status='completed' group by 1) y),
      'staff',(select coalesce(jsonb_agg(y order by y.paid desc),'[]') from (select sname as name,sum(paid) paid,count(*) n from b where status='completed' group by 1) y)) from b); end $$;

create function admin_show_review(p_id uuid, p_shown boolean) returns void language plpgsql security definer set search_path=public as $$
begin perform private.need_admin(); update reviews set shown=p_shown where booking_id=p_id; end $$;

-- ---------- who may call what ----------
revoke all on schema private from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function site_info(), get_photo(uuid), free_slots(uuid,uuid,jsonb,date,int,uuid,uuid,boolean), create_booking(jsonb), my_booking(uuid),
  claim_deposit(uuid,text), move_booking(uuid,date,int), cancel_booking(uuid), add_review(uuid,int,text), request_quote(jsonb), my_quote(uuid), whoami()
  to anon, authenticated;
grant execute on function my_day(date), finish_booking(uuid,text,int), admin_today(), admin_bookings(date,date), admin_deposit(uuid,int), admin_cancel(uuid), admin_move(uuid,date,int,uuid), admin_day_off(uuid,date,boolean),
  admin_quotes(), admin_reply_quote(uuid,int,int,text,boolean), admin_lists(), admin_save_service(jsonb), admin_save_addon(jsonb), admin_save_staff(jsonb),
  admin_save_settings(jsonb), admin_clients(), admin_client(uuid), admin_save_client(jsonb), admin_log(uuid,text,text,date), admin_log_done(uuid,boolean), admin_forget_client(uuid), admin_money(date), admin_show_review(uuid,boolean) to authenticated;

-- Starting menu, copied from the prices clients saw on the old GitHub site.
-- CHECK EVERY PRICE AND LENGTH with the salon, then edit them in Team app > More > Styles.
insert into services(slug,category,name,blurb,look,price,minutes,sort) values
('knotless-braids','Braids','Knotless braids','Feather-light at the root, so there is less pull on your scalp.','knotless',200,240,1),
('box-braids','Braids','Box braids','Classic squared parts, in the size and length you choose.','box',180,240,2),
('cornrows','Braids','Cornrows','Neat rows braided close to the scalp, straight back or patterned.','cornrows',120,120,3),
('closure-install','Wigs','Closure install','A closure wig laid flat and styled to your face.','wavy',180,120,4),
('frontal-install','Wigs','Frontal install','Ear-to-ear lace, customised hairline, styled any way you like.','sleek',280,150,5),
('wig-revamp','Wigs','Wig revamp','Wash, treat and restyle a wig you already own.','bounce',120,90,6),
('twist-out','Natural','Twist out','Defined, soft curls set on your own hair.','coils',90,90,7),
('wash-and-style','Natural','Wash and style','A proper wash, detangle and simple finish.','waves',80,60,8),
('silk-press','Natural','Silk press','Straight, glossy and swinging, with heat protection first.','press',150,90,9),
('loc-retwist','Locs','Loc retwist','Fresh roots, clean parts, dried and set.','locs',130,90,10),
('loc-styling','Locs','Loc styling','Updos, barrels and braided styles for your locs.','locstyle',150,90,11),
('starter-locs','Locs','Starter locs','Begin your locs with even parts and a plan for upkeep.','starter',250,180,12),
('full-colour','Colour','Full colour','One rich, even shade from root to tip.','colour',350,180,13),
('highlights','Colour','Highlights','Lighter pieces placed where the light would catch them.','highlights',280,180,14),
('toning','Colour','Toning','Refresh faded colour and take out brass.','toning',200,90,15);
insert into addons(name,price,minutes,sort) values
('Hair wash and blow-dry',30,30,1),('Deep conditioning',40,30,2),('Scalp treatment',35,20,3),('Trim',25,15,4),('Hair oiling',20,10,5);

insert into staff(name,email,role,bookable) values ('Salon owner', lower(trim(current_setting('berls.owner'))), 'admin', false);
