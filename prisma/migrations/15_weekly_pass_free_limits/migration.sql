-- Week pass (7 days of Pro) and lower Pro prices, so students can afford it.
-- Amounts are x100. With SasPay the site adds the payment fee and rounds up
-- to a whole unit (see withFees): for fees up to 4% the USD prices show as
-- $1 / week, $3 / month and $25 / year ($24 / year with no fee).
ALTER TABLE "Plan" ADD COLUMN "price_weekly" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "PlanPrice" ADD COLUMN "price_weekly" INTEGER NOT NULL DEFAULT 0;

UPDATE "Plan" SET "price_weekly" = 96, "price_monthly" = 288, "price_yearly" = 2400 WHERE "name" = 'pro';
UPDATE "PlanPrice" SET "price_weekly" = 96, "price_monthly" = 288, "price_yearly" = 2400
  WHERE "currency" = 'USD' AND "plan_id" = (SELECT "id" FROM "Plan" WHERE "name" = 'pro');
UPDATE "PlanPrice" SET "price_weekly" = 60000, "price_monthly" = 180000, "price_yearly" = 1500000
  WHERE "currency" = 'XOF' AND "plan_id" = (SELECT "id" FROM "Plan" WHERE "name" = 'pro');
UPDATE "PlanPrice" SET "price_weekly" = 150000, "price_monthly" = 450000, "price_yearly" = 3750000
  WHERE "currency" = 'NGN' AND "plan_id" = (SELECT "id" FROM "Plan" WHERE "name" = 'pro');

-- Free: 1 CV, 1 cover letter, 1 download in total (PDF or print, CV or cover letter)
UPDATE "PlanFeature" SET "limit_value" = 1
  WHERE "feature_key" IN ('CREATE_RESUME', 'CREATE_COVER_LETTER', 'PDF_EXPORT')
    AND "plan_id" = (SELECT "id" FROM "Plan" WHERE "name" = 'free');
