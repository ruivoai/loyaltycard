# Coffee Ministry Loyalty App

A dependency-free web app prototype for a multi-branch coffee loyalty program.

## Features

- Customer registration before login.
- Customer stamp page with 10-stamp progress and a unique QR token.
- Staff-only login for active staff IDs.
- Staff scanner workflow that applies the staff member's authorised stamp sign.
- Automatic free-coffee reward message when the 10th stamp is scanned.
- Admin portal to register staff, revoke or restore staff access, and view reports per branch.

## Demo accounts

- Customer login: `sam@example.com`
- Staff login: `s-101`
- Admin: use the **Login as admin** button on the Admin tab.

## Development

```bash
npm run start
```

Then open <http://localhost:4173>.

## Checks

```bash
npm run test
```
