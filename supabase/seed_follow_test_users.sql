create extension if not exists pgcrypto;

with seed_users as (
  select *
  from (
    values
      ('00000000-0000-0000-0000-000000000101'::uuid, 'adaobi.okafor@homeheart.test', 'Adaobi', 'Okafor', '1994-02-14', 'female', 'Nigeria', 'United Kingdom', 'London', 'Nurse', 'Warm, grounded, and family-oriented.', 'pending', 28, 40),
      ('00000000-0000-0000-0000-000000000102'::uuid, 'kwesi.mensah@homeheart.test', 'Kwesi', 'Mensah', '1991-05-03', 'male', 'Ghana', 'United Kingdom', 'London', 'Architect', 'Loves thoughtful conversation and faith.', 'verified', 25, 38),
      ('00000000-0000-0000-0000-000000000103'::uuid, 'zanele.dlamini@homeheart.test', 'Zanele', 'Dlamini', '1993-08-21', 'female', 'South Africa', 'Canada', 'Toronto', 'Lawyer', 'Intentional about love and purpose.', 'verified', 27, 40),
      ('00000000-0000-0000-0000-000000000104'::uuid, 'tinashe.moyo@homeheart.test', 'Tinashe', 'Moyo', '1990-11-09', 'male', 'Zimbabwe', 'Canada', 'Toronto', 'Software Engineer', 'Curious, kind, and ambitious.', 'pending', 24, 36),
      ('00000000-0000-0000-0000-000000000105'::uuid, 'amina.bello@homeheart.test', 'Amina', 'Bello', '1995-01-18', 'female', 'Nigeria', 'United States', 'Houston', 'Accountant', 'Values honesty, humour, and consistency.', 'verified', 28, 42),
      ('00000000-0000-0000-0000-000000000106'::uuid, 'kofi.asare@homeheart.test', 'Kofi', 'Asare', '1989-06-11', 'male', 'Ghana', 'United States', 'Houston', 'Project Manager', 'Faith-led and relationship-minded.', 'verified', 25, 39),
      ('00000000-0000-0000-0000-000000000107'::uuid, 'chiamaka.nwosu@homeheart.test', 'Chiamaka', 'Nwosu', '1996-03-27', 'female', 'Nigeria', 'Germany', 'Berlin', 'Data Analyst', 'Big on culture, travel, and kindness.', 'pending', 27, 38),
      ('00000000-0000-0000-0000-000000000108'::uuid, 'samuel.boateng@homeheart.test', 'Samuel', 'Boateng', '1992-07-30', 'male', 'Ghana', 'Germany', 'Berlin', 'Doctor', 'Soft-spoken and ready for commitment.', 'verified', 25, 37),
      ('00000000-0000-0000-0000-000000000109'::uuid, 'thando.ncube@homeheart.test', 'Thando', 'Ncube', '1994-10-12', 'female', 'Zimbabwe', 'Australia', 'Melbourne', 'Teacher', 'Family-first, thoughtful, and calm.', 'verified', 28, 41),
      ('00000000-0000-0000-0000-000000000110'::uuid, 'daniel.abiola@homeheart.test', 'Daniel', 'Abiola', '1990-09-04', 'male', 'Nigeria', 'Australia', 'Melbourne', 'Civil Engineer', 'Enjoys simple things and meaningful bonds.', 'pending', 25, 38),
      ('00000000-0000-0000-0000-000000000111'::uuid, 'nana.owusu@homeheart.test', 'Nana', 'Owusu', '1991-12-01', 'male', 'Ghana', 'Ireland', 'Dublin', 'Pharmacist', 'Steady, loyal, and community-minded.', 'verified', 26, 40),
      ('00000000-0000-0000-0000-000000000112'::uuid, 'tariro.mukwena@homeheart.test', 'Tariro', 'Mukwena', '1995-04-05', 'female', 'Zimbabwe', 'Ireland', 'Dublin', 'UX Designer', 'Creative, communicative, and intentional.', 'pending', 27, 38),
      ('00000000-0000-0000-0000-000000000113'::uuid, 'ifeoma.umeh@homeheart.test', 'Ifeoma', 'Umeh', '1993-01-22', 'female', 'Nigeria', 'France', 'Paris', 'Marketing Lead', 'Open-hearted with strong values.', 'verified', 29, 40),
      ('00000000-0000-0000-0000-000000000114'::uuid, 'kojo.annan@homeheart.test', 'Kojo', 'Annan', '1988-08-19', 'male', 'Ghana', 'France', 'Paris', 'Financial Analyst', 'Purposeful and family-minded.', 'verified', 25, 39),
      ('00000000-0000-0000-0000-000000000115'::uuid, 'mpho.khumalo@homeheart.test', 'Mpho', 'Khumalo', '1992-02-08', 'female', 'South Africa', 'United States', 'Atlanta', 'HR Manager', 'Enjoys calm love and clear communication.', 'pending', 28, 40),
      ('00000000-0000-0000-0000-000000000116'::uuid, 'tunde.adeniyi@homeheart.test', 'Tunde', 'Adeniyi', '1991-06-16', 'male', 'Nigeria', 'United States', 'Atlanta', 'Consultant', 'Driven, humorous, and caring.', 'verified', 25, 38),
      ('00000000-0000-0000-0000-000000000117'::uuid, 'akosua.frimpong@homeheart.test', 'Akosua', 'Frimpong', '1994-07-25', 'female', 'Ghana', 'Netherlands', 'Amsterdam', 'Researcher', 'Looking for a sincere life partner.', 'verified', 28, 40),
      ('00000000-0000-0000-0000-000000000118'::uuid, 'blessing.eze@homeheart.test', 'Blessing', 'Eze', '1996-11-15', 'female', 'Nigeria', 'Netherlands', 'Amsterdam', 'Product Manager', 'Enjoys faith, food, and meaningful connection.', 'pending', 27, 39),
      ('00000000-0000-0000-0000-000000000119'::uuid, 'sipho.maseko@homeheart.test', 'Sipho', 'Maseko', '1989-03-12', 'male', 'South Africa', 'United Arab Emirates', 'Dubai', 'Entrepreneur', 'Ready for a grounded relationship.', 'verified', 26, 38),
      ('00000000-0000-0000-0000-000000000120'::uuid, 'esi.quartey@homeheart.test', 'Esi', 'Quartey', '1995-09-29', 'female', 'Ghana', 'United Arab Emirates', 'Dubai', 'Interior Designer', 'Optimistic, warm, and intentional.', 'verified', 28, 40)
  ) as t(user_id, email, first_name, last_name, date_of_birth, gender, country_of_origin, current_country, city, profession, bio, verification_status, preferred_min_age, preferred_max_age)
)
insert into auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at,
  confirmation_token,
  email_change,
  email_change_token_new,
  recovery_token
)
select
  '00000000-0000-0000-0000-000000000000'::uuid,
  user_id,
  'authenticated',
  'authenticated',
  email,
  crypt('Password123!', gen_salt('bf')),
  now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  jsonb_build_object('first_name', first_name, 'last_name', last_name),
  now(),
  now(),
  '',
  '',
  '',
  ''
