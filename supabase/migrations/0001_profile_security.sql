-- Security setup for the existing public."Profile" table.
-- The table itself is managed in the Supabase dashboard; this script adds the
-- row level security and sign-up wiring the app depends on.
-- Run in the Supabase SQL editor.

alter table public."Profile" enable row level security;

grant select, update on public."Profile" to authenticated;

-- ---------------------------------------------------------------------------
-- Policies
-- ---------------------------------------------------------------------------

drop policy if exists "Users read their own profile" on public."Profile";
create policy "Users read their own profile" on public."Profile" for select to authenticated using (id = auth.uid());

drop policy if exists "Users update their own profile" on public."Profile";
create policy "Users update their own profile" on public."Profile" for update to authenticated using (id = auth.uid())
with
  check (id = auth.uid());

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

-- The update policy lets a user edit their own row, so identity and privilege
-- columns are pinned here. auth.uid() is null for the service role and the SQL
-- editor, which is how admin tooling can still change a role.
create or replace function public.lock_profile_privileges () returns trigger language plpgsql security definer
set
  search_path = public as $$
begin
  if auth.uid() is not null then
    new.id := old.id;
    new.role := old.role;
    new.email := old.email;
    new.created_at := old.created_at;
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_lock_privileges on public."Profile";

create trigger profiles_lock_privileges before
update on public."Profile" for each row
execute function public.lock_profile_privileges ();

-- Profile.role is NOT NULL with no default, so every new auth user needs a row.
-- Role is read from raw_app_meta_data, which only the service role can set;
-- raw_user_meta_data is attacker-controlled at sign-up and must never decide
-- privileges.
create or replace function public.handle_new_user () returns trigger language plpgsql security definer
set
  search_path = public as $$
begin
  insert into public."Profile" (id, email, first_name, last_name, role)
  values (
    new.id,
    new.email,
    nullif(new.raw_user_meta_data ->> 'first_name', ''),
    nullif(new.raw_user_meta_data ->> 'last_name', ''),
    coalesce((new.raw_app_meta_data ->> 'role')::public.user_role, 'driver')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
after insert on auth.users for each row
execute function public.handle_new_user ();
