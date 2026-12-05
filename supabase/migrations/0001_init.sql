-- Digital Heroes web-to-print schema.
-- Money on orders is integer minor units (paise), tax-inclusive, currency INR.
-- Column names keep the _pence suffix from the first draft; the currency column is the source of truth.
-- Tax rate is copied onto the order so a later rate change does not rewrite history.
-- Customer accounts never receive production print files. Admins do, and only after proof approval
-- (the unlocked flag). That gate is enforced in the application as well as by who can read print_files.

create extension if not exists pgcrypto;

create type public.user_role as enum ('customer', 'admin');

create type public.order_status as enum (
  'quote',
  'ordered',
  'artwork',
  'proof',
  'production',
  'completed'
);

create type public.proof_status as enum (
  'pending',
  'changes_requested',
  'approved'
);

create type public.design_source as enum ('editor', 'upload');

create type public.print_file_kind as enum ('pdf', 'png', 'csv_merge');

-- Present so a later corporate account can group several customers without a migration of orders.
create table public.organisations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'customer',
  full_name text not null default '',
  company_name text,
  phone text,
  organisation_id uuid references public.organisations (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.divisions (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  summary text not null,
  sort_order int not null,
  active boolean not null default true
);

-- definition jsonb matches src/domain/types.ts Product (print spec, parameters, price rules).
create table public.products (
  id uuid primary key default gen_random_uuid(),
  division_id uuid not null references public.divisions (id),
  slug text not null unique,
  name text not null,
  summary text not null,
  supports_variable_data boolean not null default false,
  definition jsonb not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.designs (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles (id),
  product_id uuid not null references public.products (id),
  name text not null,
  source public.design_source not null,
  document jsonb,
  upload_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  public_ref text not null unique,
  customer_id uuid not null references public.profiles (id),
  organisation_id uuid references public.organisations (id),
  product_id uuid not null references public.products (id),
  design_id uuid references public.designs (id),
  status public.order_status not null default 'quote',
  archived_at timestamptz,
  currency text not null default 'INR',
  tax_rate numeric(6, 4) not null,
  goods_pence int not null,
  discount_pence int not null,
  setup_pence int not null,
  total_pence int not null,
  tax_pence int not null,
  configuration jsonb not null,
  pricing_snapshot jsonb not null,
  stripe_checkout_session_id text,
  stripe_payment_intent_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint orders_money_nonnegative check (
    goods_pence >= 0
    and discount_pence >= 0
    and setup_pence >= 0
    and total_pence >= 0
    and tax_pence >= 0
  )
);

create table public.order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  from_status public.order_status,
  to_status public.order_status not null,
  actor_id uuid references public.profiles (id),
  note text,
  created_at timestamptz not null default now()
);

create table public.proofs (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  version int not null check (version > 0),
  status public.proof_status not null default 'pending',
  preview_path text,
  note text,
  created_by uuid references public.profiles (id),
  approved_by uuid references public.profiles (id),
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  unique (order_id, version)
);

create table public.proof_messages (
  id uuid primary key default gen_random_uuid(),
  proof_id uuid not null references public.proofs (id) on delete cascade,
  author_id uuid not null references public.profiles (id),
  body text not null,
  created_at timestamptz not null default now()
);

-- filename pattern: {public_ref}_{product_slug}_{date}_Output
create table public.print_files (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  kind public.print_file_kind not null,
  storage_path text not null,
  filename text not null,
  unlocked boolean not null default false,
  created_at timestamptz not null default now()
);

-- xero_payload is an ACCREC invoice. The live Xero API is a later switch, not this table.
create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders (id),
  number text not null unique,
  xero_payload jsonb not null,
  pdf_path text,
  created_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id),
  order_id uuid references public.orders (id),
  template text not null,
  payload jsonb not null default '{}'::jsonb,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

