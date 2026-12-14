# Razorpay Payment Gateway Setup & Live Mode Guide

## Architecture
1. Frontend submits checkout form to `POST /api/orders`.
2. Backend computes all prices, discounts, shipping, and taxes from MongoDB, atomically reserves stock, creates the `Order`, and calls `razorpay.orders.create()`.
3. Frontend opens the Razorpay Checkout modal using `razorpayOrder.id` and `VITE_RAZORPAY_KEY_ID`.
4. On payment completion, frontend sends `razorpay_order_id`, `razorpay_payment_id`, and `razorpay_signature` to `POST /api/payments/verify`.
5. Backend verifies the HMAC-SHA256 signature using `RAZORPAY_KEY_SECRET` and `crypto.timingSafeEqual`. Orders are **never** marked paid without server-side signature verification.
6. Webhook endpoint `POST /api/webhooks/razorpay` verifies `x-razorpay-signature` against raw request body and processes `payment.captured` / `payment.failed` idempotently.

## Test Mode Setup
1. Sign up at [dashboard.razorpay.com](https://dashboard.razorpay.com) and switch to **Test Mode**.
2. Generate API Keys under **Settings → API Keys** (`rzp_test_...` and secret).
3. Add `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` to `server/.env` and `VITE_RAZORPAY_KEY_ID` to `client/.env`.
4. Configure Webhook URL: `https://your-backend-domain/api/webhooks/razorpay` with events `payment.captured` and `payment.failed`, and set `RAZORPAY_WEBHOOK_SECRET`.

## Switching to Live Credentials
1. Complete Razorpay KYC activation in your Razorpay Dashboard.
2. Switch the dashboard toggle from **Test Mode** to **Live Mode**.
3. Generate Live API Keys (`rzp_live_...`).
4. Update `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` in Render, and `VITE_RAZORPAY_KEY_ID` in Vercel, then redeploy.
