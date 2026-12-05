# Payments

Hassify takes payments with **SasPay** (main gateway: Orange Money, MTN MoMo,
Wave, Moov Money and cards, on a SasPay-hosted page). If `SASPAY_API_KEY` is
empty it falls back to Paystack (below). Organisation invoices (the `/pay/...`
links) use SasPay too, with the same webhook.

## SasPay

How it works: SasPay has no automatic recurring charge (mobile money needs the
customer to approve each payment). A plan is a prepaid month or year. Paying
again adds a period on top, Hassify reminds the customer 3 days and 1 day
before the end, and an ended plan goes back to Free. A plan is only given when
SasPay confirms the checkout is paid **and** the payment verifies as `SUCCESS`.

### 1. Sandbox account and test key

1. Go to https://app.saspay.me, open the account menu and switch to **Sandbox**.
   The sandbox is a separate account (no KYC, no real money).
2. Developer section → create an API key. It starts with `sk_test_`.
3. In `.env`:

   ```
   SASPAY_API_KEY="sk_test_..."
   SASPAY_MODE="test"
   SASPAY_FEE_PERCENT="3.5"
   PAYMENT_CURRENCIES="USD"
   ```

   Restart the app. `SASPAY_MODE="test"` makes every call go to
   `sandbox-api.saspay.me`. Never put the key in a `NEXT_PUBLIC_` variable.

   Prices show in US dollars. SasPay converts them for mobile money at its
   current rate; cards are charged in USD.

4. **The customer pays the fee.** Set `SASPAY_FEE_PERCENT` to your highest
   payin fee percentage. Find it in the SasPay dashboard pricing page, or in
   `GET /pricing/my-rates/`. Prices on the site are raised by that percentage
   and rounded up to a whole dollar (e.g. $7.99 at 3.5% → $9). SasPay is told
   the fee is already in the price (`fee_charge_mode: DEDUCTED`). For that to
   apply, turn on **Settings → Fees → Allow the API to choose the fee mode**
   (`ALLOW_CLIENT_OVERRIDE`) in the dashboard, in sandbox and live. Otherwise
   SasPay uses your account default, which may add the fee a second time.
   Organisation invoices keep their exact amount and SasPay adds its fee on
   top for the payer (`ADD_ON`).

### 2. Test a payment

Billing → Upgrade. You are sent to the SasPay sandbox checkout. The **last
digit** of the phone or card number decides the result: `0` success, `1`
failure, `2` insufficient balance, `9` stays pending. Example success number:
`0197234560`. After paying you come back to Billing and the plan updates.

### 3. Webhook (once the site is online)

SasPay dashboard → Webhooks → new webhook:

- URL: `https://<your site>/api/billing/saspay/webhook`
- Events: `transaction.success`, `transaction.failed`, `transaction.cancelled`
- Copy the **signing secret** (shown only once) into `SASPAY_WEBHOOK_SECRET`
  and restart. Use "send test event" (`webhook.test`) to check it is accepted.

The webhook makes sure the plan is given even if the customer closes the page
before coming back.

### 4. Going live (only when you decide)

1. Complete KYC on your live SasPay account and create a `sk_live_` key.
2. Create the live webhook (same URL) and copy its secret.
3. Set `SASPAY_API_KEY="sk_live_..."`, the new `SASPAY_WEBHOOK_SECRET`, and
   `SASPAY_MODE="live"`. Live is only used when `SASPAY_MODE` is exactly `live`.
4. Make one small real payment and check it on the SasPay dashboard.

---

# Paystack (fallback)

Hassify takes payments with [Paystack](https://paystack.com). Pro is
bought one period at a time (a month or a year): there are no automatic
charges. Users get reminders 3 days and 1 day before their plan ends, and
renewing early adds the new period on top of the time they have left.

## 1. Create a Paystack account

1. Sign up at https://dashboard.paystack.com/#/signup (choose your business country).
2. You can test straight away: the dashboard starts in **Test mode**.
   Real payments need the business to be activated (documents, bank account).

## 2. Add your test key

1. Paystack dashboard → **Settings → API Keys & Webhooks**.
2. Copy the **Test Secret Key** (starts with `sk_test_`).
3. In your `.env` file (never in the code, never in a chat):

   ```
   PAYSTACK_SECRET_KEY="sk_test_..."
   PAYMENT_CURRENCIES="NGN"
   ```

4. Restart the app (`npm start`, or `npm run dev`).

Without a key, `npm run dev` upgrades directly without payment (for testing
the Pro features), and a live site refuses upgrades.

## 3. Test a payment

1. Billing page → **Upgrade to Pro**. You are sent to the Paystack checkout.
2. Pay with a Paystack test card, e.g. `4084 0840 8408 4081`, any future
   expiry date, CVV `408`, PIN `0000`, OTP `123456`
   (more at https://paystack.com/docs/payments/test-payments).
3. You come back to the Billing page: "Payment received", the plan shows Pro
   with its end date, and the payment appears in the history.

## 4. Webhook (after deploying)

The webhook gives the plan even if the customer closes the page before coming
back. It needs a public address, so set it once the site is online:

Paystack dashboard → Settings → API Keys & Webhooks → **Test Webhook URL**
(and later **Live Webhook URL**): `https://<your-site>/api/billing/webhook`

Paystack signs every webhook with your secret key; the app checks the
signature and then asks Paystack for the payment's real status.

## Currencies and prices

| Currency | Who can accept it | Default Pro price |
| --- | --- | --- |
| NGN | Nigerian businesses | ₦7,900 / month, ₦79,000 / year |
| USD | Nigerian or Kenyan businesses, after Paystack approves international payments | $7.99 / month, $79.99 / year |
| XOF | Businesses registered in Côte d'Ivoire | 4,900 / month, 49,000 / year FCFA |

- `PAYMENT_CURRENCIES` lists the currencies to offer. Only list the ones your
  Paystack account can accept, or checkout will fail for that currency.
- Visitors see their country's currency automatically (Nigeria → NGN, CFA
  franc countries → XOF, others → USD) when it is offered, and can switch on
  the Billing page.
- Change prices in Supabase → Table editor → **PlanPrice**. Amounts are ×100:
  ₦7,900 is `790000`, $7.99 is `799`, 4,900 FCFA is `490000`.

## Going live

1. Activate your business on Paystack.
2. Replace the test key with the **Live Secret Key** (`sk_live_...`) in the
   hosting provider's environment variables (e.g. Vercel → Settings →
   Environment Variables), not in the code.
3. Set the **Live Webhook URL**.
4. Make one small real payment to check everything.
