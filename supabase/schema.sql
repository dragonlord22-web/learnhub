-- Learn Hub schema. Run once in the Supabase SQL editor.

create extension if not exists pgcrypto;

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null default '',
  role text not null check (role in ('lecturer','student')),
  created_at timestamptz not null default now()
);

create table courses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  code text not null unique,
  lecturer_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table enrollments (
  course_id uuid not null references courses(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (course_id, user_id)
);

create table materials (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references courses(id) on delete cascade,
  name text not null,
  text text not null,
  chars int not null default 0,
  trimmed boolean not null default false,
  created_at timestamptz not null default now()
);

create table questions (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references courses(id) on delete cascade,
  material_id uuid references materials(id) on delete set null,
  type text not null check (type in ('mcq','tf','fill','short','theory','match')),
  topic text not null default 'General',
  section text not null default '',
  status text not null default 'draft' check (status in ('draft','published')),
  payload jsonb not null,
  created_at timestamptz not null default now()
);

create table attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references profiles(id) on delete cascade,
  course_id uuid not null references courses(id) on delete cascade,
  question_id uuid references questions(id) on delete set null,
  material_id uuid,
  topic text not null default 'General',
  section text not null default '',
  ok boolean not null,
  created_at timestamptz not null default now()
);

create index on enrollments (user_id);
create index on materials (course_id);
create index on questions (course_id, status);
create index on attempts (course_id, user_id);

-- Helper functions (security definer so policies do not loop)
create function is_course_owner(cid uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from courses where id = cid and lecturer_id = auth.uid())
$$;

create function is_enrolled(cid uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from enrollments where course_id = cid and user_id = auth.uid())
$$;

create function join_course(p_code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare cid uuid;
begin
  select id into cid from courses where code = upper(trim(p_code));
  if cid is null then raise exception 'No course with that code'; end if;
  insert into enrollments (course_id, user_id) values (cid, auth.uid()) on conflict do nothing;
  return cid;
end $$;

-- Create a profile row for each new auth user
create function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', ''),
    case when new.raw_user_meta_data->>'role' = 'lecturer' then 'lecturer' else 'student' end
  );
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function handle_new_user();

-- Row-level security
alter table profiles enable row level security;
alter table courses enable row level security;
alter table enrollments enable row level security;
alter table materials enable row level security;
alter table questions enable row level security;
alter table attempts enable row level security;

create policy profiles_read on profiles for select using (
  id = auth.uid()
  or exists (
    select 1 from enrollments e join courses c on c.id = e.course_id
    where e.user_id = profiles.id and c.lecturer_id = auth.uid()
  )
);

create policy courses_read on courses for select using (lecturer_id = auth.uid() or is_enrolled(id));
create policy courses_insert on courses for insert with check (
  lecturer_id = auth.uid()
  and exists (select 1 from profiles where id = auth.uid() and role = 'lecturer')
);
create policy courses_update on courses for update using (lecturer_id = auth.uid());
create policy courses_delete on courses for delete using (lecturer_id = auth.uid());

create policy enrollments_read on enrollments for select using (user_id = auth.uid() or is_course_owner(course_id));
create policy enrollments_delete on enrollments for delete using (user_id = auth.uid() or is_course_owner(course_id));

create policy materials_read on materials for select using (is_course_owner(course_id) or is_enrolled(course_id));
create policy materials_insert on materials for insert with check (is_course_owner(course_id));
create policy materials_update on materials for update using (is_course_owner(course_id));
create policy materials_delete on materials for delete using (is_course_owner(course_id));

create policy questions_read on questions for select using (
  is_course_owner(course_id) or (is_enrolled(course_id) and status = 'published')
);
create policy questions_insert on questions for insert with check (is_course_owner(course_id));
create policy questions_update on questions for update using (is_course_owner(course_id));
create policy questions_delete on questions for delete using (is_course_owner(course_id));

create policy attempts_read on attempts for select using (user_id = auth.uid() or is_course_owner(course_id));
create policy attempts_insert on attempts for insert with check (user_id = auth.uid() and is_enrolled(course_id));
