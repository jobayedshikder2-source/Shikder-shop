# SHIKDER SHOP

A liquid water-glass, single-vendor e-commerce platform built for **Bangladesh** with React 19, TypeScript, Tailwind CSS v4, Framer Motion, Firebase Authentication, an authoritative Express backend (`data/store.json`), automated bilingual order confirmation emails, and Progressive Web App (PWA) support.

## Features
- **Water Glass Design System**: Light & Dark mode with customizable accent color, corner radius, and blur intensity from **Admin → Website Settings**.
- **Bilingual Support**: Live **English** and **Bengali (`বাংলা`)** switching.
- **Bangladesh Configuration**: BDT (`৳`) currency, Division/District/Upazila cascading checkout, Bangladeshi mobile number validation (`01[3-9]XXXXXXXX`), configurable Dhaka/Outside Dhaka delivery rates, and Cash on Delivery active. Online gateways (`bKash`, `Nagad`, `SSLCommerz`) remain locked disabled on the server until official merchant credentials and verification endpoints are configured.
- **Complete Storefront**: Homepage slider, Flash Sale countdown, Voucher Center, Quick View modal, 3-item Compare bar, Recently Viewed, category & attribute filters, BD Delivery Estimator, Product Q&A, printable invoice, wishlist, cart, order history, privacy-preserving order tracking, notifications, FAQ, contact, and policies.
- **Real Authentication & Protected Owner Admin Dashboard**: Firebase Google Sign-In, Email/Password sign-in & registration, email verification, password reset, and account deletion. Every admin route (`/api/admin/*`, `/api/email-logs`, `/api/orders/confirm-email`) verifies a cryptographic Firebase ID token on the server and requires the verified owner account (`jobayedshikder2@gmail.com`).
- **Authoritative Backend & Security**: File-backed atomic store (`data/store.json`), server-computed prices/variants/stock/coupons/delivery fees, CSRF same-origin enforcement, sliding-window rate limits, hardened HTTP headers, and HTML/header sanitization.
- **Automated Bilingual Emails (`কনফার্ম অর্ডার`)**: Dispatches English & Bengali order confirmation emails to both the customer and owner via Resend (`RESEND_API_KEY`) or SMTP (`SMTP_*`) when an order is placed or moved to **Confirmed**. When mail credentials are not yet configured, attempts are recorded honestly in **Admin → Email Logs** as queued (`queued_needs_config`).
- **PWA Ready**: Web app manifest, custom icons (`192x192`, `512x512`, `maskable`, `apple-touch-icon`), safe caching excluding `/api/*`, in-app install button, and offline banner.

## Scripts
- `npm run dev` — Start Express + Vite development server on port 3000
- `npm run build` — Build production client bundle into `dist/`
- `npm start` — Run production Express server
- `npm run lint` — TypeScript check

## Production Configuration
1. **Firebase Console**: Enable **Google** and **Email/Password** under Authentication → Sign-in method, and authorize your deployment domain.
2. **Email Notifications**: Set `RESEND_API_KEY` and `MAIL_FROM` (or `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`) in your environment secrets to send live EN/বাংলা emails to customers and `jobayedshikder2@gmail.com`.
3. **Payment Gateways**: Add official `bKash`, `Nagad`, or `SSLCommerz` server-side verification credentials before unlocking online payment methods.
