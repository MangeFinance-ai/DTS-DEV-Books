-- PATTERN TO COPY: multi-tenant RLS test. Self-contained, runs in a transaction, leaves nothing behind.
-- Proves: members read only their organization's rows; cross-tenant READ, INSERT and UPDATE are denied;
-- identity comes from the session (auth.uid()), never from an argument.
begin;
create schema example_tenant;
create table example_tenant.membership (organization_id uuid not null, user_id uuid not null, primary key (organization_id, user_id));
create table example_tenant.invoice (id uuid primary key default gen_random_uuid(), organization_id uuid not null, legal_entity_id uuid, country_code text not null check (country_code in ('US','IN')), total numeric(14,2) not null);
alter table example_tenant.invoice enable row level security;
create policy invoice_read  on example_tenant.invoice for select to authenticated using (exists (select 1 from example_tenant.membership m where m.organization_id = invoice.organization_id and m.user_id = auth.uid()));
create policy invoice_write on example_tenant.invoice for insert to authenticated with check (exists (select 1 from example_tenant.membership m where m.organization_id = invoice.organization_id and m.user_id = auth.uid()));
create policy invoice_upd   on example_tenant.invoice for update to authenticated using (exists (select 1 from example_tenant.membership m where m.organization_id = invoice.organization_id and m.user_id = auth.uid()));
grant usage on schema example_tenant to authenticated;
grant select, insert, update on example_tenant.invoice to authenticated;
grant select on example_tenant.membership to authenticated;

-- synthetic data (superuser, bypasses RLS)
insert into example_tenant.membership values ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000c1'), ('00000000-0000-4000-8000-0000000000b2', '00000000-0000-4000-8000-0000000000d2');
insert into example_tenant.invoice (organization_id, country_code, total) values ('00000000-0000-4000-8000-0000000000a1', 'US', 100), ('00000000-0000-4000-8000-0000000000b2', 'IN', 200);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-0000000000c1', true);
do $$ declare n int; begin
  select count(*) into n from example_tenant.invoice;
  if n <> 1 then raise exception 'FAIL read: user in org A sees % rows, expected 1', n; end if;
  begin
    insert into example_tenant.invoice (organization_id, country_code, total) values ('00000000-0000-4000-8000-0000000000b2', 'IN', 1);
    raise exception 'FAIL write: cross-tenant insert was allowed';
  exception when insufficient_privilege then null; when others then if sqlerrm like 'FAIL%' then raise; end if; end;
  update example_tenant.invoice set total = 0 where organization_id = '00000000-0000-4000-8000-0000000000b2';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL update: cross-tenant update touched % rows', n; end if;
end $$;
select set_config('request.jwt.claim.sub', '', true);
do $$ declare n int; begin
  select count(*) into n from example_tenant.invoice;
  if n <> 0 then raise exception 'FAIL anonymous: no session must see 0 rows, saw %', n; end if;
end $$;
rollback;
