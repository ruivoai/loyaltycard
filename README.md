# Coffee Ministry Loyalty Web App

A static web app prototype for Coffee Ministry's multi-branch loyalty program.

## Features

- Customer registration is required before customer login.
- Customer dashboard shows a digital stamp card and unique customer QR-style code.
- Staff login can scan or enter a customer QR code and apply the Coffee Ministry stamp.
- Ten staff scans reset the stamp card and add a free coffee reward.
- Admin console can register staff logins, revoke or restore access, and view reports per branch.
- Demo data is stored in `localStorage` so the prototype can run without a backend.

## Demo credentials

- Customer: `mia@example.com` / `coffee123`
- Staff: `staff@coffeeministry.local` / `staff123`
- Admin: `admin@coffeeministry.local` / `admin123`

## Run locally

```bash
npm start
```

Then open <http://localhost:4173>.

## Check JavaScript syntax

```bash
npm test
```
