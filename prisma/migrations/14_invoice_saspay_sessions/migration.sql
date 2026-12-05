-- SasPay checkout sessions started for an organisation invoice (a payment link
-- can be opened by several people, each getting their own checkout)
ALTER TABLE "OrganizationInvoice" ADD COLUMN "saspay_sessions" TEXT[] DEFAULT ARRAY[]::TEXT[];
