# FocusTimer

The project has three parts: the React client in `client`, the Express and
WebSocket server in `server`, and the Chrome extension in `extension`.

## Run locally

1. Create a MySQL database named `focustimer`. Copy `server/.env.example` to
   `server/.env` and set `DATABASE_URL` to your MySQL connection string.
2. From `server`, run `npm install`, `npm run db:migrate` (syncs the Prisma
   schema to MySQL), and `npm run dev`. The REST API listens on port 5001 and
   the extension WebSocket listens on port 8080.
3. From `client`, run `npm install` and `npm run dev`. Open the Vite URL,
   `http://localhost:3000`.
4. In Chrome, open `chrome://extensions`, enable Developer mode, select **Load
   unpacked**, and choose the `extension` folder.

## Accounts

Guests can use FocusTimer without signing in; their existing local guest
workspace remains separate from registered accounts. Email registration
requires a name, age, field of study, and password. Each new account receives
its own focus history, coins, shop inventory, and blocklist.

To enable Google sign-in, create a Google OAuth **Web application** client.
Copy `client/.env.example` to `client/.env` and set `VITE_GOOGLE_CLIENT_ID`;
set the same client ID as `GOOGLE_CLIENT_ID` in `server/.env`. Add
`http://localhost:3000` as an authorized JavaScript origin in Google Cloud
Console. Restart both development servers after changing environment files.

## Website blocking

Open the extension popup to add or remove domains. Blocking becomes active
when a focus session starts and stops when the session is paused, reset, or
finished. The extension blocks top-level navigation to each listed domain and
its subdomains.

Chrome notification access is requested separately for each domain. If granted,
notifications are blocked only during focus sessions; stopping a session
restores Chrome's previous notification rules. Removing a domain also revokes
the optional site access when it is no longer needed. Notifications already
displayed by the operating system cannot be recalled. Newly added domains ask
for this access when added; use **Enable notifications** for the preloaded
domains.
