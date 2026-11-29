-- =====================================================================
-- KávéZone – adatbázis (Supabase / PostgreSQL)
-- Futtasd le egyben: Supabase → SQL Editor → New query → Run.
-- Minden ellenőrzés (QR, távolság, napi 1 értékelés, pontok, beváltás)
-- a szerveren történik, a telefonon futó app ezt nem tudja megkerülni.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- beállítások ----------
-- Ezeket bármikor átírhatod (pl. a hatótávot).
create or replace function kz_setting(k text) returns numeric
language sql immutable as $$
  select case k
    when 'range_m'        then 150     -- ennyi méteren belül kell lenni a kávézótól
    when 'leave_m'        then 250     -- ennél messzebb az aktiválás megszűnik
    when 'active_min'     then 60      -- QR-aktiválás ideje percben
    when 'pending_hours'  then 24      -- ennyi ideig függőben vannak a pontok
    when 'coupon_min'     then 10      -- élő kupon érvényessége percben
    when 'base_points'    then 10      -- alappont egy értékelésért
    when 'auto_hide'      then 3       -- ennyi jelentés után automatikusan rejtve
  end
$$;

-- ---------- táblák ----------
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique check (username ~ '^[a-z0-9_.]{3,20}$'),
  display_name text check (char_length(display_name) <= 40),
  bio text check (char_length(bio) <= 200),
  favorite_coffees text[] not null default '{}' check (cardinality(favorite_coffees) <= 3),
  lang text not null default 'hu' check (lang in ('hu','en')),
  is_admin boolean not null default false,
  terms_accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists cafes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text not null,
  city text not null default 'Budapest',
  lat double precision not null,
  lng double precision not null,
  description text,
  cover_url text,
  hours text,
  is_partner boolean not null default false,
  partner_until date,
  owner_id uuid references auth.users(id) on delete set null,
  -- egyedi hatótáv méterben (pl. az App Store-ellenőröknek készített demo kávézónál); üresen az alapérték
  range_m integer check (range_m > 0),
  created_at timestamptz not null default now()
);

-- A QR-kód titka. Senki nem olvashatja, csak a szerver függvényei.
create table if not exists cafe_secrets (
  cafe_id uuid primary key references cafes(id) on delete cascade,
  qr_hash text not null,
  rotated_at timestamptz not null default now()
);

create table if not exists checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  cafe_id uuid not null references cafes(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  ended_at timestamptz,
  distance_m integer not null
);
create index if not exists checkins_user_idx on checkins(user_id, cafe_id, expires_at desc);

create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  cafe_id uuid not null references cafes(id) on delete cascade,
  checkin_id uuid references checkins(id) on delete set null,
  overall smallint not null check (overall between 1 and 5),
  taste smallint check (taste between 1 and 5),
  value smallint check (value between 1 and 5),
  mood smallint check (mood between 1 and 5),
  coffee_kind text,
  body text check (char_length(body) <= 1500),
  photo_path text,
  review_day date not null default ((now() at time zone 'Europe/Budapest')::date),
  points integer not null default 0,
  multiplier numeric(3,1) not null default 1,
  status text not null default 'visible' check (status in ('visible','hidden','removed')),
  created_at timestamptz not null default now(),
  confirmed_at timestamptz not null default now() + interval '24 hours',
  unique (user_id, cafe_id, review_day)          -- napi 1 értékelés / kávézó
);
create index if not exists reviews_cafe_idx on reviews(cafe_id, created_at desc);

create table if not exists deals (
  id uuid primary key default gen_random_uuid(),
  cafe_id uuid not null references cafes(id) on delete cascade,
  title text not null,
  description text,
  cost_points integer not null check (cost_points > 0),
  active boolean not null default true,
  valid_until date,
  created_at timestamptz not null default now()
);

create table if not exists redemptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  deal_id uuid not null references deals(id) on delete cascade,
  cafe_id uuid not null references cafes(id) on delete cascade,
  points integer not null,
  code text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create table if not exists articles (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  title_en text,
  lead text,
  lead_en text,
  body text not null,
  body_en text,
  cover_url text,
  cafe_id uuid references cafes(id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  review_id uuid not null references reviews(id) on delete cascade,
  reason text not null check (reason in ('fake','offensive','spam','not_here','other')),
  note text check (char_length(note) <= 300),
  created_at timestamptz not null default now(),
  resolved boolean not null default false,
  unique (reporter_id, review_id)
);

-- Letiltott felhasználók (App Store követelmény közösségi tartalomnál)
create table if not exists blocks (
  user_id uuid not null references auth.users(id) on delete cascade,
  blocked_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, blocked_id)
);

