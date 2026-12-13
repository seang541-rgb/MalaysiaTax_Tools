-- Run on an isolated test database after billing-credits.sql and plan-b.sql.
begin;
do $$
declare
  u uuid := gen_random_uuid();
  r record;
  n integer;
begin
  insert into auth.users(id,email) values(u,u::text || '@example.invalid');
  for n in reverse 4..0 loop
    select * into r from public.use_feature(u,'batch_pcb_run',5,true);
    assert r.success and r.used_trial and r.trials_remaining=n and r.balance=0;
  end loop;
  perform public.reverse_feature(u,r.charge_id,'FAILED');
  perform public.reverse_feature(u,r.charge_id,'FAILED');
  select * into r from public.use_feature(u,'ai_tax_question',1);
  assert r.success and r.used_trial and r.trials_remaining=0;
  select * into r from public.use_feature(u,'joint_assessment',2);
  assert not r.success;
  update public.credit_balances set balance=10 where user_id=u;
  select * into r from public.use_feature(u,'batch_pcb_run',5,true);
  assert not r.success and r.balance=10;
  select * into r from public.use_feature(u,'batch_pcb_run',5);
  assert r.success and not r.used_trial and r.balance=5;
  perform public.reverse_feature(u,r.charge_id,'FAILED');
  perform public.reverse_feature(u,r.charge_id,'FAILED');
  assert (select balance=10 and trials_remaining=0 from public.credit_balances where user_id=u);
end $$;
rollback;
