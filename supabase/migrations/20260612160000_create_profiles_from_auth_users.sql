-- Create application profiles atomically with Supabase Auth users.
-- Only public registration roles are accepted from user metadata.

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  registration_role public.user_role;
begin
  registration_role := case new.raw_user_meta_data ->> 'role'
    when 'buyer' then 'buyer'::public.user_role
    when 'carrier' then 'carrier'::public.user_role
    else 'producer'::public.user_role
  end;

  insert into public.profiles (id, email, full_name, phone, role)
  values (
    new.id,
    coalesce(new.email, new.id::text || '@local.invalid'),
    coalesce(
      nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'Usuario AgroDirecto'
    ),
    nullif(btrim(new.raw_user_meta_data ->> 'phone'), ''),
    registration_role
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- Repair Auth users created before the trigger existed.
insert into public.profiles (id, email, full_name, phone, role)
select
  users.id,
  coalesce(users.email, users.id::text || '@local.invalid'),
  coalesce(
    nullif(btrim(users.raw_user_meta_data ->> 'full_name'), ''),
    nullif(split_part(coalesce(users.email, ''), '@', 1), ''),
    'Usuario AgroDirecto'
  ),
  nullif(btrim(users.raw_user_meta_data ->> 'phone'), ''),
  case users.raw_user_meta_data ->> 'role'
    when 'buyer' then 'buyer'::public.user_role
    when 'carrier' then 'carrier'::public.user_role
    else 'producer'::public.user_role
  end
from auth.users as users
left join public.profiles as profiles on profiles.id = users.id
where profiles.id is null;

revoke all on function public.handle_new_auth_user() from public;
