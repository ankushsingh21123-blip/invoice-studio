# invoice-studio

A small invoice builder: React (Vite) front end with validated line items, GST maths in integer paise, discount before tax, a saved draft in the browser (localStorage) and CSV export.

Built as a proof project for a front end internship application. Written with AI assistance. All data is synthetic and stays in your browser; there is no back end or database.

## Run
```
npm install
npm run dev
npm test
```

## What is tested (7 tests, `node:test`)
Rupee to paise conversion, Indian number formatting, field validation, line and invoice totals (discount applied before tax, clamped 0 to 100), CSV quoting, and draft save and load including corrupt data.

## Known limits
No server, accounts or PDF export. The draft lives in one browser only.

## Deploy
Vite static site, deployed on Vercel (Hobby).