from seed_users
on conflict (id) do update
set
  email = excluded.email,
  encrypted_password = excluded.encrypted_password,
  email_confirmed_at = excluded.email_confirmed_at,
  raw_user_meta_data = excluded.raw_user_meta_data,
  updated_at = now();

with seed_users as (
  select *
  from (
    values
      ('00000000-0000-0000-0000-000000000101'::uuid, 'adaobi.okafor@homeheart.test'),
      ('00000000-0000-0000-0000-000000000102'::uuid, 'kwesi.mensah@homeheart.test'),
      ('00000000-0000-0000-0000-000000000103'::uuid, 'zanele.dlamini@homeheart.test'),
      ('00000000-0000-0000-0000-000000000104'::uuid, 'tinashe.moyo@homeheart.test'),
      ('00000000-0000-0000-0000-000000000105'::uuid, 'amina.bello@homeheart.test'),
      ('00000000-0000-0000-0000-000000000106'::uuid, 'kofi.asare@homeheart.test'),
      ('00000000-0000-0000-0000-000000000107'::uuid, 'chiamaka.nwosu@homeheart.test'),
      ('00000000-0000-0000-0000-000000000108'::uuid, 'samuel.boateng@homeheart.test'),
      ('00000000-0000-0000-0000-000000000109'::uuid, 'thando.ncube@homeheart.test'),
      ('00000000-0000-0000-0000-000000000110'::uuid, 'daniel.abiola@homeheart.test'),
      ('00000000-0000-0000-0000-000000000111'::uuid, 'nana.owusu@homeheart.test'),
      ('00000000-0000-0000-0000-000000000112'::uuid, 'tariro.mukwena@homeheart.test'),
      ('00000000-0000-0000-0000-000000000113'::uuid, 'ifeoma.umeh@homeheart.test'),
      ('00000000-0000-0000-0000-000000000114'::uuid, 'kojo.annan@homeheart.test'),
      ('00000000-0000-0000-0000-000000000115'::uuid, 'mpho.khumalo@homeheart.test'),
      ('00000000-0000-0000-0000-000000000116'::uuid, 'tunde.adeniyi@homeheart.test'),
      ('00000000-0000-0000-0000-000000000117'::uuid, 'akosua.frimpong@homeheart.test'),
      ('00000000-0000-0000-0000-000000000118'::uuid, 'blessing.eze@homeheart.test'),
      ('00000000-0000-0000-0000-000000000119'::uuid, 'sipho.maseko@homeheart.test'),
      ('00000000-0000-0000-0000-000000000120'::uuid, 'esi.quartey@homeheart.test')
  ) as t(user_id, email)
)
insert into auth.identities (
  provider_id,
  user_id,
  identity_data,
  provider,
  last_sign_in_at,
  created_at,
  updated_at,
  id
)
select
  user_id::text,
  user_id,
  jsonb_build_object('sub', user_id::text, 'email', email),
  'email',
  now(),
  now(),
  now(),
  gen_random_uuid()
