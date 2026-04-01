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
    org_id in (
      select org_id from org_members where user_id = auth.uid()
    )
  );

drop policy if exists members_insert on org_members;
create policy members_insert on org_members
  for insert with check (
    get_org_role(org_id) = any(array['owner', 'admin'])
  );

drop policy if exists members_delete on org_members;
create policy members_delete on org_members
  for delete using (
    user_id = auth.uid() or get_org_role(org_id) = any(array['owner', 'admin'])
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
