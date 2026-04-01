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
