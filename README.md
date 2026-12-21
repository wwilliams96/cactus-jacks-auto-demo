# Cactus Jack's Auto · Plaid Check Instant Link Demo

An unofficial Plaid Check Sandbox demo modeled on [cactusjacksauto.com](https://www.cactusjacksauto.com/) and the Cactus Jack's retail customer journey. It is **not** an official Cactus Jack's Auto application and does **not** make a live credit decision. Buying power, down payment, APR, and monthly payment figures are illustrative demo logic.

## What this demo covers

The walkthrough focuses on the Plaid-powered pre-approval slice of the customer journey:

- **Step 04 (`/`):** Live Get Approved form on the homepage — First Name, Last Name, Phone, Email, **Last 4 of SSN**, and short authorization consent.
- **Step 07 (`/apply`):** Enter Application Details (DOB, address, stated monthly income, vehicle budget). Submitting creates a Plaid user (`/user/create` with `us_ssn_last_4`) and attempts **Plaid Check Instant Link** (`/cra/report/get`, `scope: PLAID_NETWORK`, LendScore V2 `GENERALIST` & `AUTO`).
- **Path A — Instant Link Hit:** Proceeds directly to **Step 08 (`/processing`)** and **Step 09 (`/garage` — My Garage)** with zero bank login. The `AUTO` LendScore V2 variant drives the offer tier while `GENERALIST` is displayed alongside it.
- **Path B — Instant Link Miss:** Stays on **Step 07** and reveals an incentivizing **Pre-Link Messaging** panel at the bottom of the page. Launching Plaid Link (`scope: CLIENT_USER`) returns **LendScore V2 (`AUTO` & `GENERALIST`)**, **Income Insights (V2)**, **Cash Flow Insights**, and **Network Insights**. The borrower/presenter sees all returned insights on **`/insights`** (replacing manual paystub uploads) before continuing through **Step 08 (`/processing`)** into **Step 09 (`/garage`)**.

Persona IDV, store scheduling, co-buyer flows, and returning sign-in are intentionally out of scope.

## Run locally

```bash
cp .env.template .env
# Add PLAID_CLIENT_ID and PLAID_SECRET from https://dashboard.plaid.com/developers/keys
npm install
npm run dev
```

Open [http://localhost:3060](http://localhost:3060).

`npm run dev` starts three processes:

- **UI (Next.js):** `http://localhost:3060`
- **API (Express):** `http://localhost:3061`
- **Webhook receiver:** `http://localhost:8062`

Without `WEBHOOK_URL` configured, the Link miss path automatically calls `/cra/report/create` after Plaid Link closes and polls `/cra/report/get` until the Consumer Report is ready.

## Demo script

### Path 1: Instant Link Hit (Zero Bank Login)

1. On **Step 04 (`/`)**, click the **Maya Chen** sandbox persona chip (uses Sandbox match phone `+14155550011` and last-4 SSN `6789`) and submit **Continue to Application Details**.
2. On **Step 07 (`/apply`)**, click **See My Pre-Approval**.
3. The docked **Plaid API Inspector** shows `/user/create` (with last-4 SSN redacted) followed by `/cra/report/get` (`scope: PLAID_NETWORK`) returning **LendScore V2 (`AUTO` & `GENERALIST`)**.
4. The app advances through **Step 08 (`/processing`)** into **Step 09 (`/garage`)** showing My Garage buying power, down payment, estimated monthly payment, and matching vehicles.

### Path 2: Instant Link Miss → Plaid Link + Insights

1. Click **Start over** in the header.
2. On **Step 04 (`/`)**, select **Jordan Ellis** (or **Sam Rivera** / **Alex Nguyen**) and continue to **Step 07**.
3. Click **See My Pre-Approval**. Instant Link returns `NO_MATCHING_USER` and reveals the **Verify your financial data** Pre-Link card at the bottom of Step 07.
4. Click **Link your bank instantly**. In Plaid Link, select **First Platypus Bank** (non-OAuth), choose **Add a new account** if saved accounts appear, ignore the `user_good` helper, and sign in with the persona credentials below.
5. After Link closes, review **Income Insights**, **Cash Flow Insights**, **Network Insights**, and **LendScore V2 (`AUTO` & `GENERALIST`)** on `/insights`, then click **Continue to Application Processing** to view the resulting My Garage offer (or not-approved outcome for Alex Nguyen).

## Sandbox personas

| Persona | Phone | Link Username | Password | Expected Path |
| --- | --- | --- | --- | --- |
| **Maya Chen** | `+14155550011` | `user_credit_profile_excellent` | any | Instant Link Hit (no Link) |
| **Jordan Ellis** | `+14155550012` | `user_credit_profile_good` | any | Miss → Plaid Link (gig/mixed income) |
| **Sam Rivera** | `+14155550013` | `user_bank_income` | `{}` | Miss → Plaid Link (varied income streams) |
| **Alex Nguyen** | `+14155550014` | `user_credit_profile_poor` | any | Miss → Plaid Link (not-approved outcome) |

Do not use `user_good` — it lacks realistic income and transaction history for Income Insights and LendScore V2.

## Plaid API notes

- Both Instant Link (`PLAID_NETWORK`) and Plaid Link (`CLIENT_USER`) use `decision_stage: "DECISIONING"` and `consumer_report_permissible_purpose: "EXTENSION_OF_CREDIT"`.
- Link requests `cra_lend_score` V2 (`GENERALIST`, `AUTO`), `cra_income_insights` V2, `cra_cashflow_insights` V2, and `cra_network_insights` V2 via `cra_report_parameter`. If a Sandbox team rejects V2 on Cash Flow or Network Insights, the server automatically retries those two at V1 while keeping LendScore at V2.
- The docked **Plaid API Inspector** automatically redacts `client_id`, `secret`, `access_token`, and SSN / last-4 SSN fields.

## Security & Privacy

- `.env` and `user_data.json` are gitignored. Never commit Plaid credentials or production secrets.
