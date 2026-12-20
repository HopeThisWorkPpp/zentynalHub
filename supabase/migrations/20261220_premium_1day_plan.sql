-- Allow the new 1-day Premium plan.
do $$
declare c text;
begin
  for c in select conname from pg_constraint where conrelid = 'public.zent_premium_keys'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%plan%'
  loop
    execute format('alter table public.zent_premium_keys drop constraint %I', c);
  end loop;
end $$;
alter table public.zent_premium_keys add constraint zent_premium_keys_plan_check check (plan in ('1day','1week','1month','lifetime'));
