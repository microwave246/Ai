# Receipt Keeper

An installable PWA for keeping track of receipts, so you can find them when you need to return something — no more digging through your purse or wallet.

## Features

- Snap or upload a photo of a receipt (uses your phone's camera on mobile)
- Log store, amount, purchase date, an optional return-by deadline, and notes
- Color-coded return status: urgent (≤3 days), soon (≤7 days), ok, or expired
- Search by store, filter by "Returnable" / "Expired"
- Edit or delete any receipt
- Everything is stored on-device (IndexedDB) — no account, no server, works offline
- Installable to your iPhone home screen as a standalone app (PWA)

## Getting started

```bash
npm install
npm run dev
```

Then open the printed local URL in your browser.

## Scripts

- `npm run dev` — start the development server
- `npm run build` — type-check and build for production
- `npm run preview` — preview the production build
- `npm run lint` — run Oxlint
