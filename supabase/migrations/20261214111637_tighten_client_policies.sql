-- Resolve both identity checks once per statement.
alter policy register_shop on public.vendor with check (
  auth_user_id = (select auth.uid()) and owner_user_id = auth_user_id
  and status in ('draft','pending')
  and not coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false)
);

-- Queue entries cause permanent object removal. Keep the client ban in force
-- even if a future migration grants table access or adds a permissive policy.
create policy no_client_cleanup on public.storage_delete_queue
  as restrictive for all to anon, authenticated using (false) with check (false);