create table if not exists partner_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  cafe_name text not null,
  address text not null,
  contact text not null,
  message text,
  status text not null default 'new' check (status in ('new','paid','accepted','rejected')),
  created_at timestamptz not null default now()
);

-- ---------- segédfüggvények ----------
create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from profiles where id = auth.uid()), false)
$$;

create or replace function distance_m(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision)
returns double precision language sql immutable as $$
  select 2 * 6371000 * asin(sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2) +
    cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)
  ))
$$;

create or replace function partner_active(c cafes) returns boolean
language sql stable as $$
  select c.is_partner and (c.partner_until is null or c.partner_until >= current_date)
$$;

create or replace function has_visited(p_cafe uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from checkins where user_id = auth.uid() and cafe_id = p_cafe)
$$;

-- Új felhasználónál profil létrehozása
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, display_name) values (new.id, split_part(new.email, '@', 1))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- ---------- nyilvános nézetek ----------
create or replace view cafe_stats with (security_invoker = true) as
  select c.id as cafe_id,
         count(r.id)::int as review_count,
         round(avg(r.overall)::numeric, 1) as avg_overall,
         round(avg(r.taste)::numeric, 1) as avg_taste,
         round(avg(r.value)::numeric, 1) as avg_value,
         round(avg(r.mood)::numeric, 1) as avg_mood,
         count(r.photo_path)::int as photo_count
  from cafes c left join reviews r on r.cafe_id = c.id and r.status = 'visible'
  group by c.id;

create or replace view public_reviews with (security_invoker = true) as
  select r.id, r.user_id, r.cafe_id, r.overall, r.taste, r.value, r.mood, r.coffee_kind,
         r.body, r.photo_path, r.created_at, r.multiplier,
         p.username, p.display_name
  from reviews r join profiles p on p.id = r.user_id
  where r.status = 'visible'
    and not exists (select 1 from blocks b where b.user_id = auth.uid() and b.blocked_id = r.user_id);

-- ---------- sorszintű jogosultságok (RLS) ----------
alter table profiles enable row level security;
alter table cafes enable row level security;
alter table cafe_secrets enable row level security;
alter table checkins enable row level security;
alter table reviews enable row level security;
alter table deals enable row level security;
alter table redemptions enable row level security;
alter table articles enable row level security;
alter table reports enable row level security;
alter table blocks enable row level security;
alter table partner_applications enable row level security;

drop policy if exists "profiles read" on profiles;
create policy "profiles read" on profiles for select using (true);
drop policy if exists "profiles update own" on profiles;
create policy "profiles update own" on profiles for update using (id = auth.uid()) with check (id = auth.uid());
-- az is_admin mezőt a felhasználó nem írhatja át
revoke update on profiles from authenticated, anon;
grant update (username, display_name, bio, favorite_coffees, lang, terms_accepted_at) on profiles to authenticated;

drop policy if exists "cafes read" on cafes;
create policy "cafes read" on cafes for select using (true);
drop policy if exists "cafes admin" on cafes;
create policy "cafes admin" on cafes for all using (is_admin()) with check (is_admin());
-- cafe_secrets: szándékosan NINCS policy → senki nem olvashatja közvetlenül

drop policy if exists "checkins own" on checkins;
create policy "checkins own" on checkins for select using (user_id = auth.uid());

drop policy if exists "reviews read" on reviews;
create policy "reviews read" on reviews for select
  using (status = 'visible' or user_id = auth.uid() or is_admin());
drop policy if exists "reviews delete own" on reviews;
create policy "reviews delete own" on reviews for delete using (user_id = auth.uid());
drop policy if exists "reviews moderate" on reviews;
create policy "reviews moderate" on reviews for update using (is_admin()) with check (is_admin());

-- Akciók: csak az látja, aki már járt ott (vagy admin / tulajdonos)
drop policy if exists "deals visible after visit" on deals;
create policy "deals visible after visit" on deals for select using (
  is_admin()
  or exists (select 1 from cafes c where c.id = cafe_id and c.owner_id = auth.uid())
  or (active and has_visited(cafe_id)
      and exists (select 1 from cafes c where c.id = cafe_id and partner_active(c)))
);
drop policy if exists "deals admin" on deals;
create policy "deals admin" on deals for all using (is_admin()) with check (is_admin());

drop policy if exists "redemptions own" on redemptions;
create policy "redemptions own" on redemptions for select using (user_id = auth.uid());

drop policy if exists "articles read" on articles;
create policy "articles read" on articles for select using (published_at is not null and published_at <= now() or is_admin());
drop policy if exists "articles admin" on articles;
create policy "articles admin" on articles for all using (is_admin()) with check (is_admin());