create index orders_customer_idx on public.orders (customer_id, created_at desc);
create index orders_status_idx on public.orders (status, created_at desc);
create index designs_customer_idx on public.designs (customer_id, updated_at desc);
create index proofs_order_idx on public.proofs (order_id, version);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Customers can edit their profile. They cannot grant themselves admin.
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role and not public.is_admin() then
    raise exception 'Only an administrator can change a role';
  end if;
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_protect_role
  before update on public.profiles
  for each row execute function public.protect_profile_role();

-- A customer may approve or request changes. They cannot rewrite the proof file.
create or replace function public.protect_proof_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_admin() then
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

create trigger proofs_protect_update
  before update on public.proofs
  for each row execute function public.protect_proof_update();

alter table public.organisations enable row level security;
alter table public.profiles enable row level security;
alter table public.divisions enable row level security;
alter table public.products enable row level security;
alter table public.designs enable row level security;
alter table public.orders enable row level security;
alter table public.order_events enable row level security;
alter table public.proofs enable row level security;
alter table public.proof_messages enable row level security;
alter table public.print_files enable row level security;
alter table public.invoices enable row level security;
alter table public.notifications enable row level security;

create policy organisations_admin on public.organisations
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy profiles_select on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

create policy profiles_update on public.profiles
  for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

create policy divisions_read on public.divisions
  for select to anon, authenticated
  using (active or public.is_admin());

create policy divisions_admin on public.divisions
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy products_read on public.products
  for select to anon, authenticated
  using (active or public.is_admin());

create policy products_admin on public.products
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy designs_owner on public.designs
  for all to authenticated
  using (customer_id = auth.uid() or public.is_admin())
  with check (customer_id = auth.uid() or public.is_admin());

-- Customers may insert and edit only their own unpaid quotes.
-- Status changes after payment belong to the service role or an admin.
create policy orders_select on public.orders
  for select to authenticated
  using (customer_id = auth.uid() or public.is_admin());

create policy orders_insert_quote on public.orders
  for insert to authenticated
  with check (customer_id = auth.uid() and status = 'quote');

create policy orders_update_quote on public.orders
  for update to authenticated
  using (customer_id = auth.uid() and status = 'quote')
  with check (customer_id = auth.uid() and status = 'quote');

create policy orders_admin on public.orders
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy order_events_select on public.order_events
  for select to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.orders
      where orders.id = order_events.order_id
        and orders.customer_id = auth.uid()
    )
  );

create policy order_events_admin on public.order_events
  for insert to authenticated
  with check (public.is_admin());

create policy proofs_select on public.proofs
  for select to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.orders
      where orders.id = proofs.order_id
        and orders.customer_id = auth.uid()
    )
  );

create policy proofs_admin_write on public.proofs
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy proofs_customer_respond on public.proofs
  for update to authenticated
  using (
    exists (
      select 1 from public.orders
      where orders.id = proofs.order_id
        and orders.customer_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.orders
      where orders.id = proofs.order_id
        and orders.customer_id = auth.uid()
    )
  );

create policy proof_messages_select on public.proof_messages
  for select to authenticated
  using (
    public.is_admin()
    or exists (
      select 1
      from public.proofs
      join public.orders on orders.id = proofs.order_id
      where proofs.id = proof_messages.proof_id
        and orders.customer_id = auth.uid()
    )
  );

create policy proof_messages_insert on public.proof_messages
  for insert to authenticated
  with check (
    author_id = auth.uid()
    and (
      public.is_admin()
      or exists (
        select 1
        from public.proofs
        join public.orders on orders.id = proofs.order_id
        where proofs.id = proof_id
          and orders.customer_id = auth.uid()
      )
    )
  );

-- Production files stay on the admin side of the role split.
create policy print_files_admin on public.print_files
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy invoices_select on public.invoices
  for select to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.orders
      where orders.id = invoices.order_id
        and orders.customer_id = auth.uid()
    )
  );

create policy invoices_admin on public.invoices
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy notifications_select on public.notifications
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- Private buckets. Policies are added when the storage step is built.
insert into storage.buckets (id, name, public)
values
  ('artwork', 'artwork', false),
  ('proofs', 'proofs', false),
  ('print-files', 'print-files', false),
  ('invoices', 'invoices', false)
on conflict (id) do nothing;
