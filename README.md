# Today's Three

Your Big 3 for the day, a simple to-do list, and a habit tracker.
This folder is a home-screen web app. It runs on GitHub Pages and saves your data on your phone.

## Put it online (about 10 minutes, free)

1. Sign in at github.com (or create a free account).
2. Tap **+** → **New repository**. Name it `todays-three`, choose **Public**, tick **Add a README file**, then **Create repository**.
3. In the new repository tap **Add file** → **Upload files**, and choose every file from this folder:
   `index.html`, `manifest.webmanifest`, `sw.js`, `icon-180.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`.
   Tap **Commit changes**.
4. Go to **Settings** → **Pages**. Under **Build and deployment**, set **Source** to **Deploy from a branch**, branch **main**, folder **/ (root)**, and tap **Save**.
5. Wait a minute or two. Your app will be at `https://YOUR-USERNAME.github.io/todays-three/`.

## Put it on your iPhone

1. Open that address in **Safari**.
2. Tap **Share** → **Add to Home Screen** → **Add**.
3. Open it from the new **Big 3** icon. It opens full screen and works offline.

## Bring your data over from the Claude version

1. In the Claude version, tap the **settings** icon (top right) → **Copy backup**.
2. In the home-screen app, tap **settings** → paste into the box → **Restore** → tap again to confirm.

## Turn on reminders (notifications)

You do this once. It takes about 5 minutes.

1. In GitHub, open this repository's **Settings → Secrets and variables → Actions** and tap **New repository secret**.
   Name it `VAPID_PRIVATE_KEY` and paste the private key Claude gave you.
2. On your iPhone, open Today's Three from its **home-screen icon**, then tap **settings** → **Turn on notifications** → **Allow**.
3. Pick your times, tap **Copy reminder code**, and add a second secret named `PUSH_CONFIG` with that code.
4. To check it works: go to the **Actions** tab → **Reminders** → **Run workflow**. A test notification should arrive within a minute.

If you change your reminder times later, copy the new code and replace the `PUSH_CONFIG` secret.
Reminders come from a scheduled GitHub job that runs every 15 minutes, so they can arrive up to about 15 minutes after the time you picked.
GitHub pauses scheduled jobs after 60 days with no changes to the repository. It emails you first, and one click on **Enable workflow** turns it back on.

## Good to know

- Your tasks and habits are saved on the phone, not on GitHub. The repository only holds the app itself.
- Deleting the home-screen icon deletes its data, so tap **Copy backup** or **Save backup file** now and then.
- To update the app later, upload the new `index.html` and change `VERSION` in `sw.js` (for example to `tt-v2`), so phones fetch the new version.
