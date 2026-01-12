-- Helper function to get a user's role from the profiles table
create or replace function get_user_role(user_id uuid)
returns text
language plpgsql
security definer set search_path = public
as $$
declare
  user_role public.userrole;
begin
  select role into user_role from public.profiles where id = user_id;
  return user_role::text;
exception
  when no_data_found then
    return null;
end;
$$;

-- Helper function to get a user's institution from the profiles table
create or replace function get_user_institution(user_id uuid)
returns text
language plpgsql
security definer set search_path = public
as $$
declare
  user_institution text;
begin
  select institution into user_institution from public.profiles where id = user_id;
  return user_institution;
exception
  when no_data_found then
    return null;
end;
$$;


/****************************************
* PROFILES Table
****************************************/
-- 1. Enable RLS
alter table public.profiles enable row level security;
-- 2. Drop old policies
drop policy if exists "Users can view their own profile." on public.profiles;
drop policy if exists "Users can insert their own profile" on public.profiles;
drop policy if exists "Users can update their own profiles" on public.profiles;
-- 3. Create new policies
-- Users can read their own profile
create policy "Users can read their own profile" on public.profiles for select
  using (auth.uid() = id);
-- Users can update their own profile
create policy "Users can update their own profile" on public.profiles for update
  using (auth.uid() = id);


/****************************************
* STUDENTS Table
****************************************/
-- 1. Enable RLS
alter table public.students enable row level security;
-- 2. Drop old policies
drop policy if exists "Allow all access for admin users" on public.students;
drop policy if exists "Faculty can manage students in their institution" on public.students;
drop policy if exists "Students can view their own record" on public.students;
-- 3. Create new policies
-- Admins have full access
create policy "Admins have full access to students" on public.students for all
  using (get_user_role(auth.uid()) = 'Admin');
-- Faculty can manage students in their own institution
create policy "Faculty can manage students in their institution" on public.students for all
  using (get_user_role(auth.uid()) = 'Faculty' and get_user_institution(auth.uid()) = institution);
-- Students can read their own student record
create policy "Students can read their own record" on public.students for select
  using (get_user_role(auth.uid()) = 'Student' and "userId" = auth.uid());


/****************************************
* PROJECTS Table
****************************************/
-- 1. Enable RLS
alter table public.projects enable row level security;
-- 2. Drop old policies
drop policy if exists "Allow all access for admin users" on public.projects;
drop policy if exists "Faculty can manage projects in their institution" on public.projects;
drop policy if exists "Students can view projects in their institution" on public.projects;
-- 3. Create new policies
-- Admins have full access
create policy "Admins have full access to projects" on public.projects for all
  using (get_user_role(auth.uid()) = 'Admin');
-- Faculty can manage projects in their own institution
create policy "Faculty can manage projects in their institution" on public.projects for all
  using (get_user_role(auth.uid()) = 'Faculty' and get_user_institution(auth.uid()) = institution);
-- Students can read projects from their own institution
create policy "Students can read projects in their institution" on public.projects for select
  using (get_user_role(auth.uid()) = 'Student' and get_user_institution(auth.uid()) = institution);


/****************************************
* PROFILE & STUDENT CREATION TRIGGER
****************************************/
-- Function to create a profile and/or student record for a new user
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  -- Create a profile
  insert into public.profiles (id, name, role, institution, department, email)
  values (
    new.id,
    new.raw_user_meta_data->>'name',
    (new.raw_user_meta_data->>'role')::public."userrole",
    new.raw_user_meta_data->>'institution',
    new.raw_user_meta_data->>'department',
    new.email
  );

  -- If the user is a Student, create a corresponding entry in the students table
  if (new.raw_user_meta_data->>'role')::public."userrole" = 'Student' then
    insert into public.students ("userId", "rollNo", name, email, institution, department)
    values (
        new.id,
        new.raw_user_meta_data->>'register_number',
        new.raw_user_meta_data->>'name',
        new.email,
        new.raw_user_meta_data->>'institution',
        new.raw_user_meta_data->>'department'
    );
  end if;

  return new;
end;
$$;

-- Trigger to run the function after a new user is created
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

