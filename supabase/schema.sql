-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Users are managed by Supabase Auth (auth.users table)
-- All tables below use user_id = auth.uid() for row-level security

create table exercises (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  category text not null,
  unit text not null default 'kg',
  created_at timestamptz default now()
);

create table sessions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  exercise_id uuid references exercises(id) on delete cascade not null,
  date date not null,
  sets jsonb not null default '[]',
  notes text,
  energy text,
  created_at timestamptz default now()
);

create table goals (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  type text not null,
  title text not null,
  description text,
  target numeric,
  target_unit text,
  current_value numeric default 0,
  deadline date,
  exercise_id uuid references exercises(id) on delete set null,
  completed boolean default false,
  created_at timestamptz default now()
);

create table planning (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  template jsonb not null default '{}',
  week_overrides jsonb not null default '{}',
  updated_at timestamptz default now()
);

create table calorie_log (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  date date not null,
  dish_name text,
  photo_url text,
  ai_analysis jsonb,
  manual_notes text,
  audio_note text,
  estimated_weight_g integer,
  created_at timestamptz default now()
);

create table saved_meals (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  photo_url text,
  nutritional_data jsonb,
  created_at timestamptz default now()
);

create table weight_log (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  date date not null,
  weight numeric not null,
  created_at timestamptz default now()
);

create table user_settings (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null unique,
  display_name text,
  anthropic_api_key text,
  daily_calorie_goal integer default 2000,
  protein_goal integer default 150,
  carbs_goal integer default 250,
  fat_goal integer default 70,
  weight_unit text default 'kg',
  last_checkin_week text,
  updated_at timestamptz default now()
);

-- Row Level Security: each user sees only their own data
alter table exercises enable row level security;
alter table sessions enable row level security;
alter table goals enable row level security;
alter table planning enable row level security;
alter table calorie_log enable row level security;
alter table saved_meals enable row level security;
alter table weight_log enable row level security;
alter table user_settings enable row level security;

-- RLS policies (each table: user can only read/write their own rows)
create policy "Users own their exercises" on exercises for all using (auth.uid() = user_id);
create policy "Users own their sessions" on sessions for all using (auth.uid() = user_id);
create policy "Users own their goals" on goals for all using (auth.uid() = user_id);
create policy "Users own their planning" on planning for all using (auth.uid() = user_id);
create policy "Users own their calorie_log" on calorie_log for all using (auth.uid() = user_id);
create policy "Users own their saved_meals" on saved_meals for all using (auth.uid() = user_id);
create policy "Users own their weight_log" on weight_log for all using (auth.uid() = user_id);
create policy "Users own their settings" on user_settings for all using (auth.uid() = user_id);
