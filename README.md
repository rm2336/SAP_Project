# Secure Application Programming Project

The API is in `Backend`. The web pages are in `Frontend`. The latter call `http://127.0.0.1:8000`, so both have to be running.

Requirements include Python 3.12 and Node.js. Run the API and the site in two separate windows.

## API

From inside `Backend` open a PowerShell terminal or command prompt and enter the below lines one by one:

```powershell
py -3.12 -m venv venv
.\venv\Scripts\python.exe -m pip install fastapi sqlmodel "argon2-cffi" libinjection-python
.\venv\Scripts\fastapi.exe run
```

`fastapi run` serves `main.py` at `http://127.0.0.1:8000`. Leave this window open.

The first start creates `Backend\database.db` for accounts. Blog posts are kept in memory and are cleared when the API stops.

If PowerShell refuses `Activate.ps1`, skip activation and call `.\venv\Scripts\fastapi.exe` as shown above.

## Site

From inside `Frontend` open a PowerShell terminal or command prompt:

```powershell
npm install
npm run build
.\node_modules\.bin\vite.cmd preview --host 127.0.0.1 --port 4173
```

Open `http://127.0.0.1:4173/`. As before, leave this window open.

Note: `npm run dev` starts Vite's development server, but the Content-Security-Policy header blocks script injections.

## Using the site

Register a user at `/register`. The role field accepts `user` or `admin`. Log in at `/login`.

| Page | Who can open it | What it does |
| --- | --- | --- |
| `/` | Anyone | Home, search, and the latest posts |
| `/blog` | A logged-in user | Create, edit, delete, and filter posts |
| `/admin` | An admin | Suspend and activate user accounts |

A suspended account can still submit the login form. The API refuses the session and the page shows "Account is suspended."

## Checks

Playwright tests live in `Frontend\tests`. The run builds the site, starts the preview server on port 4174, and starts the API on port 8000 when that port is free.

From `Frontend`, run every test:

```powershell
.\node_modules\.bin\playwright.cmd test
```

Run one file:

```powershell
.\node_modules\.bin\playwright.cmd test tests/uc1-manage-blog.spec.ts
```

Run one case. The quoted text only has to be a unique part of the test title:

```powershell
.\node_modules\.bin\playwright.cmd test -g "creating a post succeeds"
```

Call `playwright.cmd` directly. `npm run test:e2e -- -g "..."` drops the `-g` flag on this machine, and Playwright then runs the whole suite.

| File | What it covers |
| --- | --- |
| `uc1-manage-blog.spec.ts` | Create, edit, and delete posts |
| `uc2-filter-blogs.spec.ts` | Category filter |
| `uc3-search-blogs.spec.ts` | Search |
| `uc4-lock-account.spec.ts` | Suspend and activate accounts |
| `sql_injection.spec.ts` | A SQL injection attempt is rejected |
| `xss_stored.spec.ts` | A stored script is saved as text and does not run after refresh |

Lighthouse, with the preview server already running on port 4173. `npx.cmd` avoids the PowerShell `npx.ps1` script, which the machine execution policy can block.

```powershell
$env:CHROME_PATH = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'; npx.cmd --yes lighthouse http://127.0.0.1:4173 --only-categories=performance,accessibility,seo,best-practices --output html --output-path lighthouse.html --chrome-flags="--headless=new"
```

The report is written to `Frontend\lighthouse.html`. Google Chrome is not required. Edge will do. 
