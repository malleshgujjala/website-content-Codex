# Daily Tracker (Now)

A lightweight, mobile-first time tracker with a single-tap “Now” screen, a simple Today summary, and Settings for managing activities.

## Run locally

Open `index.html` directly or serve the folder:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## Data storage

Data is stored in `localStorage`:
- Activities: `daily-tracker-activities`
- Time entries: `daily-tracker-entries`

Each entry stores: `id`, `date`, `startTime`, `endTime`, `activityId`.

## Export CSV

Go to **Settings → Export CSV** to download your data.
