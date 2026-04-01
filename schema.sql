
-- ════════════════════════════════════════════════════════════
-- 20260329120000_init_multitenancy.sql
-- ════════════════════════════════════════════════════════════

create extension if not exists pgcrypto;

create table if not exists organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  plan text not null default 'free',
  stripe_customer_id text,
  stripe_subscription_id text,
  subscription_status text,
  current_period_end timestamptz,
  created_at timestamptz default now()
);

create table if not exists org_members (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner', 'admin', 'member', 'viewer')),
  invited_at timestamptz default now(),
  joined_at timestamptz,
  unique (org_id, user_id)
);

create table if not exists org_invites (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  email text not null,
  role text not null check (role in ('owner', 'admin', 'member', 'viewer')),
  token text unique not null,
  expires_at timestamptz not null,
  accepted_at timestamptz
);

alter table organizations enable row level security;
alter table org_members enable row level security;
alter table org_invites enable row level security;

create or replace function get_org_role(target_org_id uuid)
returns text
language sql
security definer
stable
set search_path = public
as $$
  select role
  from org_members
  where user_id = auth.uid() and org_id = target_org_id
  limit 1
$$;

drop policy if exists org_select on organizations;
create policy org_select on organizations
  for select using (
    id in (
      select org_id from org_members where user_id = auth.uid()
    )
  );

drop policy if exists org_update on organizations;
create policy org_update on organizations
  for update using (
    get_org_role(id) = any(array['owner', 'admin'])
  );

drop policy if exists members_select on org_members;
create policy members_select on org_members
  for select using (
    user_id = auth.uid()
  );

drop policy if exists members_insert on org_members;
create policy members_insert on org_members
  for insert with check (
    user_id = auth.uid()
  );

drop policy if exists members_delete on org_members;
create policy members_delete on org_members
  for delete using (
    user_id = auth.uid()
  );

drop policy if exists invites_select on org_invites;
create policy invites_select on org_invites
  for select using (
    get_org_role(org_id) = any(array['owner', 'admin'])
  );

drop policy if exists invites_insert on org_invites;
create policy invites_insert on org_invites
  for insert with check (
    get_org_role(org_id) = any(array['owner', 'admin'])
  );

create or replace function add_org_creator()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    return new;
  end if;

  insert into org_members (org_id, user_id, role, joined_at)
  values (new.id, auth.uid(), 'owner', now())
  on conflict (org_id, user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_org_created on organizations;
create trigger on_org_created
  after insert on organizations
  for each row execute function add_org_creator();


-- ════════════════════════════════════════════════════════════
-- 20260329133000_org_insert_policy.sql
-- ════════════════════════════════════════════════════════════

drop policy if exists org_insert on organizations;

create policy org_insert on organizations
  for insert with check (
    auth.uid() is not null
  );


-- ════════════════════════════════════════════════════════════
-- 20260329143000_secure_invites.sql
-- ════════════════════════════════════════════════════════════

alter table org_invites add column if not exists token_hash text;

update org_invites
set token_hash = encode(digest(token, 'sha256'), 'hex')
where token_hash is null and token is not null;

create unique index if not exists org_invites_token_hash_key on org_invites(token_hash);

do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'org_invites'
      and column_name = 'token'
  ) then
    alter table org_invites drop column token;
  end if;
end $$;


-- ════════════════════════════════════════════════════════════
-- 20260329161000_stripe_webhook_idempotency.sql
-- ════════════════════════════════════════════════════════════

create table if not exists stripe_webhook_events (
  id uuid primary key default gen_random_uuid(),
  event_id text not null unique,
  created_at timestamptz not null default now()
);

alter table stripe_webhook_events enable row level security;

-- Service-role writes from backend only; regular users have no policies.


-- ════════════════════════════════════════════════════════════
-- 20260329170000_projects_and_storage.sql
-- ════════════════════════════════════════════════════════════

-- Projects table
create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  name text not null,
  slug text not null,
  description text,
  created_by uuid not null references auth.users(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (org_id, slug)
);

-- Storage usage tracking table (per org, aggregated)
create table if not exists org_storage_usage (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null unique references organizations(id) on delete cascade,
  total_size_bytes bigint not null default 0,
  file_count int not null default 0,
  updated_at timestamptz default now()
);

-- Enable RLS
alter table projects enable row level security;
alter table org_storage_usage enable row level security;

-- Projects RLS policies
drop policy if exists projects_select on projects;
create policy projects_select on projects
  for select using (
    org_id in (
      select org_id from org_members where user_id = auth.uid()
    )
  );

drop policy if exists projects_insert on projects;
create policy projects_insert on projects
  for insert with check (
    get_org_role(org_id) = any(array['owner', 'admin', 'member'])
  );

drop policy if exists projects_update on projects;
create policy projects_update on projects
  for update using (
    org_id in (
      select org_id from org_members where user_id = auth.uid()
    )
  );

drop policy if exists projects_delete on projects;
create policy projects_delete on projects
  for delete using (
    get_org_role(org_id) = any(array['owner', 'admin'])
  );

-- Storage usage RLS policies
drop policy if exists storage_usage_select on org_storage_usage;
create policy storage_usage_select on org_storage_usage
  for select using (
    org_id in (
      select org_id from org_members where user_id = auth.uid()
    )
  );

drop policy if exists storage_usage_update on org_storage_usage;
create policy storage_usage_update on org_storage_usage
  for update using (
    get_org_role(org_id) = any(array['owner', 'admin', 'member'])
  );

