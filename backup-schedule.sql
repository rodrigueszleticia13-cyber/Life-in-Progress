-- OPTIONAL: schedule the daily Edge Function with Supabase Cron + Vault + pg_net.
-- First replace the two placeholders and run this in Supabase SQL Editor.
-- Do NOT put the service-role key in index.html, GitHub, or any public file.

create extension if not exists supabase_vault with schema vault;
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

select vault.create_secret('https://YOUR-PROJECT-REF.supabase.co', 'lip_project_url');
select vault.create_secret('YOUR_SERVICE_ROLE_KEY', 'lip_service_role_key');

select cron.schedule(
  'life-in-progress-daily-backup',
  '0 3 * * *',
  $$
    select net.http_post(
      url := (select decrypted_secret from vault.decrypted_secrets where name = 'lip_project_url') || '/functions/v1/backup-user-data',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'lip_service_role_key')
      ),
      body := '{}'::jsonb
    );
  $$
);

-- To inspect scheduled jobs:
-- select * from cron.job;
-- To remove the job:
-- select cron.unschedule('life-in-progress-daily-backup');
