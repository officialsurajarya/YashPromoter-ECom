# NexaPulse — Full-Stack MERN E-Commerce Platform

A production-oriented MERN stack e-commerce platform for smartwatches, ANC audio, GaN power adapters, and smart accessories. Built with React 18, Vite, Bootstrap 5, Express.js, MongoDB Atlas (Mongoose), Razorpay, Cloudinary, and Nodemailer.

## Quick Start

### 1. Install Dependencies
```bash
cd server && npm install
cd ../client && npm install
```

### 2. Configure Environment Variables
Copy `.env.example` into `server/.env` and `client/.env`, then fill in your `MONGODB_URI`, `JWT_SECRET`, `RAZORPAY_*`, `CLOUDINARY_*`, and `EMAIL_*` credentials.

### 3. Seed Sample Catalog & Accounts
```bash
cd server
npm run seed
```
Seeded accounts:
- **Admin**: `admin@nexapulse.in` / `Admin@123456`
- **Customer**: `customer@nexapulse.in` / `Customer@123456`
- **Sample Coupons**: `NEXA10`, `WELCOME200`, `PULSE15`

### 4. Run Locally
```bash
# Terminal 1 — Backend (http://localhost:5000)
cd server && npm run dev

# Terminal 2 — Frontend (http://localhost:5173)
cd client && npm run dev
```

### 5. Run Tests & Production Build
```bash
cd server && npm test
cd ../client && npm run build
```

## Documentation
- [API Reference](docs/API.md)
- [Database Schema](docs/DATABASE.md)
- [Payment Gateway Setup (Razorpay)](docs/PAYMENT_SETUP.md)
- [Deployment Guide (Vercel + Render + MongoDB Atlas)](docs/DEPLOYMENT.md)
