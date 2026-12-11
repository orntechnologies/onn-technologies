# Property Ledger

A browser-based rental and property ledger with separate views for **ONN Technologies**, **ORN**, and **Personal**.

## Open the app

When published through GitHub Pages, open [`/rental-manager/portfolio/`](https://onntechnologies.co.za/rental-manager/portfolio/). The existing rental demo links to this multi-ledger app.

## Features

- Separate property, unit, tenant, payment, expense, and maintenance records for each ledger.
- Monthly rent due, payments received, balances, and occupancy summary.
- Search tenants, filter payment status, and track maintenance progress.
- Download and restore a JSON backup for the currently selected ledger.
- Responsive layout and South African rand formatting.

## Data and privacy

This is a static app. It stores each ledger in the browser's local storage on the current device and does not send records to a server. Switching devices or clearing browser storage can remove the records, so download backups regularly. GitHub stores the app source only; do not commit tenant or financial data to the repository. This version has no user accounts, server-side sync, or access control, so use it only on a trusted device.

The app starts with empty ledgers. The attached budget workbook is not included, and no real financial or tenant data is seeded.