drop policy if exists "reports own or admin" on reports;
create policy "reports own or admin" on reports for select using (reporter_id = auth.uid() or is_admin());
drop policy if exists "reports admin update" on reports;
create policy "reports admin update" on reports for update using (is_admin());

drop policy if exists "blocks own" on blocks;
create policy "blocks own" on blocks for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "apps own" on partner_applications;
create policy "apps own" on partner_applications for select using (user_id = auth.uid() or is_admin());
drop policy if exists "apps insert" on partner_applications;
create policy "apps insert" on partner_applications for insert with check (user_id = auth.uid());
drop policy if exists "apps admin" on partner_applications;
create policy "apps admin" on partner_applications for update using (is_admin());

-- A közvetlen írást a pontozott táblákba letiltjuk: csak a lenti függvényeken át lehet.
revoke insert, update on checkins, reviews, redemptions, reports from authenticated, anon;
grant update (status) on reviews to authenticated;   -- csak adminnak engedi a policy

-- ---------- szerveroldali műveletek (RPC) ----------

-- QR beolvasás + helyszín ellenőrzés
create or replace function check_in(p_token text, p_lat double precision, p_lng double precision)
returns table (checkin_id uuid, cafe_id uuid, cafe_name text, expires_at timestamptz, distance integer)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare
  v_cafe cafes;
  v_dist double precision;
  v_id uuid;
  v_exp timestamptz;
  v_recent int;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;

  -- túl sok próbálkozás ellen
  select count(*) into v_recent from checkins
    where user_id = auth.uid() and created_at > now() - interval '10 minutes';
  if v_recent >= 6 then raise exception 'too_many_attempts'; end if;

  select c.* into v_cafe from cafes c join cafe_secrets s on s.cafe_id = c.id
    where s.qr_hash = encode(digest(trim(p_token), 'sha256'), 'hex');
  if v_cafe.id is null then raise exception 'invalid_qr'; end if;
  if not partner_active(v_cafe) then raise exception 'not_partner'; end if;

  v_dist := distance_m(p_lat, p_lng, v_cafe.lat, v_cafe.lng);
  if v_dist > coalesce(v_cafe.range_m, kz_setting('range_m')) then raise exception 'too_far:%', round(v_dist); end if;

  -- korábbi aktív aktiválások lezárása
  update checkins set ended_at = now()
    where user_id = auth.uid() and ended_at is null and checkins.expires_at > now();

  v_exp := now() + make_interval(mins => kz_setting('active_min')::int);
  insert into checkins (user_id, cafe_id, expires_at, distance_m)
    values (auth.uid(), v_cafe.id, v_exp, round(v_dist)) returning id into v_id;

  return query select v_id, v_cafe.id, v_cafe.name, v_exp, round(v_dist)::int;
end $$;

-- Ha a telefon azt látja, hogy elhagytad a kávézót, lezárja az aktiválást.
create or replace function leave_cafe() returns void
language sql security definer set search_path = public as $$
  update checkins set ended_at = now()
  where user_id = auth.uid() and ended_at is null and expires_at > now();
$$;

create or replace function active_checkin()
returns table (checkin_id uuid, cafe_id uuid, cafe_name text, expires_at timestamptz)
language sql stable security definer set search_path = public as $$
  select k.id, k.cafe_id, c.name, k.expires_at
  from checkins k join cafes c on c.id = k.cafe_id
  where k.user_id = auth.uid() and k.ended_at is null and k.expires_at > now()
  order by k.created_at desc limit 1
$$;

-- Értékelés beküldése – minden szabály itt dől el
create or replace function submit_review(
  p_cafe uuid, p_overall int, p_taste int, p_value int, p_mood int,
  p_kind text, p_body text, p_photo_path text, p_one_coffee boolean,
  p_lat double precision, p_lng double precision)
