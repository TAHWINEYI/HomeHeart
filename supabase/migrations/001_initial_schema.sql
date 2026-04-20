create extension if not exists "uuid-ossp";
create extension if not exists "pg_trgm";

create table public.profiles (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null unique,
  first_name text not null,
  last_name text not null,
  date_of_birth date not null,
  gender text not null check (gender in ('male', 'female')),
  role text not null default 'user' check (role in ('user', 'admin')),
  account_status text not null default 'active' check (account_status in ('active', 'suspended', 'banned')),
  country_of_origin text not null,
  current_country text not null,
  city text not null,
  profession text not null,
  bio text,
  languages text[] default '{}',
  interests text[] default '{}',
  avatar_url text,
  verification_status text not null default 'pending' check (verification_status in ('pending', 'verified', 'rejected')),
  preferred_min_age int not null default 23,
  preferred_max_age int not null default 45,
  preferred_origin text,
  preferred_location text,
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.verifications (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null unique,
  document_type text not null check (document_type in ('passport', 'national_id')),
  document_url text not null,
  issuing_country text not null,
  provider_ref text,
  provider_name text default 'manual_or_smile',
  status text not null default 'pending' check (status in ('pending', 'verified', 'rejected')),
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create table public.subscriptions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null unique,
  stripe_customer_id text,
  stripe_subscription_id text,
  plan text check (plan in ('weekday_monthly', 'weekend_monthly')),
  status text not null default 'inactive' check (status in ('inactive', 'trialing', 'active', 'past_due', 'cancelled')),
  access_window text not null default 'weekdays' check (access_window in ('weekdays', 'weekends')),
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.interest_requests (
  id uuid primary key default uuid_generate_v4(),
  requester_id uuid references auth.users(id) on delete cascade not null,
  recipient_id uuid references auth.users(id) on delete cascade not null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(requester_id, recipient_id)
);

create table public.matches (
  id uuid primary key default uuid_generate_v4(),
  user_a_id uuid references auth.users(id) on delete cascade not null,
  user_b_id uuid references auth.users(id) on delete cascade not null,
  compatibility_score int not null default 0,
  score_reasons text[] default '{}',
  status text not null default 'matched' check (status in ('matched', 'unmatched')),
  matched_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique(user_a_id, user_b_id)
);

create table public.messages (
  id uuid primary key default uuid_generate_v4(),
  match_id uuid references public.matches(id) on delete cascade not null,
  sender_id uuid references auth.users(id) on delete cascade not null,
  content text not null,
  is_read boolean not null default false,
  sent_at timestamptz not null default now()
);

create table public.follows (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  following_user_id uuid references auth.users(id) on delete cascade not null,
  created_at timestamptz not null default now(),
  unique(user_id, following_user_id)
);

create table public.blocked_users (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  blocked_user_id uuid references auth.users(id) on delete cascade not null,
  created_at timestamptz not null default now(),
  unique(user_id, blocked_user_id)
);

create table public.reports (
  id uuid primary key default uuid_generate_v4(),
  reporter_id uuid references auth.users(id) on delete cascade not null,
  reported_user_id uuid references auth.users(id) on delete cascade not null,
  reason text not null,
  status text not null default 'open' check (status in ('open', 'reviewing', 'resolved', 'dismissed')),
  created_at timestamptz not null default now()
);

create index profiles_user_id_idx on public.profiles(user_id);
create index profiles_discovery_idx on public.profiles(current_country, country_of_origin, city);
create index profiles_verification_idx on public.profiles(verification_status, is_visible);
create index request_requester_idx on public.interest_requests(requester_id);
create index request_recipient_idx on public.interest_requests(recipient_id);
create index matches_user_a_idx on public.matches(user_a_id);
create index matches_user_b_idx on public.matches(user_b_id);
create index messages_match_id_idx on public.messages(match_id, sent_at desc);

alter table public.profiles enable row level security;
alter table public.verifications enable row level security;
alter table public.subscriptions enable row level security;
alter table public.interest_requests enable row level security;
alter table public.matches enable row level security;
alter table public.messages enable row level security;
alter table public.follows enable row level security;
alter table public.blocked_users enable row level security;
alter table public.reports enable row level security;

create policy "profiles_select_own" on public.profiles for select using (auth.uid() = user_id);
create policy "profiles_select_verified_visible" on public.profiles
  for select using (
    auth.uid() <> user_id
    and account_status = 'active'
  );
create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = user_id);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = user_id);

