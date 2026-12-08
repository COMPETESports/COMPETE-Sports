-- 034 · Claim history outlives the account (Tom, 7 Dec 2026)
--
-- Until now a claim was deleted along with the account that sent it
-- (on delete cascade), so deleting a page manager's account wiped them
-- from "Who claimed this page" on the organization's record. Tom's rule
-- is that claim history stays permanently.
--
-- After this, deleting an account keeps its claims: the name, role, email
-- and cell the person typed on the claim stay with the organization, and
-- only the link to the (now gone) account is cleared. The app also records
-- "manager removed" and withdraws any open claim before it deletes.
--
-- Nothing else about the claims table changes. Safe to run more than once.

-- If the claims table is busy, give up after 5 seconds rather than make
-- the live site wait. If it says "lock timeout", click Run again.
set lock_timeout = '5s';

alter table organizer_claims alter column account_id drop not null;

-- Replace the account link, whatever Postgres named it, with one that
-- clears itself instead of deleting the claim.
do $$
declare fk text;
begin
  for fk in
    select con.conname
      from pg_constraint con
      join pg_attribute att
        on att.attrelid = con.conrelid and att.attnum = any (con.conkey)
     where con.conrelid = 'organizer_claims'::regclass
       and con.contype = 'f'
       and con.confrelid = 'accounts'::regclass
       and att.attname = 'account_id'
  loop
    execute format('alter table organizer_claims drop constraint %I', fk);
  end loop;
end $$;

alter table organizer_claims
  add constraint organizer_claims_account_id_fkey
  foreign key (account_id) references accounts(id) on delete set null;
