Life in Progress — updated site bundle

Main file: index.html
PWA files: manifest.webmanifest, sw.js, icon-192.png, icon-512.png
Configuration guide: SETUP.md
Supabase Storage policies: supabase/storage-setup.sql
Daily backup function: supabase/functions/backup-user-data/index.ts
Cloud restore function: supabase/functions/restore-user-data/index.ts
Optional daily schedule SQL: supabase/backup-schedule.sql

Upload all files/folders to the same GitHub Pages directory. Before publishing, save your old index.html and download a backup from the current site. Follow SETUP.md to configure Google Calendar OAuth, private file storage, and daily cloud backups. Do not put a Supabase service-role key in the HTML or GitHub.
