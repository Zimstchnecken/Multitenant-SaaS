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
