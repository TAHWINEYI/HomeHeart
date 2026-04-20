drop policy if exists "profiles_select_verified_visible" on public.profiles;

create policy "profiles_select_verified_visible" on public.profiles
  for select using (
    auth.uid() <> user_id
    and account_status = 'active'
  );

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
