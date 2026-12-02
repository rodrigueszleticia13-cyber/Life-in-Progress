# Life in Progress — setup after upload

## 1. Publish the site and install it as an app

Upload **all files and folders in this package** to the same directory in your GitHub Pages repository. Keep `index.html`, `manifest.webmanifest`, `sw.js`, both PNG icons, and the `supabase/` folder in their relative locations. Commit and wait for GitHub Pages to publish.

On a supported browser, use the browser's **Install app / Add to Home Screen** option. The PWA shell is cached for offline opening; private data still needs a network connection to sync with Supabase. Supabase and Google API responses are deliberately not cached.

## 2. Connect Google Calendar directly (no Claude dependency)

1. Open Google Cloud Console and create/select a project.
2. Enable **Google Calendar API**.
3. Configure the OAuth consent screen. Add your Google account as a test user if the app remains in testing mode.
4. Create an OAuth Client ID of type **Web application**.
5. Add your exact GitHub Pages origin under **Authorized JavaScript origins**, for example `https://YOUR-USERNAME.github.io`. If you use a custom domain, add that origin too. This token flow does not need an authorized redirect URI.
6. Copy the OAuth Client ID and paste it into `GOOGLE_CLIENT_ID` near the top of `index.html`.
7. Publish again, open Agenda & Study, choose **Connect Google Calendar**, authorize, then choose the calendar to use.

The app requests read access to calendars and permission to create/update/delete calendar events. The access token stays in memory and is not saved in localStorage. You may need to reconnect after refreshing the page.

## 3. Enable private file uploads for Study Library

Run `supabase/storage-setup.sql` in the Supabase SQL Editor. This creates private buckets and per-user policies for the `lip-media` bucket. The Study Library then accepts PDFs, slide decks, presentations and documents up to 25 MB, or links to Google Drive / OneDrive.

Uploaded files are stored under the signed-in user's folder and opened through a signed URL. The signed URL currently lasts one year and is refreshed when you open the site. In Me → Becoming → Data & backups, use **Move old photos to Storage** after configuring the bucket to migrate existing embedded pictures safely. It updates each record only after that image uploads successfully; keep a backup first.

## 4. Configure daily automatic backups

This package includes the Supabase Edge Function at `supabase/functions/backup-user-data/index.ts`. It creates a private JSON snapshot for every auth user, including their `data/users/<id>/...` records and the shared progress records, in the `lip-backups` bucket.

Deploy the functions from your Supabase project using the Supabase CLI. These endpoints validate their own authorization: the backup endpoint checks the service-role secret, and the restore endpoint validates the signed-in user's access token.

```bash
supabase functions deploy backup-user-data --no-verify-jwt
supabase functions deploy restore-user-data --no-verify-jwt
```

The function needs the standard `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` secrets. Supabase provides these to Edge Functions when deployed in the same project. It snapshots each user's `docs` rows and mirrors their private `lip-media` files into `lip-backups`. JSON snapshots older than 90 days are pruned; media copies are retained. The scheduled invocation must send `Authorization: Bearer <service-role-key>`; do not put this key in `index.html`, GitHub, or a public repository.

In Supabase Dashboard, create a daily scheduled invocation for `backup-user-data` (for example, every day at 03:00 UTC) and configure its Authorization header with the service-role key in the scheduler's secret configuration. If your project does not expose scheduled Edge Function invocation, run `supabase/backup-schedule.sql` after replacing its two placeholders. Never expose the service-role key in browser code or commit it to GitHub.

In Me → Becoming → Data & backups, **Restore cloud backup** asks for the snapshot date and restores that user's records plus private media. It upserts records from the snapshot but deliberately does not delete records created after that date. You can also download a daily JSON snapshot from the private `lip-backups` bucket and use the regular **Restore backup** control; the JSON is formatted for the site's importer. Keep a separate JSON export on another device too.

## 5. Data separation

The app continues to keep the shared progress view limited to the existing `shared/` records (`body`, `weights`, `gym`, `water`). Study, Culture, diary, memories, wishlist and the new personal sections remain under the signed-in user's `data/users/<id>/...` path. The diary remains encrypted in the browser before it is saved.

## Important

This update does not delete or migrate your existing database records. New records use additional document/collection names in the same `docs` table. Before publishing, keep a copy of your previous `index.html` and download a JSON backup from the site once the new version is live.
