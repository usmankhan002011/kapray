# Kapray checkout and email authentication

Use the Step 6 app source with staging. Older builds expect a password reset link and omit the checkout request ID.

## Email

The app uses an eight-digit code for each email confirmation and password reset. Supabase generates the code. See the [email template reference](https://supabase.com/docs/guides/auth/auth-email-templates) for the template variables. The staging templates are in [confirmation.html](../supabase/templates/confirmation.html) and [recovery.html](../supabase/templates/recovery.html). Keep email confirmation enabled and the code length synchronized with the app.

Signup verification starts an app session. Password recovery uses a separate in-memory client. A successful code check permits a password update on that client. The app ends the temporary session after the update and prompts the user to sign in. If the password is rejected, request a fresh code before retrying. The buyer or vendor role in user metadata controls navigation. Database access depends on the authenticated identity and ownership policies.

Before switching to another Supabase project, compare its existing Auth settings and template bodies. Supabase CLI 3.6.0 showed only subject changes in the staging preview. CLI 2.115.0 included HTML and also supplied defaults for unspecified settings. Review every difference before applying any configuration.

## Orders

The payment screen generates one random UUID for each mounted checkout and reuses it on retries. The database pairs it with the buyer ID. A unique index and a product row lock prevent duplicate stock deductions. A new checkout has a new ID.

The [checkout migration](../supabase/migrations/20261215184559_validate_kapray_checkout.sql) keeps the public RPC signature. The server reads the locked product, checks availability, derives charges and writes the order and stock changes together. If prices have changed, return to the product to refresh the quote. The RPC rejects client discounts. Active sales use the current product price stored by the vendor.

Keep the SQL courier tiers and measurement factors in sync with [courierSlabs.ts](../data/kapray/courierSlabs.ts) and [exact-measurements.tsx](../app/(tabs)/flow/purchase/exact-measurements.tsx). The charge uses the selected destination. Postal address verification and payment processing are separate concerns.

## Verification

Run these commands from the project root. The database tests require a disposable local PostgreSQL database with the existing Kapray schema, Supabase roles and migrations. They create synthetic records and roll back the transactions. Sequences still advance.

```sh
npm run typecheck
npx eslint . --max-warnings=0
npm run test:config
npm test -- --runInBand
psql "$LOCAL_TEST_DATABASE_URL" -X -v ON_ERROR_STOP=1 -f supabase/tests/kapray_access.sql
psql "$LOCAL_TEST_DATABASE_URL" -X -v ON_ERROR_STOP=1 -f supabase/tests/checkout.sql
```

For an end-to-end email check, use a designated staging mailbox. Confirm a new signup, request a reset, verify that an invalid code fails, then change the password with the valid code and sign in again. Test buyer and vendor navigation separately.
