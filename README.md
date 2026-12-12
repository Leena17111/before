# Before

**Before it breaks. Before it costs. Before you forget.**

Before helps people look after belongings, documents and recurring obligations. Try the seeded Malaysian student workspace without creating an account. The sample data belongs to a fictional student and stays separate from signed-in accounts.

![Before demo workspace](docs/overview.png)

## Run the demo

With Docker Compose, run `docker compose up --build` from the repository root and open [localhost:3000](http://localhost:3000). The web container proxies requests to FastAPI. No keys are needed.

For development, install Node 24, Python 3.12 and the Tesseract executable with English language data. Start each service in a separate terminal from the repository root.

```sh
cd api
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m uvicorn main:app --reload
```

```sh
cd web
npm ci
npm run dev
```

Use localhost or HTTPS for microphone access, file hashing and installation. Browser speech recognition may use the browser vendor's service. The installable app needs connectivity for planning, extraction and cloud saves. Only public artwork is cached by the service worker.

## Demo walkthrough

1. Open Brain Dump and choose **Try an example**. Local rules split the thought into editable tasks. Supply dates for the items you want, discard the rest and confirm. Unknown costs and times stay blank until entered.
2. Download the sample receipt from Scan and upload it. Check the car, date, mileage and RM 85 total. Leave the completion selector on **History only** for this historical receipt. Confirm and open the Perodua Myvi in My Life. Uploading the same image again triggers the duplicate check.
3. Open Renew road tax to inspect its priority breakdown. In Smart Planner use 60 minutes and RM 100. The solver enforces the mandatory item. Try a budget below RM 70 to see an infeasible result.
4. Complete Clean AC filter with RM 0 actual cost. Timeline shows the activity and the next monthly deadline. Insights separates actual expenses from estimates and shows mileage projections. Recorded expenses rise from RM 307 to RM 392 after the sample receipt.
5. Try the questions under Ask Before. Settings resets the demo. Use synthetic records only in this browser-local mode.

## Cloud setup and deployment

- Create a fresh Supabase project. Run [the migration](db/001_before.sql) once and [seed the catalog](db/seed.sql). Optionally enable Cron and run [the daily job](db/cron.sql). Configure Auth site and redirect URLs for the web origin, including localhost when developing.
- The variable names are in [.env.example](.env.example). Put the web block in `web/.env.local` or Vercel. Use the public Supabase URL and anon key. Set the matching server variables in the API process. Never use a service role or AI key in the web build.
- Deploy the API with Render using [render.yaml](render.yaml). Supply the API variables there. Set API_URL in Vercel to its HTTPS origin without a trailing slash. Import the repository with root directory `web`, Next.js preset and `npm run build`. Rebuild after changing public variables or the upstream URL.
- Set OPENAI_API_KEY on the API and NEXT_PUBLIC_AI=on on the frontend to enable OpenAI for signed-in accounts. Sign in through Settings by email link. Signed-in capture sends text or images to OpenAI when enabled. The explicit Ask OpenAI action shares structured records and document content for retrieval and answering. Demo mode always uses local rules and server-side Tesseract.
- Before public production use, configure rate and request-size limits, test email redirects, storage access and deletion with two staging accounts, and review retention and provider quotas. Some hosting proxies impose smaller upload limits than the API.

## Tests

Run `python -m pytest` in api with its environment activated. From web run `npm test`, `node isolation.mjs`, `npm run build` and `npx playwright install chromium`. With both servers running, run `npx playwright test`. Set CHROMIUM to an existing Chromium binary if needed. The database suite runs the migration against embedded PostgreSQL with mock Auth and Storage schemas.

See [architecture, ER diagram and API](docs/architecture.md) and [implementation status](TASKS.md).
