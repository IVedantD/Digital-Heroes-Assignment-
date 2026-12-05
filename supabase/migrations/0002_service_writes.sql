-- The first migration blocks role changes and proof updates when auth.uid() is null.
-- The Next.js server uses the secret key, which has no user id, so those writes were rejected.
-- A signed-in customer still cannot promote themselves or rewrite a proof file.

create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role
     and auth.uid() is not null
     and not public.is_admin() then
    raise exception 'Only an administrator can change a role';
  end if;
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.protect_proof_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_admin() or auth.uid() is null then
    return new;
  end if;

  if not exists (
    select 1
    from public.orders
    where id = old.order_id and customer_id = auth.uid()
  ) then
    raise exception 'Not your order';
  end if;

  if new.order_id is distinct from old.order_id
    or new.version is distinct from old.version
    or new.preview_path is distinct from old.preview_path
    or new.created_by is distinct from old.created_by
    or new.note is distinct from old.note
  then
    raise exception 'Customers can only respond to a proof';
  end if;

  if new.status not in ('approved', 'changes_requested') then
    raise exception 'Invalid proof response';
  end if;

  if new.status = 'approved' then
    new.approved_by = auth.uid();
    new.approved_at = now();
  else
    new.approved_by = null;
    new.approved_at = null;
  end if;

  return new;
end;
$$;
