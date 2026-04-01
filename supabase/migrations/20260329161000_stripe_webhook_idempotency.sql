create table if not exists stripe_webhook_events (
  id uuid primary key default gen_random_uuid(),
  event_id text not null unique,
  created_at timestamptz not null default now()
);

alter table stripe_webhook_events enable row level security;

-- Service-role writes from backend only; regular users have no policies.
