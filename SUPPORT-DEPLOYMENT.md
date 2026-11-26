# Cloudflare Pages support tickets

The site is static HTML/CSS/JavaScript with two Cloudflare Pages Functions. `functions/api/config.js` provides the public Turnstile site key. `functions/api/tickets.js` verifies the Turnstile token and appends consented requests to a private Google Sheet. There is no Docker, PHP runtime, database, or publicly downloadable ticket log.

The public form sends only the fields the visitor agreed to submit: selected wallet, public wallet address, transaction ID, issue description, consent, spam-check token, and a honeypot field. The Function does not expose a ticket-list endpoint. Support staff use Google Sheets permissions to review the readable table.

## 1. Create a private support sheet

1. Create a Google Cloud project and enable the Google Sheets API.
2. Create a service account and a JSON key for it.
3. Create a spreadsheet and a tab named `Support tickets`.
4. Put these headers in row 1, in order:

   `Created (UTC) | Ticket ID | Wallet | Public Wallet Address | Transaction ID | Complaint | Consent`

5. Share the spreadsheet with the service-account email as **Editor**. Do not enable link sharing. Grant staff access only to their named Google accounts and enable MFA on those accounts.
6. Copy the spreadsheet ID from its URL. In Google Sheets, freeze row 1, turn on a filter, wrap the Complaint column, and format the Created column as a date/time.

The Worker uses the Sheets API with `valueInputOption=RAW`, so text submitted by users is written as text, not interpreted as a spreadsheet formula.

## 2. Add Turnstile

Create a Cloudflare Turnstile widget for the Pages hostname(s), including the production `*.pages.dev` hostname you plan to use. Keep the **site key** public; the **secret key** must only be configured as a Worker secret.

The Function verifies each token using Turnstile Siteverify and checks the returned hostname and action. The browser widget alone is not treated as security.

## 3. Deploy the site

In Cloudflare Pages, connect the repository:

- Framework preset: **None**
- Build command: leave empty
- Build output directory: `.`
- Root directory: the repository root

Pages detects the Functions in `functions/api/` and deploys `/api/config` and `/api/tickets` along with the site. Do not deploy only the HTML output directory without the `functions/` folder.

## 4. Configure Pages variables and secrets

In the Pages project settings, add these **production and preview** variables as appropriate:

| Name | Type | Value |
| --- | --- | --- |
| `TURNSTILE_SITE_KEY` | Variable | Turnstile public site key |
| `GOOGLE_SPREADSHEET_ID` | Variable | ID copied from the sheet URL |
| `GOOGLE_SHEET_TAB` | Variable | `Support tickets` |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | Variable | Service-account email |
| `TURNSTILE_SECRET_KEY` | Secret | Turnstile secret key |
| `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY` | Secret | `private_key` from the service-account JSON |

Use the Cloudflare dashboard's secret input for the two secret values. Never put the service-account key or Turnstile secret in HTML, JavaScript, GitHub, a `.env` file committed to the repository, or a public Pages variable. Set the private key exactly as shown in the Google key file; the Function handles escaped newlines.

Use test credentials and a test spreadsheet for preview deployments. Restrict the production sheet to the production service account.

## Privacy and operational safety

- The sheet is private; the website has no read/list route for support records. Staff view, edit, and export through Google Sheets.
- The repository contains code only, not request records or credentials. Public source code is expected; secrets are kept in Cloudflare's server-side secret settings.
- Use HTTPS, limit spreadsheet access, rotate the service-account key if it is exposed, and remove old keys from Google Cloud.
- Add a Cloudflare rate-limit rule for `/api/tickets` and monitor Turnstile/Pages usage to reduce spam and quota exhaustion.
- Set a retention period and delete old complaints. Treat wallet addresses and transaction IDs as potentially identifying when linked to a complaint.
- Do not request or store seed phrases, private keys, passwords, API keys, or keystore files.
- The free limits and dashboard labels can change. Check current Cloudflare Pages/Workers and Google Sheets API quotas before launch.

The local Python preview serves static files only. It cannot run Pages Functions; ticket submission works after deploying to Pages or using the Cloudflare Pages local development tooling.
