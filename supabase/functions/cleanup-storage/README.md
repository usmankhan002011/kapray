# cleanup-storage

Deletes queued Supabase Storage objects from `public.storage_delete_queue`.

## Required secret

Only POST requests are accepted. With no dedicated cleanup secret, the function requires the server service-role JWT in the Authorization header. Never call this job from the mobile app. The built-in service role is used for storage access unless overridden using a server secret.

```bash
supabase secrets set KAPRAY_SUPABASE_SECRET_KEY=...
```

For a scheduled job, configure a dedicated secret in the function environment and store the same value in Vault.

```bash
supabase secrets set CLEANUP_STORAGE_SECRET=...
```

When configured, the x-cleanup-secret header is mandatory, alongside a valid gateway JWT. Query-string secrets are rejected.

## Suggested schedule

Run every 5 minutes with Supabase Cron + pg_net after storing the project URL,
legacy anon JWT, and cleanup secret in Supabase Vault.

```sql
select cron.schedule(
  'cleanup-storage-every-5-minutes',
  '*/5 * * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url')
      || '/functions/v1/cleanup-storage',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer '
        || (select decrypted_secret from vault.decrypted_secrets where name = 'anon_jwt'),
      'x-cleanup-secret',
        coalesce(
          (select decrypted_secret from vault.decrypted_secrets where name = 'cleanup_storage_secret'),
          ''
        )
    ),
    body := '{}'::jsonb
  );
  $$
);
```
