# Gym Tracker

Offline-first workout, nutrition, recovery and body-measurement journal. The app stores the device journal in localStorage and supports JSON backups.

## Installation

Host the code on GitHub Pages or another HTTPS static host. Open the site in Safari on iPhone, then use Share → Add to Home Screen. The service worker keeps the app available offline.

## Supabase nutrition sync

Select **Connect cloud** on your personal device and sign in to your existing Supabase account. The browser SDK remembers the session and refreshes tokens automatically. The app checks for new nutrition logs on startup, return to foreground, and periodically while open. The app uses only a publishable key and the authenticated owner-only read policy. Imported entries and their IDs stay on the device; signing out does not erase local history. Sync is one-way and never overwrites local edits; workouts and other journal entries remain local. The GitHub inbox below is a legacy manual fallback. No GitHub-to-Supabase deployment integration is required.

## Private nutrition inbox (legacy fallback)

ChatGPT-generated entries are stored separately in the private repository `LordFinger/workoutapp-data`, as `nutrition/YYYY-MM-DD.json`. No personal nutrition data should be committed to this public source repository.

Create a fine-grained GitHub personal access token for **only** the data repository, granting Contents: Read-only. In the app, open Nutrition → Import from ChatGPT → Download from private GitHub. Enter the token directly into the app and select the journal date. Review and save the desired entries. The token remains in memory only, is sent only to GitHub's HTTPS API, and can be forgotten in the inbox dialog. Re-enter it after restarting the app. Never commit or share it.

The inbox is one-way: entries are downloaded and reviewed before adding them to the local journal. Existing records are not replaced. The app does not upload local training, measurement, or food history to GitHub automatically.

See [GitHub's fine-grained personal access token documentation](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens).

## Backups and updates

Export a JSON backup from Settings periodically and before removing the home-screen app. Importing a backup replaces the local journal after confirmation. Bump the cache version in `sw.js` after modifying the offline assets.
