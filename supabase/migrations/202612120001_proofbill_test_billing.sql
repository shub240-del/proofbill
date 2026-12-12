begin;

create table public.proofbill_workspaces (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.proofbill_platform_billing (
  workspace_id uuid primary key references public.proofbill_workspaces(id) on delete cascade,
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  status text check (status in ('incomplete','incomplete_expired','trialing','active','past_due','canceled','unpaid','paused')),
  observed_at timestamptz,
  checkout_generation uuid,
  checkout_expires_at timestamptz
);

create table public.proofbill_platform_stripe_events (
  stripe_event_id text primary key,
  received_at timestamptz not null default now()
);

alter table public.proofbill_workspaces enable row level security;
alter table public.proofbill_platform_billing enable row level security;
alter table public.proofbill_platform_stripe_events enable row level security;
revoke all on public.proofbill_workspaces, public.proofbill_platform_billing,
  public.proofbill_platform_stripe_events from public, anon, authenticated;
grant select on public.proofbill_workspaces, public.proofbill_platform_billing to authenticated;
grant select, insert, update on public.proofbill_platform_billing to service_role;

create policy proofbill_workspace_owner_read on public.proofbill_workspaces
  for select to authenticated using (owner_id = (select auth.uid()));
create policy proofbill_billing_owner_read on public.proofbill_platform_billing
  for select to authenticated using (exists (
    select 1 from public.proofbill_workspaces w
    where w.id = workspace_id and w.owner_id = (select auth.uid())
  ));

create function public.proofbill_get_or_create_workspace() returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  owner uuid := auth.uid();
  workspace uuid;
begin
  if owner is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  insert into public.proofbill_workspaces(owner_id) values (owner)
    on conflict (owner_id) do nothing;
  select id into strict workspace from public.proofbill_workspaces where owner_id = owner;
  insert into public.proofbill_platform_billing(workspace_id) values (workspace)
    on conflict (workspace_id) do nothing;
  return workspace;
end;
$$;

create function public.proofbill_claim_checkout(workspace uuid) returns table (generation uuid, expires_at timestamptz)
language plpgsql security definer set search_path = '' as $$
begin
  update public.proofbill_platform_billing as b
    set checkout_generation = case when b.checkout_expires_at > now()
          then b.checkout_generation else gen_random_uuid() end,
        checkout_expires_at = case when b.checkout_expires_at > now()
          then b.checkout_expires_at else date_trunc('second', now()) + interval '2 hours' end
    where b.workspace_id = workspace and b.stripe_customer_id is not null
    returning b.checkout_generation, b.checkout_expires_at into generation, expires_at;
  if found then return next; end if;
end;
$$;

create function public.proofbill_record_platform_event(
  event_id text, customer_id text, subscription_id text, subscription_status text, fetched_at timestamptz
) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.proofbill_platform_billing b where b.stripe_customer_id = customer_id)
    then return false; end if;
  insert into public.proofbill_platform_stripe_events(stripe_event_id) values (event_id)
    on conflict do nothing;
  if not found then return false; end if;
  update public.proofbill_platform_billing as b
    set stripe_subscription_id = subscription_id, status = subscription_status, observed_at = fetched_at
    where b.stripe_customer_id = customer_id
      and (b.observed_at is null or b.observed_at < fetched_at)
      and (b.stripe_subscription_id is null or b.stripe_subscription_id = subscription_id
        or b.status in ('canceled', 'incomplete_expired'));
  return found;
end;
$$;

revoke all on function public.proofbill_get_or_create_workspace() from public, anon, authenticated;
grant execute on function public.proofbill_get_or_create_workspace() to authenticated;
revoke all on function public.proofbill_claim_checkout(uuid) from public, anon, authenticated;
grant execute on function public.proofbill_claim_checkout(uuid) to service_role;
revoke all on function public.proofbill_record_platform_event(text,text,text,text,timestamptz) from public, anon, authenticated;
grant execute on function public.proofbill_record_platform_event(text,text,text,text,timestamptz) to service_role;

-- Document ingestion is a separate feature. Provision a private bucket with no client policies.
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('proofbill-contracts', 'proofbill-contracts', false, 10485760, array['application/pdf'])
on conflict (id) do nothing;

do $$
begin
  if exists (select 1 from storage.buckets where id = 'proofbill-contracts' and public)
    then raise exception 'Expected a private ProofBill contracts bucket'; end if;
end;
$$;

commit;