from seed_users
on conflict (provider_id, provider) do update
set
  identity_data = excluded.identity_data,
  updated_at = now();

with seed_users as (
  select *
  from (
    values
      ('00000000-0000-0000-0000-000000000101'::uuid, 'Adaobi', 'Okafor', '1994-02-14', 'female', 'Nigeria', 'United Kingdom', 'London', 'Nurse', 'Warm, grounded, and family-oriented.', 'pending', 28, 40),
      ('00000000-0000-0000-0000-000000000102'::uuid, 'Kwesi', 'Mensah', '1991-05-03', 'male', 'Ghana', 'United Kingdom', 'London', 'Architect', 'Loves thoughtful conversation and faith.', 'verified', 25, 38),
      ('00000000-0000-0000-0000-000000000103'::uuid, 'Zanele', 'Dlamini', '1993-08-21', 'female', 'South Africa', 'Canada', 'Toronto', 'Lawyer', 'Intentional about love and purpose.', 'verified', 27, 40),
      ('00000000-0000-0000-0000-000000000104'::uuid, 'Tinashe', 'Moyo', '1990-11-09', 'male', 'Zimbabwe', 'Canada', 'Toronto', 'Software Engineer', 'Curious, kind, and ambitious.', 'pending', 24, 36),
      ('00000000-0000-0000-0000-000000000105'::uuid, 'Amina', 'Bello', '1995-01-18', 'female', 'Nigeria', 'United States', 'Houston', 'Accountant', 'Values honesty, humour, and consistency.', 'verified', 28, 42),
      ('00000000-0000-0000-0000-000000000106'::uuid, 'Kofi', 'Asare', '1989-06-11', 'male', 'Ghana', 'United States', 'Houston', 'Project Manager', 'Faith-led and relationship-minded.', 'verified', 25, 39),
      ('00000000-0000-0000-0000-000000000107'::uuid, 'Chiamaka', 'Nwosu', '1996-03-27', 'female', 'Nigeria', 'Germany', 'Berlin', 'Data Analyst', 'Big on culture, travel, and kindness.', 'pending', 27, 38),
      ('00000000-0000-0000-0000-000000000108'::uuid, 'Samuel', 'Boateng', '1992-07-30', 'male', 'Ghana', 'Germany', 'Berlin', 'Doctor', 'Soft-spoken and ready for commitment.', 'verified', 25, 37),
      ('00000000-0000-0000-0000-000000000109'::uuid, 'Thando', 'Ncube', '1994-10-12', 'female', 'Zimbabwe', 'Australia', 'Melbourne', 'Teacher', 'Family-first, thoughtful, and calm.', 'verified', 28, 41),
      ('00000000-0000-0000-0000-000000000110'::uuid, 'Daniel', 'Abiola', '1990-09-04', 'male', 'Nigeria', 'Australia', 'Melbourne', 'Civil Engineer', 'Enjoys simple things and meaningful bonds.', 'pending', 25, 38),
      ('00000000-0000-0000-0000-000000000111'::uuid, 'Nana', 'Owusu', '1991-12-01', 'male', 'Ghana', 'Ireland', 'Dublin', 'Pharmacist', 'Steady, loyal, and community-minded.', 'verified', 26, 40),
      ('00000000-0000-0000-0000-000000000112'::uuid, 'Tariro', 'Mukwena', '1995-04-05', 'female', 'Zimbabwe', 'Ireland', 'Dublin', 'UX Designer', 'Creative, communicative, and intentional.', 'pending', 27, 38),
      ('00000000-0000-0000-0000-000000000113'::uuid, 'Ifeoma', 'Umeh', '1993-01-22', 'female', 'Nigeria', 'France', 'Paris', 'Marketing Lead', 'Open-hearted with strong values.', 'verified', 29, 40),
      ('00000000-0000-0000-0000-000000000114'::uuid, 'Kojo', 'Annan', '1988-08-19', 'male', 'Ghana', 'France', 'Paris', 'Financial Analyst', 'Purposeful and family-minded.', 'verified', 25, 39),
      ('00000000-0000-0000-0000-000000000115'::uuid, 'Mpho', 'Khumalo', '1992-02-08', 'female', 'South Africa', 'United States', 'Atlanta', 'HR Manager', 'Enjoys calm love and clear communication.', 'pending', 28, 40),
      ('00000000-0000-0000-0000-000000000116'::uuid, 'Tunde', 'Adeniyi', '1991-06-16', 'male', 'Nigeria', 'United States', 'Atlanta', 'Consultant', 'Driven, humorous, and caring.', 'verified', 25, 38),
      ('00000000-0000-0000-0000-000000000117'::uuid, 'Akosua', 'Frimpong', '1994-07-25', 'female', 'Ghana', 'Netherlands', 'Amsterdam', 'Researcher', 'Looking for a sincere life partner.', 'verified', 28, 40),
      ('00000000-0000-0000-0000-000000000118'::uuid, 'Blessing', 'Eze', '1996-11-15', 'female', 'Nigeria', 'Netherlands', 'Amsterdam', 'Product Manager', 'Enjoys faith, food, and meaningful connection.', 'pending', 27, 39),
      ('00000000-0000-0000-0000-000000000119'::uuid, 'Sipho', 'Maseko', '1989-03-12', 'male', 'South Africa', 'United Arab Emirates', 'Dubai', 'Entrepreneur', 'Ready for a grounded relationship.', 'verified', 26, 38),
      ('00000000-0000-0000-0000-000000000120'::uuid, 'Esi', 'Quartey', '1995-09-29', 'female', 'Ghana', 'United Arab Emirates', 'Dubai', 'Interior Designer', 'Optimistic, warm, and intentional.', 'verified', 28, 40)
  ) as t(user_id, first_name, last_name, date_of_birth, gender, country_of_origin, current_country, city, profession, bio, verification_status, preferred_min_age, preferred_max_age)
)
insert into public.profiles (
  user_id,
  first_name,
  last_name,
  date_of_birth,
  gender,
  country_of_origin,
  current_country,
  city,
  profession,
  bio,
  verification_status,
  preferred_min_age,
  preferred_max_age,
  account_status,
  is_visible
)
select
  user_id,
  first_name,
  last_name,
  date_of_birth::date,
  gender,
  country_of_origin,
  current_country,
  city,
  profession,
  bio,
  verification_status,
  preferred_min_age,
  preferred_max_age,
  'active',
  true