returns table (review_id uuid, points integer, multiplier numeric, confirmed_at timestamptz)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare
  v_cafe cafes;
  v_chk checkins;
  v_dist double precision;
  v_has_photo boolean;
  v_full boolean;
  v_mult numeric;
  v_pts int;
  v_id uuid;
  v_conf timestamptz;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  select * into v_cafe from cafes where id = p_cafe;
  if v_cafe.id is null then raise exception 'no_cafe'; end if;
  if v_cafe.owner_id = auth.uid() then raise exception 'own_cafe'; end if;

  v_dist := distance_m(p_lat, p_lng, v_cafe.lat, v_cafe.lng);

  if partner_active(v_cafe) then
    -- partnernél kötelező az élő QR-aktiválás
    select * into v_chk from checkins
      where user_id = auth.uid() and cafe_id = p_cafe and ended_at is null and expires_at > now()
      order by created_at desc limit 1;
    if v_chk.id is null then raise exception 'not_checked_in'; end if;
    if v_dist > greatest(coalesce(v_cafe.range_m, 0), kz_setting('leave_m')) then
      raise exception 'left_cafe';   -- az app erre lezárja az aktiválást (leave_cafe)
    end if;
  else
    -- nem partner: nincs QR és pont, de a helyszínen kell lenni
    if v_dist > coalesce(v_cafe.range_m, kz_setting('range_m')) then raise exception 'too_far:%', round(v_dist); end if;
  end if;

  if exists (select 1 from reviews where user_id = auth.uid() and cafe_id = p_cafe
             and review_day = (now() at time zone 'Europe/Budapest')::date) then
    raise exception 'already_today';
  end if;

  v_has_photo := p_photo_path is not null and p_photo_path like auth.uid()::text || '/%';
  if p_photo_path is not null and not v_has_photo then raise exception 'bad_photo_path'; end if;
  if v_has_photo and not coalesce(p_one_coffee, false) then raise exception 'one_coffee_required'; end if;

  v_full := v_has_photo and char_length(trim(coalesce(p_body, ''))) >= 30
            and coalesce(p_kind, '') <> '' and p_taste is not null and p_value is not null and p_mood is not null;
  v_mult := case when v_full then 2 when v_has_photo then 1.5 else 1 end;
  v_pts := round(kz_setting('base_points') * v_mult);
  v_conf := now() + make_interval(hours => kz_setting('pending_hours')::int);

  insert into reviews (user_id, cafe_id, checkin_id, overall, taste, value, mood, coffee_kind,
                       body, photo_path, points, multiplier, confirmed_at)
  values (auth.uid(), p_cafe, v_chk.id, p_overall, p_taste, p_value, p_mood, nullif(p_kind, ''),
          nullif(trim(p_body), ''), case when v_has_photo then p_photo_path end,
          case when partner_active(v_cafe) then v_pts else 0 end, v_mult, v_conf)
  returning id into v_id;

  return query select v_id, case when partner_active(v_cafe) then v_pts else 0 end, v_mult, v_conf;
end $$;

-- Pontegyenleg kávézónként: igazolt, függő, elköltött
create or replace function my_points()
returns table (cafe_id uuid, cafe_name text, confirmed integer, pending integer, spent integer, available integer)
language sql stable security definer set search_path = public as $$
  with earned as (
    select r.cafe_id,
           coalesce(sum(r.points) filter (where r.confirmed_at <= now()), 0)::int as confirmed,
           coalesce(sum(r.points) filter (where r.confirmed_at > now()), 0)::int as pending
    from reviews r where r.user_id = auth.uid() and r.status = 'visible' group by r.cafe_id
  ), spent as (
    select x.cafe_id, coalesce(sum(x.points), 0)::int as spent
    from redemptions x where x.user_id = auth.uid() group by x.cafe_id
  )
  select c.id, c.name, coalesce(e.confirmed, 0), coalesce(e.pending, 0), coalesce(s.spent, 0),
         greatest(coalesce(e.confirmed, 0) - coalesce(s.spent, 0), 0)
  from cafes c
  left join earned e on e.cafe_id = c.id
  left join spent s on s.cafe_id = c.id
  where e.cafe_id is not null or s.cafe_id is not null
  order by 6 desc
$$;

-- Kedvezmény beváltása → élő kupon
create or replace function redeem_deal(p_deal uuid)
returns table (redemption_id uuid, code text, expires_at timestamptz)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare
  v_deal deals;
  v_cafe cafes;
  v_avail int;
  v_code text;
  v_id uuid;
  v_exp timestamptz;
  abc constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  i int;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  select * into v_deal from deals where id = p_deal and active
    and (valid_until is null or valid_until >= current_date);
  if v_deal.id is null then raise exception 'no_deal'; end if;
  select * into v_cafe from cafes where id = v_deal.cafe_id;
  if not partner_active(v_cafe) then raise exception 'not_partner'; end if;
  if not has_visited(v_cafe.id) then raise exception 'not_visited'; end if;

  -- egyszerre egy egyenleg-ellenőrzés / felhasználó
  perform pg_advisory_xact_lock(hashtext(auth.uid()::text));
  select available into v_avail from my_points() mp where mp.cafe_id = v_cafe.id;
  if coalesce(v_avail, 0) < v_deal.cost_points then raise exception 'not_enough_points'; end if;

  v_code := '';
  for i in 1..6 loop
    v_code := v_code || substr(abc, 1 + (get_byte(gen_random_bytes(1), 0) % length(abc)), 1);
  end loop;
  v_exp := now() + make_interval(mins => kz_setting('coupon_min')::int);
  insert into redemptions (user_id, deal_id, cafe_id, points, code, expires_at)
    values (auth.uid(), v_deal.id, v_cafe.id, v_deal.cost_points, v_code, v_exp)
    returning id into v_id;
  return query select v_id, v_code, v_exp;