create policy "verifications_read_own" on public.verifications for select using (auth.uid() = user_id);
create policy "verifications_insert_own" on public.verifications for insert with check (auth.uid() = user_id);

create policy "subscriptions_read_own" on public.subscriptions for select using (auth.uid() = user_id);

create policy "requests_read_related" on public.interest_requests
  for select using (auth.uid() = requester_id or auth.uid() = recipient_id);
create policy "requests_insert_own" on public.interest_requests
  for insert with check (auth.uid() = requester_id);
create policy "requests_update_recipient" on public.interest_requests
  for update using (auth.uid() = recipient_id or auth.uid() = requester_id);

create policy "matches_read_own" on public.matches
  for select using (auth.uid() = user_a_id or auth.uid() = user_b_id);

create policy "messages_read_own_match" on public.messages
  for select using (
    exists (
      select 1 from public.matches m
      where m.id = match_id
        and (m.user_a_id = auth.uid() or m.user_b_id = auth.uid())
    )
  );
create policy "messages_insert_own_match" on public.messages
  for insert with check (
    auth.uid() = sender_id
    and exists (
      select 1 from public.matches m
      where m.id = match_id
        and m.status = 'matched'
        and (m.user_a_id = auth.uid() or m.user_b_id = auth.uid())
    )
  );

create policy "follows_read_related" on public.follows
  for select using (auth.uid() = user_id or auth.uid() = following_user_id);
create policy "follows_insert_own" on public.follows
  for insert with check (auth.uid() = user_id);
create policy "follows_delete_own" on public.follows
  for delete using (auth.uid() = user_id);

create policy "blocks_read_own" on public.blocked_users
  for select using (auth.uid() = user_id);
create policy "blocks_insert_own" on public.blocked_users
  for insert with check (auth.uid() = user_id);

create policy "reports_read_related" on public.reports
  for select using (auth.uid() = reporter_id);
create policy "reports_insert_own" on public.reports
  for insert with check (auth.uid() = reporter_id);

create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at before update on public.profiles for each row execute function public.handle_updated_at();
create trigger subscriptions_updated_at before update on public.subscriptions for each row execute function public.handle_updated_at();
create trigger requests_updated_at before update on public.interest_requests for each row execute function public.handle_updated_at();

create or replace function public.user_has_app_access(p_user_id uuid, p_now timestamptz default now())
returns boolean
language plpgsql
security definer
as $$
declare
  profile_created_at timestamptz;
  active_plan record;
  weekday_number int;
begin
  select created_at into profile_created_at from public.profiles where user_id = p_user_id;

  if profile_created_at is not null and p_now < profile_created_at + interval '7 days' then
    return true;
  end if;

  select plan, status, access_window, current_period_end
  into active_plan
  from public.subscriptions
  where user_id = p_user_id and status in ('trialing', 'active')
  limit 1;

  if active_plan is null then return false; end if;
  if active_plan.current_period_end is not null and active_plan.current_period_end < p_now then return false; end if;
  if active_plan.access_window = 'weekdays' then return true; end if;

  weekday_number := extract(dow from p_now);
  return weekday_number in (0, 6);
end;
$$;

create or replace function public.calculate_match_score(
  viewer_gender text,
  candidate_gender text,
  viewer_age int,
  candidate_age int,
  viewer_city text,
  candidate_city text,
  viewer_country text,
  candidate_country text,
  viewer_origin text,
  candidate_origin text,
  viewer_profession text,
  candidate_profession text,
  viewer_pref_origin text,
  viewer_pref_location text
)
returns table(score int, reasons text[])
language plpgsql
as $$
declare
  total int := 0;
  detail text[] := '{}';
  age_gap int := abs(viewer_age - candidate_age);