from seed_users
on conflict (user_id) do update
set
  first_name = excluded.first_name,
  last_name = excluded.last_name,
  date_of_birth = excluded.date_of_birth,
  gender = excluded.gender,
  country_of_origin = excluded.country_of_origin,
  current_country = excluded.current_country,
  city = excluded.city,
  profession = excluded.profession,
  bio = excluded.bio,
  verification_status = excluded.verification_status,
  preferred_min_age = excluded.preferred_min_age,
  preferred_max_age = excluded.preferred_max_age,
  account_status = excluded.account_status,
  is_visible = excluded.is_visible;

insert into public.follows (user_id, following_user_id) values
  ('00000000-0000-0000-0000-000000000101', '00000000-0000-0000-0000-000000000102'),
  ('00000000-0000-0000-0000-000000000102', '00000000-0000-0000-0000-000000000101'),
  ('00000000-0000-0000-0000-000000000103', '00000000-0000-0000-0000-000000000104'),
  ('00000000-0000-0000-0000-000000000105', '00000000-0000-0000-0000-000000000106'),
  ('00000000-0000-0000-0000-000000000106', '00000000-0000-0000-0000-000000000105'),
  ('00000000-0000-0000-0000-000000000107', '00000000-0000-0000-0000-000000000108'),
  ('00000000-0000-0000-0000-000000000109', '00000000-0000-0000-0000-000000000110'),
  ('00000000-0000-0000-0000-000000000110', '00000000-0000-0000-0000-000000000109'),
  ('00000000-0000-0000-0000-000000000111', '00000000-0000-0000-0000-000000000112'),
  ('00000000-0000-0000-0000-000000000113', '00000000-0000-0000-0000-000000000114'),
  ('00000000-0000-0000-0000-000000000114', '00000000-0000-0000-0000-000000000113'),
  ('00000000-0000-0000-0000-000000000115', '00000000-0000-0000-0000-000000000116'),
  ('00000000-0000-0000-0000-000000000117', '00000000-0000-0000-0000-000000000118'),
  ('00000000-0000-0000-0000-000000000118', '00000000-0000-0000-0000-000000000117'),
  ('00000000-0000-0000-0000-000000000119', '00000000-0000-0000-0000-000000000120')
on conflict do nothing;

-- Test login password for all generated users:
-- Password123!
