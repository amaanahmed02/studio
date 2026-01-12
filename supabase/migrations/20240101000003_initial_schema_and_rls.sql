-- This script creates the initial database schema, enables RLS,
-- sets up all necessary policies, and configures the new user trigger.
-- This is the definitive setup script for the application.

-- 1. Create ENUM types
create type public."UserRole" as enum ('Admin', 'Faculty', 'Student');
create type public."SessionType" as enum ('Odd', 'Even');

-- 2. Create 'profiles' table
create table if not exists public.profiles (
  id uuid not null primary key references auth.users(id) on delete cascade,
  name text,
  email text,
  role public."UserRole" not null,
  institution text,
  department text
);
comment on table public.profiles is 'Stores public-facing profile information for each user.';

-- 3. Create 'students' table
create table if not exists public.students (
  id uuid not null primary key default gen_random_uuid(),
  "rollNo" text not null,
  name text not null,
  "userId" uuid references public.profiles(id) on delete set null,
  institution text not null,
  department text,
  "academicYear" text,
  session public."SessionType",
  semester text,
  unique("userId"),
  unique("rollNo", institution, "academicYear")
);
comment on table public.students is 'Stores records for all students, whether they are users or not.';

-- 4. Create 'projects' table
create table if not exists public.projects (
  id uuid not null primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  institution text not null,
  "academicYear" text not null,
  session public."SessionType" not null,
  semester text not null,
  activities jsonb not null default '[]'::jsonb
);
comment on table public.projects is 'Stores academic projects for different institutions and sessions.';

-- 5. Create 'evaluations' table
create table if not exists public.evaluations (
    id uuid primary key default gen_random_uuid(),
    "studentId" uuid not null references public.students(id) on delete cascade,
    "activityId" text not null,
    "criteriaEvaluations" jsonb not null,
    "overallComment" text,
    "evaluatorId" uuid references public.profiles(id),
    "totalScore" float
);
comment on table public.evaluations is 'Stores evaluation data for a student on a specific activity.';

-- 6. Create 'activity_statuses' table
create table if not exists public.activity_statuses (
    id uuid primary key default gen_random_uuid(),
    "studentId" uuid not null references public.students(id) on delete cascade,
    "activityId" text not null,
    status text not null default 'Pending',
    "evaluatorId" uuid references public.profiles(id),
    "totalScore" float,
    unique("studentId", "activityId")
);
comment on table public.activity_statuses is 'Tracks the status of each activity for each student.';


-- 7. Enable RLS for all tables
alter table public.profiles enable row level security;
alter table public.students enable row level security;
alter table public.projects enable row level security;
alter table public.evaluations enable row level security;
alter table public.activity_statuses enable row level security;


-- 8. Create Policies
-- Drop policies if they exist to ensure a clean run
drop policy if exists "Users can view their own profile" on public.profiles;
drop policy if exists "Users can insert their own profile" on public.profiles;
drop policy if exists "Users can update their own profile" on public.profiles;
drop policy if exists "Admins can do anything on profiles" on public.profiles;
drop policy if exists "Faculty can manage students in their institution" on public.students;
drop policy if exists "Students can view their own record" on public.students;
drop policy if exists "Admins can do anything on students" on public.students;
drop policy if exists "Faculty can manage projects in their institution" on public.projects;
drop policy if exists "Students can view projects in their institution" on public.projects;
drop policy if exists "Admins can do anything on projects" on public.projects;
drop policy if exists "Faculty can manage evaluations in their institution" on public.evaluations;
drop policy if exists "Students can view their own evaluations" on public.evaluations;
drop policy if exists "Admins can do anything on evaluations" on public.evaluations;
drop policy if exists "Faculty can manage statuses in their institution" on public.activity_statuses;
drop policy if exists "Students can view their own statuses" on public.activity_statuses;
drop policy if exists "Admins can do anything on activity_statuses" on public.activity_statuses;

-- Create policies for 'profiles'
create policy "Users can view their own profile" on public.profiles for select using (auth.uid() = id);
create policy "Users can insert their own profile" on public.profiles for insert with check (auth.uid() = id);
create policy "Users can update their own profile" on public.profiles for update using (auth.uid() = id);
create policy "Admins can do anything on profiles" on public.profiles for all using ((select role from public.profiles where id = auth.uid()) = 'Admin');

-- Create policies for 'students'
create policy "Faculty can manage students in their institution" on public.students for all using ((select institution from public.profiles where id = auth.uid()) = institution and (select role from public.profiles where id = auth.uid()) = 'Faculty');
create policy "Students can view their own record" on public.students for select using ("userId" = auth.uid());
create policy "Admins can do anything on students" on public.students for all using ((select role from public.profiles where id = auth.uid()) = 'Admin');

-- Create policies for 'projects'
create policy "Faculty can manage projects in their institution" on public.projects for all using ((select institution from public.profiles where id = auth.uid()) = institution and (select role from public.profiles where id = auth.uid()) = 'Faculty');
create policy "Students can view projects in their institution" on public.projects for select using ((select institution from public.profiles where id = auth.uid()) = institution);
create policy "Admins can do anything on projects" on public.projects for all using ((select role from public.profiles where id = auth.uid()) = 'Admin');

-- Create policies for 'evaluations'
create policy "Faculty can manage evaluations in their institution" on public.evaluations for all using ((select institution from public.profiles where id = auth.uid()) = (select s.institution from public.students s where s.id = evaluations."studentId") and (select role from public.profiles where id = auth.uid()) = 'Faculty');
create policy "Students can view their own evaluations" on public.evaluations for select using ((select id from public.students where "userId" = auth.uid()) = "studentId");
create policy "Admins can do anything on evaluations" on public.evaluations for all using ((select role from public.profiles where id = auth.uid()) = 'Admin');

-- Create policies for 'activity_statuses'
create policy "Faculty can manage statuses in their institution" on public.activity_statuses for all using ((select institution from public.profiles where id = auth.uid()) = (select s.institution from public.students s where s.id = activity_statuses."studentId") and (select role from public.profiles where id = auth.uid()) = 'Faculty');
create policy "Students can view their own statuses" on public.activity_statuses for select using ((select id from public.students where "userId" = auth.uid()) = "studentId");
create policy "Admins can do anything on activity_statuses" on public.activity_statuses for all using ((select role from public.profiles where id = auth.uid()) = 'Admin');


-- 9. Create or replace the function to handle new user signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  -- Create a profile
  insert into public.profiles (id, name, email, role, institution, department)
  values (
    new.id,
    new.raw_user_meta_data->>'name',
    new.email,
    (new.raw_user_meta_data->>'role')::public."UserRole",
    new.raw_user_meta_data->>'institution',
    new.raw_user_meta_data->>'department'
  );

  -- If the user is a Student, create a corresponding entry in the students table
  if (new.raw_user_meta_data->>'role')::public."UserRole" = 'Student' then
    insert into public.students ("userId", "rollNo", name, institution, department)
    values (
        new.id,
        new.raw_user_meta_data->>'registerNumber',
        new.raw_user_meta_data->>'name',
        new.raw_user_meta_data->>'institution',
        new.raw_user_meta_data->>'department'
    );
  end if;

  return new;
end;
$$;

-- 10. Create the trigger to run the function after a new user signs up
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
