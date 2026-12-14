# Deployment Guide (Vercel + Render + MongoDB Atlas + Cloudinary)

## 1. MongoDB Atlas
1. Create a free M0 or dedicated cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create a database user and allow network access (`0.0.0.0/0` for Render dynamic IPs).
3. Copy the connection string into `MONGODB_URI`.
4. Seed initial data once from local or Render shell: `cd server && npm run seed`.

## 2. Backend on Render
1. Push repository to GitHub.
2. Create a **Web Service** on Render pointing to `server/` (or use the included `render.yaml`).
3. Build Command: `npm install`
4. Start Command: `npm start`
5. Add all environment variables from `.env.example` (`NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL=https://your-vercel-app.vercel.app`, `RAZORPAY_*`, `CLOUDINARY_*`, `EMAIL_*`).

## 3. Frontend on Vercel
1. Import the repository on Vercel and set Root Directory to `client`.
2. Framework Preset: **Vite**.
3. Build Command: `npm run build` | Output Directory: `dist`.
4. Add environment variables:
   - `VITE_API_URL=https://your-render-service.onrender.com/api`
   - `VITE_RAZORPAY_KEY_ID=rzp_test_...` (or `rzp_live_...`)
5. `client/vercel.json` is pre-configured with SPA rewrites so direct navigation to `/products/example`, `/cart`, `/checkout`, and `/admin` works seamlessly.

## 4. Troubleshooting
- **CORS Errors**: Ensure `CLIENT_URL` on Render matches your exact Vercel domain (no trailing slash).
- **401 Cookie Issues across domains**: `authController.js` sets `sameSite: 'none', secure: true` in production AND also returns the JWT `token` in the JSON body for `Authorization: Bearer` headers.
