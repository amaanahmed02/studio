-- This script sets up Row Level Security (RLS) for the entire application.
-- It enables RLS on all tables and creates policies for different user roles.
-- It also sets up a trigger to automatically create a user profile on signup.

-- 1. Enable RLS for all relevant tables
alter table public.profiles enable row level security;
alter table public.students enable row level security;
alter table public.projects enable row level security;
-- activities table does not exist in your schema, so it's commented out.
-- alter table public.activities enable row level security;
alter table public.evaluations enable row level security;
alter table public.activity_statuses enable row level security;

-- 2. Drop all existing policies on the tables to ensure a clean slate
drop policy if exists "Allow ALL for service_role" on public.profiles;
drop policy if exists "Users can insert their own profile" on public.profiles;
drop policy if exists "Users can view their own profile" on public.profiles;
drop policy if exists "Admins can do anything" on public.profiles;
drop policy if exists "Faculty can manage students in their institution" on public.students;
drop policy if exists "Students can view their own record" on public.students;
drop policy if exists "Admins can do anything" on public.students;
drop policy if exists "Faculty can manage projects in their institution" on public.projects;
drop policy if exists "Students can view projects in their institution" on public.projects;
drop policy if exists "Admins can do anything" on public.projects;
drop policy if exists "Faculty can manage evaluations in their institution" on public.evaluations;
drop policy if exists "Students can view their own evaluations" on public.evaluations;
drop policy if exists "Admins can do anything" on public.evaluations;
drop policy if exists "Faculty can manage statuses in their institution" on public.activity_statuses;
drop policy if exists "Students can view their own statuses" on public.activity_statuses;
drop policy if exists "Admins can do anything" on public.activity_statuses;


-- 3. Create policies for the 'profiles' table
create policy "Users can view their own profile"
  on public.profiles for select
  using ( auth.uid() = id );

create policy "Users can insert their own profile"
  on public.profiles for insert
  with check ( auth.uid() = id );

create policy "Users can update their own profile"
  on public.profiles for update
  using ( auth.uid() = id );

create policy "Admins can do anything"
  on public.profiles for all
  using ( (select role from public.profiles where id = auth.uid()) = 'Admin' );

-- 4. Create policies for the 'students' table
create policy "Faculty can manage students in their institution"
  on public.students for all
  using ( (select institution from public.profiles where id = auth.uid()) = institution AND (select role from public.profiles where id = auth.uid()) = 'Faculty' );

create policy "Students can view their own record"
  on public.students for select
  using ( "userId" = auth.uid() );

create policy "Admins can do anything"
  on public.students for all
  using ( (select role from public.profiles where id = auth.uid()) = 'Admin' );


-- 5. Create policies for the 'projects' table
create policy "Faculty can manage projects in their institution"
  on public.projects for all
  using ( (select institution from public.profiles where id = auth.uid()) = institution AND (select role from public.profiles where id = auth.uid()) = 'Faculty' );

create policy "Students can view projects in their institution"
  on public.projects for select
  using ( (select institution from public.profiles where id = auth.uid()) = institution );

create policy "Admins can do anything"
  on public.projects for all
  using ( (select role from public.profiles where id = auth.uid()) = 'Admin' );


-- 6. Create policies for the 'evaluations' table
create policy "Faculty can manage evaluations in their institution"
  on public.evaluations for all
  using ( (select institution from public.profiles where id = auth.uid()) = (
    select s.institution from public.students s where s.id = evaluations."studentId"
  ) AND (select role from public.profiles where id = auth.uid()) = 'Faculty');

create policy "Students can view their own evaluations"
  on public.evaluations for select
  using ( (select id from public.students where "userId" = auth.uid()) = "studentId" );

create policy "Admins can do anything"
  on public.evaluations for all
  using ( (select role from public.profiles where id = auth.uid()) = 'Admin' );


-- 7. Create policies for the 'activity_statuses' table
create policy "Faculty can manage statuses in their institution"
  on public.activity_statuses for all
  using ( (select institution from public.profiles where id = auth.uid()) = (
    select s.institution from public.students s where s.id = activity_statuses."studentId"
  ) AND (select role from public.profiles where id = auth.uid()) = 'Faculty' );

create policy "Students can view their own statuses"
  on public.activity_statuses for select
  using ( (select id from public.students where "userId" = auth.uid()) = "studentId" );

create policy "Admins can do anything"
  on public.activity_statuses for all
  using ( (select role from public.profiles where id = auth.uid()) = 'Admin' );


-- 8. Create or replace the function to handle new user signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  -- Create a profile
  insert into public.profiles (id, name, role, institution, department)
  values (
    new.id,
    new.raw_user_meta_data->>'name',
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

-- 9. Create the trigger to run the function after a new user signs up
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
