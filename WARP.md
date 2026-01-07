# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Project overview

This repository is a small Node.js/Express backend for a construction and consultancy website. It serves a static frontend from a `public/` directory and exposes a JSON API for health checks and contact form submissions. Contact requests are persisted to disk and can optionally trigger email notifications via SMTP.

## Key modules and structure

- `server.js`
  - Creates an Express app with CORS and JSON/urlencoded body parsing enabled.
  - Serves static assets from `public/` (e.g. `public/index.html`) and maps the root route `/` to `public/index.html`.
  - Ensures a `data/` directory exists and initializes `data/contacts.json` to an empty array if it is missing.
  - Defines REST endpoints:
    - `GET /api/health` – simple health check returning `{ status: 'ok', message: ... }`.
    - `POST /api/contact` – accepts contact form submissions, persists them to `data/contacts.json`, and optionally sends an email notification.
  - Starts the HTTP server on `process.env.PORT` or port `3000` by default.

- `config.js`
  - Exports a `company` object containing business metadata (name, proprietor, address, phone, email, registration, and PAN numbers).
  - `server.js` imports this `company` object to populate email metadata (sender name and recipient address) when sending enquiry notifications.

- `data/contacts.json`
  - JSON array of contact submissions. The file is created automatically on server startup if it does not exist.
  - Each submission object stored by `POST /api/contact` has the shape:
    - `id`: numeric timestamp (`Date.now()`).
    - `name`, `email`, `phone` (optional), `serviceType` (defaults to `'General Inquiry'`), `message`.
    - `createdAt`: ISO timestamp string.

- `public/`
  - Expected to contain the static frontend (HTML/CSS/JS). The backend serves files from this directory via `express.static` and uses `index.html` as the root page.

## Runtime behavior and API details

- **Health check** (`GET /api/health`)
  - Returns a JSON payload indicating the backend is up. Useful for uptime checks or simple monitoring.

- **Contact submission** (`POST /api/contact`)
  - Expected request body fields (JSON or urlencoded): `name`, `email`, `phone` (optional), `serviceType` (optional), `message`.
  - Validates that `name`, `email`, and `message` are present; otherwise responds with HTTP 400 and an error message.
  - On success:
    - Reads `data/contacts.json`, appends the new submission, and writes the updated array back to disk.
    - If SMTP is configured (see below), attempts to send an email notification to the company email address; email failures are logged but do not affect the API response.
    - Responds with a JSON success message indicating the enquiry was received.
  - On file I/O errors, logs the error and responds with HTTP 500 and a generic failure message.

## Environment and configuration

- **Server configuration**
  - `PORT`: optional; if set, the Express server listens on this port. Defaults to `3000`.

- **SMTP email configuration** (all optional; if not fully configured, submissions are still stored but emails are not sent):
  - `SMTP_HOST`: SMTP server hostname.
  - `SMTP_PORT`: SMTP port (defaults to `587` if unset).
  - `SMTP_SECURE`: set to `'true'` to enable secure (TLS) SMTP.
  - `SMTP_USER`: username for SMTP authentication.
  - `SMTP_PASS`: password for SMTP authentication.

If `SMTP_HOST` and `SMTP_USER` are both set, the server constructs a Nodemailer transport and attempts to send an email per contact submission, using the company’s configured email address as both the sender and recipient.

## Commands and development workflow

All commands are intended to be run from the repository root.

- **Install dependencies**
  - `npm install`

- **Start the server (production-style)**
  - `npm start`
  - Runs `node server.js` and listens on `PORT` or `3000`.

- **Start the server in development mode (auto-restart on changes)**
  - `npm run dev`
  - Uses `nodemon` to watch `server.js` and restart on code changes.

- **Tests**
  - `npm test` is defined but currently only prints an error message and exits with a non-zero status; there is no configured test runner or test suite in this project at present.
