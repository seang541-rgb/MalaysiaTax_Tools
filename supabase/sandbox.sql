-- Preview billing only. No changes to auth triggers or production objects.
create table public.sandbox_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  stripe_customer_id text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.sandbox_credit_balances (
  user_id uuid primary key references auth.users(id) on delete cascade,
  balance integer not null default 0 check (balance >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.sandbox_credit_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount integer not null,
  kind text not null check (kind in ('purchase', 'usage', 'refund', 'adjustment')),
  feature text,
  description text,
  stripe_session_id text,
  stripe_event_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create unique index if not exists sandbox_credit_transactions_stripe_session_id_key
  on public.sandbox_credit_transactions (stripe_session_id)
  where stripe_session_id is not null;

create unique index if not exists sandbox_credit_transactions_signup_bonus_key
  on public.sandbox_credit_transactions (user_id, feature)
  where kind = 'adjustment' and feature = 'signup_bonus';

create table public.sandbox_usage_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  feature text not null,
  credits_charged integer not null default 0,
  status text not null check (status in ('success', 'blocked', 'failed')),
  error_code text,
  request_summary jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.sandbox_stripe_events (
  id text primary key,
  type text not null,
  processed_at timestamptz not null default now(),
  payload jsonb not null
);

alter table public.sandbox_credit_balances add column if not exists trials_remaining integer
  not null default 5 check (trials_remaining between 0 and 5);
alter table public.sandbox_usage_logs add column if not exists used_trial boolean not null default false;

alter table public.sandbox_profiles enable row level security;
revoke all on public.sandbox_profiles from public, anon, authenticated;
grant select,insert,update on public.sandbox_profiles to service_role;
alter table public.sandbox_credit_balances enable row level security;
revoke all on public.sandbox_credit_balances from public, anon, authenticated;
grant select,insert,update on public.sandbox_credit_balances to service_role;
alter table public.sandbox_credit_transactions enable row level security;
revoke all on public.sandbox_credit_transactions from public, anon, authenticated;
grant select,insert,update on public.sandbox_credit_transactions to service_role;
alter table public.sandbox_usage_logs enable row level security;
revoke all on public.sandbox_usage_logs from public, anon, authenticated;
grant select,insert,update on public.sandbox_usage_logs to service_role;
alter table public.sandbox_stripe_events enable row level security;
revoke all on public.sandbox_stripe_events from public, anon, authenticated;
grant select,insert,update on public.sandbox_stripe_events to service_role;
grant select on public.sandbox_credit_transactions to authenticated;
create policy sandbox_own_transactions on public.sandbox_credit_transactions for select to authenticated using (user_id=auth.uid());
create function public.sandbox_grant_credits(
  p_user_id uuid,
  p_amount integer,
  p_stripe_session_id text,
  p_stripe_event_id text,
  p_metadata jsonb default '{}'::jsonb
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_balance integer;
begin
  if p_amount <= 0 then
    raise exception 'credit grant amount must be positive';
  end if;

  insert into public.sandbox_credit_balances (user_id, balance)
  values (p_user_id, 0)
  on conflict (user_id) do nothing;

  -- Serialize concurrent deliveries before checking the session receipt.
  perform 1 from public.sandbox_credit_balances where user_id = p_user_id for update;

  if exists (
    select 1
    from public.sandbox_credit_transactions
    where stripe_session_id = p_stripe_session_id
  ) then
    select balance into v_balance
    from public.sandbox_credit_balances
    where user_id = p_user_id;

    return v_balance;
  end if;

  update public.sandbox_credit_balances
  set balance = balance + p_amount
  where user_id = p_user_id
  returning balance into v_balance;

  insert into public.sandbox_credit_transactions (
    user_id,
    amount,
    kind,
    description,
    stripe_session_id,
    stripe_event_id,
    metadata
  )
  values (
    p_user_id,
    p_amount,
    'purchase',
    'Stripe credit pack purchase',
    p_stripe_session_id,
    p_stripe_event_id,
    p_metadata
  );

  return v_balance;
end;
$$;

-- Lock the wallet before choosing a source. A trial never consumes paid credits.
create function public.sandbox_use_feature(p_user_id uuid, p_feature text, p_amount integer, p_trial_only boolean default false)
returns table(success boolean,balance integer,required integer,trials_remaining integer,
              used_trial boolean,charge_id uuid)
language plpgsql security definer set search_path = public as $$
declare
  wallet public.sandbox_credit_balances%rowtype;
  trial boolean;
  cost integer;
  receipt uuid;
begin
  if p_amount is null or p_amount <= 0 then raise exception 'Invalid price'; end if;
  insert into public.sandbox_credit_balances(user_id) values(p_user_id) on conflict do nothing;
  select * into strict wallet from public.sandbox_credit_balances b where b.user_id=p_user_id for update;
  trial := wallet.trials_remaining > 0;
  cost := case when trial then 0 else p_amount end;
  if (p_trial_only and not trial) or wallet.balance < cost then
    return query select false,wallet.balance,p_amount,0,false,null::uuid;
    return;
  end if;
  update public.sandbox_credit_balances b set balance=b.balance-cost,
    trials_remaining=b.trials_remaining-trial::int
    where b.user_id=p_user_id returning b.* into wallet;
  insert into public.sandbox_usage_logs(user_id,feature,credits_charged,status,used_trial)
    values(p_user_id,p_feature,cost,'success',trial) returning id into receipt;
  if not trial then
    insert into public.sandbox_credit_transactions(user_id,amount,kind,feature,metadata)
      values(p_user_id,-cost,'usage',p_feature,jsonb_build_object('receipt',receipt));
  end if;
  return query select true,wallet.balance,p_amount,wallet.trials_remaining,trial,receipt;
end;
$$;

-- The receipt identifies the original debit. Repeating a reversal cannot mint credits.
create function public.sandbox_reverse_feature(p_user_id uuid,p_charge_id uuid,p_error_code text)
returns integer language plpgsql security definer set search_path = public as $$
declare
  entry public.sandbox_usage_logs%rowtype;
  remaining integer;
begin
  select balance into strict remaining from public.sandbox_credit_balances where user_id=p_user_id for update;
  update public.sandbox_usage_logs set status='failed',error_code=p_error_code
    where id=p_charge_id and user_id=p_user_id and status='success' returning * into entry;
  if not found then return remaining; end if;
  update public.sandbox_credit_balances set balance=balance+entry.credits_charged,
    trials_remaining=trials_remaining+entry.used_trial::int
    where user_id=p_user_id returning balance into remaining;
  if not entry.used_trial then
    insert into public.sandbox_credit_transactions(user_id,amount,kind,feature,metadata)
      values(p_user_id,entry.credits_charged,'refund',entry.feature,jsonb_build_object('receipt',entry.id));
  end if;
  return remaining;
end;
$$;
revoke execute on function public.sandbox_use_feature(uuid,text,integer,boolean), public.sandbox_reverse_feature(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.sandbox_use_feature(uuid,text,integer,boolean), public.sandbox_reverse_feature(uuid,uuid,text) to service_role;
revoke execute on function public.sandbox_grant_credits(uuid,integer,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.sandbox_grant_credits(uuid,integer,text,text,jsonb) to service_role;
