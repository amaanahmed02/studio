-- Creates a trigger function that inserts a new row into public.profiles
-- and public.students (if role is 'Student') whenever a new user is created in auth.users.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  -- Create a profile for the new user
  insert into public.profiles (id, name, email, role, institution, department)
  values (
    new.id,
    new.raw_user_meta_data->>'name',
    new.email,
    (new.raw_user_meta_data->>'role')::public.user_role,
    new.raw_user_meta_data->>'institution',
    new.raw_user_meta_data->>'department'
  );

  -- If the user is a student, create a corresponding student record
  if (new.raw_user_meta_data->>'role' = 'Student') then
    insert into public.students (userId, name, rollNo, email, institution, department, "academicYear", session, semester)
    values (
      new.id,
      new.raw_user_meta_data->>'name',
      new.raw_user_meta_data->>'register_number',
      new.email,
      new.raw_user_meta_data->>'institution',
      new.raw_user_meta_data->>'department',
      '2024-2025', -- Default placeholder value
      'Odd',       -- Default placeholder value
      '1'          -- Default placeholder value
    );
  end if;
  
  return new;
end;
$$;

-- Creates a trigger that fires the handle_new_user function
-- every time a new user is created.
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
