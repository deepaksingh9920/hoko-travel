-- Enforce uniqueness only for active memberships (where removedAt IS NULL)
CREATE UNIQUE INDEX "Membership_businessId_userId_active_key"
  ON "Membership" ("businessId", "userId")
  WHERE "removedAt" IS NULL;

-- Financial integrity check constraints
ALTER TABLE "Payment"
  ADD CONSTRAINT "Payment_amount_positive_chk" CHECK ("amount" > 0);

ALTER TABLE "Invoice"
  ADD CONSTRAINT "Invoice_total_non_negative_chk" CHECK ("total" >= 0);

ALTER TABLE "InvoiceLine"
  ADD CONSTRAINT "InvoiceLine_quantity_positive_chk" CHECK ("quantity" > 0);

-- PostgreSQL Row-Level Security (RLS) based on transaction-local tenant context:
-- SELECT set_config('app.current_business_id', '<uuid>', true)
DO $$
DECLARE
  tbl text;
  tenant_tables text[] := ARRAY[
    'Client',
    'Booking',
    'Traveller',
    'BookingService',
    'Invoice',
    'InvoiceLine',
    'PaymentSchedule',
    'Payment',
    'NumberCounter',
    'Subscription',
    'Purchase',
    'AuditLog'
  ];
BEGIN
  FOREACH tbl IN ARRAY tenant_tables LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY;', tbl);
    EXECUTE format(
      'CREATE POLICY tenant_isolation_policy ON %I
       USING (
         current_setting(''app.current_business_id'', true) IS NOT NULL
         AND current_setting(''app.current_business_id'', true) <> ''''
         AND "businessId"::text = current_setting(''app.current_business_id'', true)
       )
       WITH CHECK (
         current_setting(''app.current_business_id'', true) IS NOT NULL
         AND current_setting(''app.current_business_id'', true) <> ''''
         AND "businessId"::text = current_setting(''app.current_business_id'', true)
       );',
      tbl
    );
  END LOOP;
END $$;
