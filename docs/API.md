# NexaPulse REST API Documentation

Base URL: `/api`

## Authentication (`/api/auth`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Register customer account & issue JWT |
| POST | `/auth/login` | Public | Authenticate user & set HTTP-only cookie + JWT |
| POST | `/auth/logout` | Public | Clear auth cookie |
| POST | `/auth/verify-email` | Public | Verify email token |
| POST | `/auth/forgot-password` | Public | Send password reset email |
| POST | `/auth/reset-password` | Public | Reset password with token |
| POST | `/auth/google` | Public | Google OAuth ID token login |
| GET | `/auth/me` | Protected | Get authenticated user profile |
| PUT | `/auth/profile` | Protected | Update name/phone |
| PUT | `/auth/change-password` | Protected | Update password |

## Catalog & Reviews
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/categories` | Public | List active product categories |
| GET | `/products` | Public | List products with `search`, `category`, `minPrice`, `maxPrice`, `sort`, `page`, `limit` |
| GET | `/products/:slug` | Public | Get product detail, variants, and related products |
| GET | `/delivery-check/:pincode` | Public | Check Indian 6-digit PIN code serviceability & ETA |
| GET | `/reviews/:productId` | Public | Get approved reviews & rating breakdown |
| POST | `/reviews` | Protected | Submit review (with optional image upload) |

## Cart, Orders & Payments
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/cart` | Guest/User | Retrieve persistent cart with server-calculated totals |
| POST | `/cart/items` | Guest/User | Add product/variant to cart |
| PUT | `/cart/items/:itemId` | Guest/User | Update quantity or variant |
| DELETE | `/cart/items/:itemId` | Guest/User | Remove cart item |
| POST | `/cart/coupon` | Guest/User | Validate & apply coupon |
| POST | `/cart/merge` | Protected | Merge guest session cart on login |
| POST | `/orders` | Guest/User | Place COD or Razorpay order with atomic stock reservation |
| GET | `/orders/my` | Protected | List customer's orders |
| POST | `/orders/track` | Public | Track order by `orderNumber` + `contact` |
| POST | `/orders/:id/cancel` | Protected | Cancel order & restore inventory |
| POST | `/payments/verify` | Guest/User | Verify Razorpay HMAC-SHA256 payment signature |
| POST | `/payments/failure` | Guest/User | Record payment failure & restore stock |
| POST | `/webhooks/razorpay` | Razorpay | Idempotent webhook handler with signature verification |

## Admin (`/api/admin` — Requires `role: 'admin'`)
- `GET /admin/analytics` — Sales KPIs, Chart.js monthly series, recent orders, best sellers
- `POST /admin/upload` — Cloudinary multi-file image/video upload
- `GET/POST/PUT/DELETE /admin/products` — Product & variant management
- `POST/PUT/DELETE /admin/categories` — Category management
- `GET/PUT /admin/orders` — Order search, filter, status updates, stock restoration on cancel/refund
- `GET/PUT /admin/customers` — Customer list & account suspension toggle
- `GET/POST/PUT/DELETE /admin/coupons` — Coupon CRUD
- `GET/PUT/DELETE /admin/reviews` — Review moderation & product rating recalculation
- `PUT /admin/settings`, `GET/POST/DELETE /admin/banners`, `GET /admin/audit-logs`
