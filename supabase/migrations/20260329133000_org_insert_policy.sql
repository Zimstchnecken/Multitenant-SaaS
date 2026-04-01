drop policy if exists org_insert on organizations;

create policy org_insert on organizations
  for insert with check (
    auth.uid() is not null
  );
