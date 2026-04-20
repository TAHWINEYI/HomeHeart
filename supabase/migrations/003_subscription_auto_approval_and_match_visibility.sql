drop policy if exists "profiles_select_verified_visible" on public.profiles;
drop function if exists public.get_match_suggestions(uuid, int, int, text, text, int, int);
drop function if exists public.get_match_suggestions(uuid, int, text, text, int, int);

create policy "profiles_select_verified_visible" on public.profiles
  for select using (
    auth.uid() <> user_id
    and account_status = 'active'
  );

create or replace function public.get_match_suggestions(
  p_user_id uuid,
  p_limit int default 20,
  p_offset int default 0,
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

  if viewer is null then
    return query
    select
      p.id,
      p.user_id,
      p.first_name,
      p.last_name,
      extract(year from age(p.date_of_birth))::int as age,
      p.gender,
      p.country_of_origin,
      p.current_country,
      p.city,
      p.profession,
      p.bio,
      p.avatar_url,
      p.is_visible as membership_approved,
      0::int as mutual_count,
      0::int as compatibility_score,
      array['complete_profile_for_personalized_matches']::text[] as score_reasons
    from public.profiles p
    where p.user_id <> p_user_id
      and p.account_status = 'active'
    order by p.created_at desc
    offset greatest(p_offset, 0)
    limit p_limit;
    return;
  end if;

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
      and extract(year from age(p.date_of_birth))::int between coalesce(p_min_age, 18) and coalesce(p_max_age, 99)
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
      c.id,
      c.user_id,
      c.first_name,
      c.last_name,
      c.computed_age as age,
      c.gender,
      c.country_of_origin,
      c.current_country,
      c.city,
      c.profession,
      c.bio,
      c.avatar_url,
      c.is_visible as membership_approved,
      c.mutual_count,
      least(
        100,
        s.score
        + case
            when c.computed_age between viewer.preferred_min_age and viewer.preferred_max_age then 14
            when c.computed_age between viewer.preferred_min_age - 3 and viewer.preferred_max_age + 3 then 6
            else 0
          end
        + least(c.mutual_count * 8, 24)
      ) as compatibility_score,
      case
        when c.mutual_count > 0 and c.computed_age between viewer.preferred_min_age and viewer.preferred_max_age then
          array_append(array_append(s.reasons, 'preferred_age_range'), 'mutual_connections')
        when c.mutual_count > 0 then
          array_append(s.reasons, 'mutual_connections')
        when c.computed_age between viewer.preferred_min_age and viewer.preferred_max_age then
          array_append(s.reasons, 'preferred_age_range')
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
  order by compatibility_score desc, mutual_count desc, age asc, first_name asc
  offset greatest(p_offset, 0)
  limit p_limit;
end;
$$;
