-- Learn Hub schema. Safe to run many times. The start script runs it for you.

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  password_hash text not null,
  name text not null default '',
  role text not null check (role in ('lecturer','student')),
  created_at timestamptz not null default now()
);

create table if not exists courses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  code text not null unique,
  lecturer_id uuid not null references users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists enrollments (
  course_id uuid not null references courses(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (course_id, user_id)
);

create table if not exists materials (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references courses(id) on delete cascade,
  name text not null,
  text text not null,
  chars int not null default 0,
  trimmed boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists questions (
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

create table if not exists attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references users(id) on delete cascade,
  course_id uuid not null references courses(id) on delete cascade,
  question_id uuid references questions(id) on delete set null,
  material_id uuid,
  topic text not null default 'General',
  section text not null default '',
  ok boolean not null,
  created_at timestamptz not null default now()
);

create index if not exists enrollments_user on enrollments (user_id);
create index if not exists materials_course on materials (course_id);
create index if not exists questions_course on questions (course_id, status);
create index if not exists attempts_course_user on attempts (course_id, user_id);
