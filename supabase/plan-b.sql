-- Apply once after billing-credits.sql. Safe to rerun. Existing balances stay intact.
begin;
alter table public.credit_balances add column if not exists trials_remaining integer
  not null default 0 check (trials_remaining between 0 and 5);
alter table public.usage_logs add column if not exists used_trial boolean not null default false;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id,email) values(new.id,new.email)
    on conflict(id) do update set email = excluded.email;
  insert into public.credit_balances(user_id,balance,trials_remaining) values(new.id,0,5)
    on conflict(user_id) do nothing;
  return new;
end;
$$;

-- Lock the wallet before choosing a source. A trial never consumes paid credits.
create or replace function public.use_feature(p_user_id uuid, p_feature text, p_amount integer, p_trial_only boolean default false)
returns table(success boolean,balance integer,required integer,trials_remaining integer,
              used_trial boolean,charge_id uuid)
language plpgsql security definer set search_path = public as $$
declare
  wallet public.credit_balances%rowtype;
  trial boolean;
  cost integer;
  receipt uuid;
begin
  if p_amount is null or p_amount <= 0 then raise exception 'Invalid price'; end if;
  select * into strict wallet from public.credit_balances b where b.user_id=p_user_id for update;
  trial := wallet.trials_remaining > 0;
  cost := case when trial then 0 else p_amount end;
  if (p_trial_only and not trial) or wallet.balance < cost then
    return query select false,wallet.balance,p_amount,0,false,null::uuid;
    return;
  end if;
  update public.credit_balances b set balance=b.balance-cost,
    trials_remaining=b.trials_remaining-trial::int
    where b.user_id=p_user_id returning b.* into wallet;
  insert into public.usage_logs(user_id,feature,credits_charged,status,used_trial)
    values(p_user_id,p_feature,cost,'success',trial) returning id into receipt;
  if not trial then
    insert into public.credit_transactions(user_id,amount,kind,feature,metadata)
      values(p_user_id,-cost,'usage',p_feature,jsonb_build_object('receipt',receipt));
  end if;
  return query select true,wallet.balance,p_amount,wallet.trials_remaining,trial,receipt;
end;
$$;

-- The receipt identifies the original debit. Repeating a reversal cannot mint credits.
create or replace function public.reverse_feature(p_user_id uuid,p_charge_id uuid,p_error_code text)
returns integer language plpgsql security definer set search_path = public as $$
declare
  entry public.usage_logs%rowtype;
  remaining integer;
begin
  select balance into strict remaining from public.credit_balances where user_id=p_user_id for update;
  update public.usage_logs set status='failed',error_code=p_error_code
    where id=p_charge_id and user_id=p_user_id and status='success' returning * into entry;
  if not found then return remaining; end if;
  update public.credit_balances set balance=balance+entry.credits_charged,
    trials_remaining=trials_remaining+entry.used_trial::int
    where user_id=p_user_id returning balance into remaining;
  if not entry.used_trial then
    insert into public.credit_transactions(user_id,amount,kind,feature,metadata)
      values(p_user_id,entry.credits_charged,'refund',entry.feature,jsonb_build_object('receipt',entry.id));
  end if;
  return remaining;
end;
$$;
revoke execute on function public.use_feature(uuid,text,integer,boolean), public.reverse_feature(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.use_feature(uuid,text,integer,boolean), public.reverse_feature(uuid,uuid,text) to service_role;
commit;
