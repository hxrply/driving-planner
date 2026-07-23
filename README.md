# Driving Test Planner

A small, **private, on-device** planner for finding an earlier UK practical
driving test date.

It does **not** log in to, scrape, or automate the DVSA booking system — that
would break their terms of use and put your booking at risk. Instead it keeps
your details and a check log in your browser (`localStorage` only, nothing is
uploaded) and gives you a one-click jump to the **official** GOV.UK service,
where you find and book earlier dates yourself.

## Features

- Store your name, licence number, booking reference and current test date —
  all local to your browser, ready to copy into the official form.
- Track preferred test centres, an acceptable date range, and which days work.
- One-click link to the official DVSA "change your driving test" service, plus
  tips on when cancellations tend to be released.
- A check log so you can see your own pattern and progress.
- "Clear all data" wipes everything from the browser.

## Run locally

```bash
python serve.py
```

Then open <http://localhost:8000>.

## Files

- `index.html` — the page
- `style.css` — all styling (self-contained)
- `driving.js` — logic and `localStorage` persistence
- `serve.py` — no-cache static dev server