begin
  if viewer_gender = candidate_gender then
    return query select 0, array['same_gender_filtered']::text[];
    return;
  end if;

  total := total + 30;
  detail := array_append(detail, 'opposite_gender_preference');

  if lower(coalesce(viewer_city, '')) = lower(coalesce(candidate_city, '')) then
    total := total + 40;
    detail := array_append(detail, 'same_city');
  end if;
  if lower(coalesce(viewer_country, '')) = lower(coalesce(candidate_country, '')) then
    total := total + 25;
    detail := array_append(detail, 'same_residence_country');
  end if;
  if lower(coalesce(viewer_origin, '')) = lower(coalesce(candidate_origin, '')) then
    total := total + 30;
    detail := array_append(detail, 'same_country_of_origin');
  end if;
  if age_gap <= 2 then
    total := total + 14;
    detail := array_append(detail, 'close_age_range');
  elsif age_gap <= 5 then
    total := total + 8;
    detail := array_append(detail, 'compatible_age_range');
  end if;
  if lower(coalesce(viewer_profession, '')) = lower(coalesce(candidate_profession, '')) then
    total := total + 6;
    detail := array_append(detail, 'shared_profession');
  end if;
  if viewer_pref_origin is not null and lower(viewer_pref_origin) = lower(candidate_origin) then
    total := total + 10;
    detail := array_append(detail, 'preferred_origin_match');
  end if;
  if viewer_pref_location is not null and (
    lower(viewer_pref_location) = lower(candidate_city)
    or lower(viewer_pref_location) = lower(candidate_country)
  ) then
    total := total + 10;
    detail := array_append(detail, 'preferred_location_match');
  end if;

  return query select total, detail;
end;
$$;

create or replace function public.get_match_suggestions(
  p_user_id uuid,
  p_limit int default 20,
  p_origin_filter text default null,
  p_location_filter text default null,
  p_min_age int default null,
  p_max_age int default null
)
returns table (
  id uuid,
  user_id uuid,
  first_name text,
  last_name text,
  age int,
  gender text,
  country_of_origin text,
  current_country text,
  city text,
  profession text,
  bio text,
  avatar_url text,
  membership_approved boolean,
  mutual_count int,
  compatibility_score int,
  score_reasons text[]
)
language plpgsql
security definer
as $$
declare
  viewer record;
begin
  select * into viewer from public.profiles where user_id = p_user_id;

  return query
  with candidates as (
    select
      p.*,
      extract(year from age(p.date_of_birth))::int as computed_age,
      (
        select count(*)
        from public.follows viewer_follows
        join public.follows candidate_follows
          on candidate_follows.following_user_id = viewer_follows.following_user_id
        where viewer_follows.user_id = p_user_id
          and candidate_follows.user_id = p.user_id
      )::int as mutual_count
    from public.profiles p
    where p.user_id <> p_user_id
      and p.account_status = 'active'
      and p.gender <> viewer.gender
      and extract(year from age(p.date_of_birth))::int between coalesce(p_min_age, viewer.preferred_min_age) and coalesce(p_max_age, viewer.preferred_max_age)
      and (p_origin_filter is null or lower(p.country_of_origin) like '%' || lower(p_origin_filter) || '%')
      and (
        p_location_filter is null
        or lower(p.city) like '%' || lower(p_location_filter) || '%'
        or lower(p.current_country) like '%' || lower(p_location_filter) || '%'
      )
      and not exists (
        select 1 from public.blocked_users b
        where (b.user_id = p_user_id and b.blocked_user_id = p.user_id)
           or (b.user_id = p.user_id and b.blocked_user_id = p_user_id)
      )
  ),
  scored as (
    select
      c.id, c.user_id, c.first_name, c.last_name, c.computed_age as age, c.gender,
      c.country_of_origin, c.current_country, c.city, c.profession, c.bio, c.avatar_url,
      c.is_visible as membership_approved,
      c.mutual_count,
      least(100, s.score + least(c.mutual_count * 8, 24)) as compatibility_score,
      case
        when c.mutual_count > 0 then array_append(s.reasons, 'mutual_connections')
        else s.reasons
      end as score_reasons
    from candidates c
    cross join lateral public.calculate_match_score(
      viewer.gender,
      c.gender,
      extract(year from age(viewer.date_of_birth))::int,
      c.computed_age,
      viewer.city,
      c.city,
      viewer.current_country,
      c.current_country,
      viewer.country_of_origin,
      c.country_of_origin,
      viewer.profession,
      c.profession,
      viewer.preferred_origin,
      viewer.preferred_location
    ) s
  )
  select * from scored
  order by compatibility_score desc, age asc, first_name asc
  limit p_limit;
end;
$$;

create or replace function public.handle_interest_accepted()
returns trigger
language plpgsql
security definer
as $$
begin
  if new.status = 'accepted' and old.status <> 'accepted' then
    insert into public.matches (user_a_id, user_b_id, compatibility_score, score_reasons)
    values (
      least(new.requester_id, new.recipient_id),
      greatest(new.requester_id, new.recipient_id),
      35,
      array['accepted_interest']::text[]
    )
    on conflict do nothing;
  end if;
  return new;
end;
$$;

create trigger interest_request_accept_trigger
after update on public.interest_requests
for each row execute function public.handle_interest_accepted();

alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.matches;
