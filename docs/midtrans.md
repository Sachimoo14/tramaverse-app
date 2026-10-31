# Midtrans payment gateway

TRAMAVERSE uses Midtrans Snap Redirect for Indonesian payments. The hosted
checkout can offer virtual-account bank transfer and other payment channels
enabled in the merchant's Midtrans dashboard.

## Railway variables

- `MIDTRANS_SERVER_KEY`: Midtrans Server Key. Keep this secret.
- `MIDTRANS_IS_PRODUCTION`: `0` for Sandbox, `1` for Production.

The application registers the `Midtrans` Payment Gateway automatically. It only
selects Midtrans as the active LMS gateway when `MIDTRANS_SERVER_KEY` exists.

## Midtrans dashboard URLs

For the public Railway deployment, configure:

- Payment Notification URL:
  `https://tramaverse-lms-production.up.railway.app/api/method/lms.lms.midtrans.handle_notification`
- Finish, Unfinish, and Error Redirect:
  `https://tramaverse-lms-production.up.railway.app/lms`

Enable the required bank-transfer channels in **Settings > Snap Preferences**.
Use Sandbox credentials and the Midtrans payment simulator before switching
`MIDTRANS_IS_PRODUCTION` to `1`.

## Security behavior

- The Server Key is used only by the backend.
- Every notification signature is checked.
- Transaction status is re-fetched from Midtrans using authenticated Basic Auth.
- Currency and amount must match the stored LMS Payment.
- Enrollment is idempotent and happens only for `settlement`, or an accepted
  `capture` transaction.