end $$;

-- Jelentés; elég jelentés után a vélemény automatikusan rejtve lesz moderálásig
create or replace function report_review(p_review uuid, p_reason text, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare v_count int; v_owner uuid;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  select user_id into v_owner from reviews where id = p_review;
  if v_owner is null then raise exception 'no_review'; end if;
  if v_owner = auth.uid() then raise exception 'own_review'; end if;
  insert into reports (reporter_id, review_id, reason, note) values (auth.uid(), p_review, p_reason, p_note)
    on conflict (reporter_id, review_id) do nothing;
  select count(*) into v_count from reports where review_id = p_review and not resolved;
  if v_count >= kz_setting('auto_hide') then
    update reviews set status = 'hidden' where id = p_review and status = 'visible';
  end if;
end $$;

-- Statisztika a medálokhoz
create or replace function user_stats(p_user uuid default null)
returns table (reviews int, photos int, cafes int, max_at int, on_site int, long_reviews int, redemptions int)
language sql stable security definer set search_path = public as $$
  with r as (select * from reviews where user_id = coalesce(p_user, auth.uid()) and status = 'visible')
  select (select count(*) from r)::int,
         (select count(*) from r where photo_path is not null)::int,
         (select count(distinct cafe_id) from r)::int,
         coalesce((select max(n) from (select count(*) n from r group by cafe_id) t), 0)::int,
         (select count(*) from r where checkin_id is not null)::int,
         (select count(*) from r where char_length(coalesce(body, '')) >= 120)::int,
         (select count(*) from redemptions where user_id = coalesce(p_user, auth.uid()))::int
$$;

-- Fiók törlése (App Store kötelező)
create or replace function delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  -- a fotókat az app előtte a Storage API-val törli
  delete from auth.users where id = auth.uid();
end $$;

-- ADMIN: új QR-kód egy kávézóhoz. Visszaadja a QR-be írandó szöveget.
create or replace function admin_new_qr(p_cafe uuid) returns text
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare v_token text;
begin
  if auth.uid() is not null and not is_admin() then raise exception 'admin_only'; end if;
  v_token := encode(gen_random_bytes(18), 'base64');
  v_token := translate(v_token, '+/=', '-_');
  insert into cafe_secrets (cafe_id, qr_hash, rotated_at)
    values (p_cafe, encode(digest(v_token, 'sha256'), 'hex'), now())
    on conflict (cafe_id) do update set qr_hash = excluded.qr_hash, rotated_at = now();
  return 'kavezone:checkin:' || v_token;
end $$;

-- Függvények jogai: csak bejelentkezett felhasználó hívhatja; a QR-generálás csak az SQL Editorból
revoke all on function admin_new_qr(uuid) from public, anon, authenticated;
revoke all on function check_in(text, double precision, double precision) from public, anon;
revoke all on function submit_review(uuid, int, int, int, int, text, text, text, boolean, double precision, double precision) from public, anon;
revoke all on function redeem_deal(uuid) from public, anon;
revoke all on function report_review(uuid, text, text) from public, anon;
revoke all on function delete_my_account() from public, anon;
revoke all on function leave_cafe() from public, anon;
grant execute on function check_in(text, double precision, double precision) to authenticated;
grant execute on function submit_review(uuid, int, int, int, int, text, text, text, boolean, double precision, double precision) to authenticated;
grant execute on function redeem_deal(uuid) to authenticated;
grant execute on function report_review(uuid, text, text) to authenticated;
grant execute on function delete_my_account() to authenticated;
grant execute on function leave_cafe() to authenticated;

-- ---------- fotótároló ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('review-photos', 'review-photos', true, 3145728, array['image/jpeg'])
on conflict (id) do nothing;

drop policy if exists "photos read" on storage.objects;
create policy "photos read" on storage.objects for select using (bucket_id = 'review-photos');
drop policy if exists "photos upload own folder" on storage.objects;
create policy "photos upload own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'review-photos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "photos delete own" on storage.objects;
create policy "photos delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'review-photos' and (storage.foldername(name))[1] = auth.uid()::text);
