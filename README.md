# Run locally

Supabase and bcrypt browser scripts are served from this project to avoid
third-party CDN storage warnings. Bundled versions are Supabase JS 2.118.0
(`supabase.vendor.js`) and bcryptjs 2.4.3 (`bcrypt.vendor.js`); their license
notices are included in the corresponding `.vendor.LICENSE` files. Deploy
these files alongside the HTML pages when publishing updates.

Use Node.js 22 or newer and run `npm start` from this directory. Open
http://localhost:8001/scan.html and sign in there.

Open the dashboard at http://localhost:8001/admin-dashboard.html after signing
in. Do not open the HTML files directly from File Explorer (`file://`); browser
storage and Supabase authentication require the site to run from localhost.

In Windows PowerShell, use `npm.cmd start` (or `node local-server.js`) if script
execution policy blocks `npm`.

You can also use `npm run dev` (`npm.cmd run dev` in Windows PowerShell) to
start the same local server.

The server loads `ROBOFLOW_API_KEY` and `ROBOFLOW_WORKFLOW_URL` from `.env.local`.
Keep this file private. Receipt images go through `/api/roboflow-workflow` on the
backend; the API key is never sent to the browser.

A static server such as `python -m http.server` cannot run the scan API and
returns HTTP 501 for scan requests. Use `npm start` to enable cloud scanning.

For Vercel, configure those environment variables in the project settings.
Vercel runs the existing `api/roboflow-workflow.js` function directly.
