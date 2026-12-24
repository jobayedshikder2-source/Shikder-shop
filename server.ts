import 'dotenv/config';
import express from 'express';
import crypto from 'crypto';
import path from 'path';
import {fileURLToPath} from 'url';
import nodemailer from 'nodemailer';
import {z} from 'zod';
import {createServer as createViteServer} from 'vite';
import {ADMIN_EMAIL, optionalAuth, requireAdmin, requireAuth} from './server/auth.ts';
import {getPublicStoreView, getServerStore, saveServerStore} from './server/store.ts';
import type {EmailLogEntry, Order, OrderStatus, Product, Review, ReturnRequest, UserProfile} from './src/types/shop.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.set('trust proxy', 1);
const PORT = Number(process.env.PORT || 3000);

// ---------------------------------------------------------------------------
// Security Headers & Safeguards
// ---------------------------------------------------------------------------
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  if (req.path.startsWith('/api/')) {
    res.setHeader('Cache-Control', 'no-store');
  }
  next();
});
app.use(express.json({limit: '256kb'}));

// Origin verification for state-changing API requests (CSRF safeguard)
function verifySameOrigin(req: express.Request, res: express.Response, next: express.NextFunction) {
  const origin = req.get('origin');
  if (!origin) return next();
  try {
    const originHost = new URL(origin).host.toLowerCase();
    const expectedHost = (req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim().toLowerCase();
    if (expectedHost && originHost !== expectedHost) {
      return res.status(403).json({error: 'Cross-origin request blocked.'});
    }
    return next();
  } catch {
    return res.status(403).json({error: 'Invalid request origin.'});
  }
}

// Bounded sliding-window rate limiter per IP + route
const MAX_RATE_BUCKETS = 5000;
const rateBuckets = new Map<string, {count: number; resetAt: number}>();
function rateLimit(maxPerMin = 40) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const key = `${req.ip || 'unknown'}:${req.method}:${req.path}`;
    const now = Date.now();
    if (rateBuckets.size > MAX_RATE_BUCKETS) {
      for (const [k, v] of rateBuckets) {
        if (now > v.resetAt) rateBuckets.delete(k);
      }
    }
    const current = rateBuckets.get(key);
    if (!current || now > current.resetAt) {
      rateBuckets.set(key, {count: 1, resetAt: now + 60000});
      return next();
    }
    if (current.count >= maxPerMin) {
      return res.status(429).json({error: 'Too many requests. Please wait a moment and try again.'});
    }
    current.count += 1;
    next();
  };
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function stripHeaderControl(value: string): string {
  return value.replace(/[\r\n\0]+/g, ' ').trim();
}

function isSafeUrl(url: string): boolean {
  if (!url) return true;
  if (url.startsWith('/src/assets/') || url.startsWith('/')) return !url.startsWith('//');
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function recordAdminLog(actor: string, action: string, entity: string, detail: string) {
  const store = getServerStore();
  store.adminLogs.unshift({
    id: `log-${crypto.randomBytes(5).toString('hex')}`,
    actor,
    action,
    entity,
    detail,
    createdAt: new Date().toISOString(),
  });
}

function upsertCustomer(user: UserProfile) {
  const store = getServerStore();
  const idx = store.customers.findIndex((c) => c.id === user.id || (user.email && c.email.toLowerCase() === user.email.toLowerCase()));
  if (idx >= 0) {
    store.customers[idx] = {
      ...store.customers[idx],
      ...user,
      role: user.email.toLowerCase() === ADMIN_EMAIL && user.emailVerified ? 'admin' : 'customer',
    };
  } else {
    store.customers.unshift(user);
  }
}

function pushServerNotification(n: {audience: 'customer' | 'admin' | 'all'; userId?: string; title: string; message: string; category: 'order' | 'promo' | 'system' | 'stock' | 'return'}) {
  const store = getServerStore();
  store.notifications.unshift({
    ...n,
    id: `notif-${crypto.randomBytes(5).toString('hex')}`,
    read: false,
    createdAt: new Date().toISOString(),
  });
}

function recomputeProductRating(productId: string) {
  const store = getServerStore();
  const product = store.products.find((p) => p.id === productId);
  if (!product) return;
  const approved = store.reviews.filter((r) => r.productId === productId && r.status === 'approved');
  product.reviewCount = approved.length;
  product.rating = approved.length > 0 ? Number((approved.reduce((s, r) => s + r.rating, 0) / approved.length).toFixed(1)) : 0;
}

// ---------------------------------------------------------------------------
// Automated Bilingual (EN + BN) Email Dispatcher
// ---------------------------------------------------------------------------
const EMAIL_FROM = process.env.EMAIL_FROM || 'SHIKDER SHOP <no-reply@shikdershop.com>';

function isEmailProviderConfigured() {
  return Boolean(process.env.RESEND_API_KEY?.trim() || process.env.SMTP_HOST?.trim());
}

function getEmailProviderName(): 'resend' | 'smtp' | 'none' {
  if (process.env.RESEND_API_KEY?.trim()) return 'resend';
  if (process.env.SMTP_HOST?.trim()) return 'smtp';
  return 'none';
}

function buildOrderEmailHtml(order: Order, trigger: 'order_placed' | 'order_confirmed', audience: 'customer' | 'admin'): string {
  const heading =
    trigger === 'order_confirmed'
      ? audience === 'customer'
        ? 'আপনার অর্ডার কনফার্ম হয়েছে · Order Confirmed'
        : `নতুন অর্ডার কনফার্মড · ${escapeHtml(order.id)}`
      : audience === 'customer'
        ? 'অর্ডার গ্রহণ করা হয়েছে · Order Received'
        : `নতুন অর্ডার এসেছে · ${escapeHtml(order.id)}`;

  const intro =
    audience === 'customer'
      ? `Dear ${escapeHtml(order.customerName)}, thank you for shopping with SHIKDER SHOP. Your order <strong>${escapeHtml(order.id)}</strong> is ${trigger === 'order_confirmed' ? 'confirmed and being prepared for dispatch' : 'received and awaiting phone verification'}.`
      : `Admin Alert: Order <strong>${escapeHtml(order.id)}</strong> for <strong>${escapeHtml(order.customerName)}</strong> (${escapeHtml(order.phone)}) has been ${trigger === 'order_confirmed' ? 'confirmed' : 'placed'}.`;

  const rows = order.items
    .map(
      (item) => `
      <tr>
        <td style="padding:8px 0;border-bottom:1px solid #e2e8f0;font-size:13px;">${escapeHtml(item.name)}${item.sku ? ` <span style="color:#64748b;">(${escapeHtml(item.sku)})</span>` : ''}</td>
        <td style="padding:8px 0;border-bottom:1px solid #e2e8f0;font-size:13px;text-align:center;">${Number(item.quantity)}</td>
        <td style="padding:8px 0;border-bottom:1px solid #e2e8f0;font-size:13px;text-align:right;font-family:monospace;">৳${Math.round(item.lineTotal).toLocaleString('en-US')}</td>
      </tr>`,
    )
    .join('');

  return `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#e5f2f9;font-family:system-ui,-apple-system,sans-serif;color:#062133;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #bae6fd;">
      <div style="background:linear-gradient(135deg,#0284c7,#0369a1);padding:20px 24px;color:#ffffff;">
        <div style="font-size:12px;letter-spacing:0.08em;opacity:0.9;">SHIKDER SHOP · BANGLADESH</div>
        <h1 style="margin:6px 0 0;font-size:20px;font-weight:700;">${heading}</h1>
      </div>
      <div style="padding:24px;">
        <p style="margin:0 0 16px;font-size:14px;line-height:1.6;">${intro}</p>
        <div style="background:#f0f9ff;border:1px solid #bae6fd;border-radius:12px;padding:12px 16px;font-size:13px;margin-bottom:18px;">
          <div><strong>Order ID:</strong> ${escapeHtml(order.id)}</div>
          <div><strong>Phone:</strong> ${escapeHtml(order.phone)}</div>
          <div><strong>Delivery:</strong> ${escapeHtml(order.fullAddress)}, ${escapeHtml(order.district)}, ${escapeHtml(order.division)}</div>
          <div><strong>Payment:</strong> ${escapeHtml(order.paymentMethod.toUpperCase())}</div>
          ${order.trackingNumber ? `<div><strong>Tracking:</strong> ${escapeHtml(order.trackingNumber)}</div>` : ''}
        </div>
        <table style="width:100%;border-collapse:collapse;margin-bottom:16px;">
          <thead>
            <tr>
              <th style="text-align:left;font-size:12px;color:#475569;padding-bottom:6px;border-bottom:1px solid #cbd5e1;">Item</th>
              <th style="text-align:center;font-size:12px;color:#475569;padding-bottom:6px;border-bottom:1px solid #cbd5e1;">Qty</th>
              <th style="text-align:right;font-size:12px;color:#475569;padding-bottom:6px;border-bottom:1px solid #cbd5e1;">Total</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
        <div style="font-size:13px;line-height:1.8;text-align:right;">
          <div>Subtotal: <strong>৳${Math.round(order.subtotal).toLocaleString('en-US')}</strong></div>
          ${order.discount > 0 ? `<div style="color:#047857;">Discount: <strong>−৳${Math.round(order.discount).toLocaleString('en-US')}</strong></div>` : ''}
          <div>Delivery: <strong>${order.deliveryCharge === 0 ? 'Free' : `৳${Math.round(order.deliveryCharge).toLocaleString('en-US')}`}</strong></div>
          <div style="font-size:16px;margin-top:4px;border-top:1px solid #cbd5e1;padding-top:6px;">Grand Total: <strong>৳${Math.round(order.total).toLocaleString('en-US')}</strong></div>
        </div>
      </div>
    </div>
  </body>
</html>`;
}

function buildOrderEmailText(order: Order, trigger: 'order_placed' | 'order_confirmed'): string {
  const lines = order.items.map((i) => `- ${i.name} x${i.quantity} = BDT ${Math.round(i.lineTotal)}`);
  return [
    `SHIKDER SHOP - Order ${order.id} (${trigger === 'order_confirmed' ? 'Confirmed / কনফার্ম অর্ডার' : 'Received'})`,
    `Customer: ${order.customerName} (${order.phone})`,
    `Address: ${order.fullAddress}, ${order.district}, ${order.division}`,
    ...lines,
    `Subtotal: BDT ${Math.round(order.subtotal)}`,
    order.discount > 0 ? `Discount: -BDT ${Math.round(order.discount)}` : '',
    `Delivery: BDT ${Math.round(order.deliveryCharge)}`,
    `Total: BDT ${Math.round(order.total)}`,
    `Payment: ${order.paymentMethod.toUpperCase()}`,
  ]
    .filter(Boolean)
    .join('\n');
}

async function sendSingleEmail(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<{provider: 'resend' | 'smtp' | 'none'; ok: boolean; error?: string}> {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const smtpHost = process.env.SMTP_HOST?.trim();

  if (resendKey) {
    try {
      const resp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: stripHeaderControl(EMAIL_FROM),
          to: [stripHeaderControl(params.to)],
          subject: stripHeaderControl(params.subject),
          html: params.html,
          text: params.text,
        }),
      });
      if (!resp.ok) {
        const errBody = await resp.text();
        return {provider: 'resend', ok: false, error: `Resend HTTP ${resp.status}: ${errBody.slice(0, 140)}`};
      }
      return {provider: 'resend', ok: true};
    } catch (err) {
      return {provider: 'resend', ok: false, error: err instanceof Error ? err.message : 'Resend request failed'};
    }
  }

  if (smtpHost) {
    try {
      const port = Number(process.env.SMTP_PORT || 587);
      const secure = process.env.SMTP_SECURE === 'true' || port === 465;
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port,
        secure,
        auth: process.env.SMTP_USER
          ? {user: process.env.SMTP_USER, pass: process.env.SMTP_PASS || ''}
          : undefined,
      });
      await transporter.sendMail({
        from: stripHeaderControl(EMAIL_FROM),
        to: stripHeaderControl(params.to),
        subject: stripHeaderControl(params.subject),
        text: params.text,
        html: params.html,
      });
      return {provider: 'smtp', ok: true};
    } catch (err) {
      return {provider: 'smtp', ok: false, error: err instanceof Error ? err.message : 'SMTP send failed'};
    }
  }

  return {
    provider: 'none',
    ok: false,
    error: 'Set RESEND_API_KEY or SMTP_HOST/SMTP_USER/SMTP_PASS in server secrets to enable live emails.',
  };
}

async function dispatchOrderEmails(order: Order, trigger: 'order_placed' | 'order_confirmed'): Promise<EmailLogEntry> {
  const adminEmail = stripHeaderControl(ADMIN_EMAIL);
  const customerEmail = stripHeaderControl(order.email);
  const subjectPrefix = trigger === 'order_confirmed' ? 'অর্ডার কনফার্ম হয়েছে' : 'অর্ডার গৃহীত হয়েছে';
  const subject = `${subjectPrefix} · ${order.id} — SHIKDER SHOP`;
  const text = buildOrderEmailText(order, trigger);

  const custRes = await sendSingleEmail({
    to: customerEmail,
    subject,
    html: buildOrderEmailHtml(order, trigger, 'customer'),
    text,
  });

  const adminRes = await sendSingleEmail({
    to: adminEmail,
    subject: `[ADMIN] ${subject}`,
    html: buildOrderEmailHtml(order, trigger, 'admin'),
    text,
  });

  let status: EmailLogEntry['status'] = 'queued_needs_config';
  let detail = '';
  if (custRes.provider === 'none') {
    status = 'queued_needs_config';
    detail = custRes.error || 'Email provider not configured.';
  } else if (custRes.ok && adminRes.ok) {
    status = 'sent';
    detail = `Delivered to customer (${customerEmail}) and admin (${adminEmail}).`;
  } else {
    status = 'failed';
    detail = [custRes.error, adminRes.error].filter(Boolean).join(' | ') || 'One or more email deliveries failed.';
  }

  const entry: EmailLogEntry = {
    id: `eml-${crypto.randomBytes(6).toString('hex')}`,
    orderId: order.id,
    trigger,
    customerEmail,
    adminEmail,
    subject,
    provider: custRes.provider,
    status,
    detail,
    createdAt: new Date().toISOString(),
  };

  const store = getServerStore();
  store.emailLogs.unshift(entry);
  saveServerStore();
  return entry;
}

// ---------------------------------------------------------------------------
// Zod Validation Schemas
// ---------------------------------------------------------------------------
const bdPhoneRegex = /^(\+?88)?01[3-9]\d{8}$/;

const OrderPlacementSchema = z.object({
  idempotencyKey: z.string().min(8).max(120),
  customerName: z.string().trim().min(2).max(100),
  phone: z.string().trim().refine((val) => bdPhoneRegex.test(val.replace(/[\s-]/g, '')), {
    message: 'Enter a valid Bangladeshi mobile number (e.g. 017XXXXXXXX).',
  }),
  email: z.string().trim().email().max(120),
  division: z.string().trim().min(2).max(60),
  district: z.string().trim().min(2).max(60),
  upazila: z.string().trim().min(2).max(80),
  area: z.string().trim().min(2).max(120),
  fullAddress: z.string().trim().min(5).max(300),
  instructions: z.string().trim().max(300).optional(),
  paymentMethod: z.enum(['cod', 'bkash', 'nagad', 'sslcommerz']),
  deliverySpeed: z.enum(['standard', 'express']).default('standard'),
  couponCode: z.string().trim().max(40).optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1).max(80),
        variantId: z.string().max(80).optional(),
        quantity: z.number().int().min(1).max(20),
      }),
    )
    .min(1)
    .max(30),
});

const ProductSchema = z.object({
  id: z.string().min(1).max(80),
  name: z.string().trim().min(1).max(160),
  nameBn: z.string().trim().max(160).default(''),
  slug: z.string().trim().min(1).max(160),
  sku: z.string().trim().min(1).max(80),
  shortDescription: z.string().trim().max(300).default(''),
  description: z.string().trim().max(4000).default(''),
  categoryId: z.string().min(1).max(80),
  brandId: z.string().min(1).max(80),
  regularPrice: z.number().nonnegative().max(10_000_000),
  discountedPrice: z.number().nonnegative().max(10_000_000).nullable(),
  images: z.array(z.string().max(500).refine(isSafeUrl, 'Invalid image URL')).max(10).default([]),
  videoUrl: z.string().max(500).refine(isSafeUrl, 'Invalid video URL').optional(),
  svgArt: z.enum(['earbuds', 'wallet', 'lamp', 'fragrance', 'keyboard', 'bag']).optional(),
  variants: z
    .array(
      z.object({
        id: z.string().max(80),
        size: z.string().max(60),
        color: z.string().max(60),
        colorHex: z.string().max(20),
        stock: z.number().int().nonnegative().max(100_000),
        priceDelta: z.number().min(-100_000).max(100_000).optional(),
      }),
    )
    .max(40)
    .default([]),
  stock: z.number().int().nonnegative().max(100_000),
  specifications: z
    .array(z.object({label: z.string().max(80), value: z.string().max(200)}))
    .max(30)
    .default([]),
  shippingInfo: z.string().max(300).default('Dispatched from Dhaka.'),
  featured: z.boolean().default(false),
  trending: z.boolean().default(false),
  bestSeller: z.boolean().default(false),
  newArrival: z.boolean().default(true),
  flashSale: z.boolean().default(false),
  active: z.boolean().default(true),
  seoTitle: z.string().max(180).default(''),
  seoDescription: z.string().max(320).default(''),
  createdAt: z.string().max(60).optional(),
});

const ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
  'Return Requested',
  'Returned',
  'Refunded',
] as const;

// ---------------------------------------------------------------------------
// Public Storefront Routes
// ---------------------------------------------------------------------------
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    mode: 'firebase-auth-express-store',
    emailConfigured: isEmailProviderConfigured(),
  });
});

app.get('/api/store/public', rateLimit(60), (_req, res) => {
  res.json(getPublicStoreView(getServerStore()));
});

app.post('/api/coupons/validate', verifySameOrigin, rateLimit(30), (req, res) => {
  const schema = z.object({
    code: z.string().trim().min(1).max(40),
    subtotal: z.number().nonnegative().max(100_000_000),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({error: 'Invalid coupon request.'});
  }
  const store = getServerStore();
  const code = parsed.data.code.toUpperCase();
  const coupon = store.coupons.find((c) => c.code.toUpperCase() === code && c.active);
  if (!coupon) {
    return res.status(404).json({error: 'Coupon code not found or inactive.'});
  }
  if (new Date(coupon.expiresAt).getTime() < Date.now()) {
    return res.status(400).json({error: 'This coupon has expired.'});
  }
  if (coupon.usedCount >= coupon.usageLimit) {
    return res.status(400).json({error: 'This coupon has reached its usage limit.'});
  }
  if (parsed.data.subtotal < coupon.minPurchase) {
    return res.status(400).json({
      error: `Minimum purchase of ৳${coupon.minPurchase.toLocaleString('en-US')} required for ${coupon.code}.`,
    });
  }
  const rawDiscount = coupon.type === 'percentage' ? (parsed.data.subtotal * coupon.value) / 100 : coupon.value;
  const discount = Math.round(coupon.maxDiscount ? Math.min(rawDiscount, coupon.maxDiscount) : rawDiscount);
  return res.json({valid: true, code: coupon.code, discount});
});

// Authoritative Order Placement (computes EVERY price, stock check, coupon, and delivery fee on the server!)
app.post('/api/orders', verifySameOrigin, optionalAuth, rateLimit(15), async (req, res) => {
  const parsed = OrderPlacementSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Please check all checkout fields.',
    });
  }

  const data = parsed.data;
  const store = getServerStore();

  if (data.paymentMethod !== 'cod') {
    const gateway = store.payments[data.paymentMethod];
    if (!gateway?.enabled || !gateway?.configured) {
      return res.status(400).json({
        error: `${data.paymentMethod.toUpperCase()} is disabled until official merchant credentials and server verification are configured.`,
      });
    }
  }

  const existingOrderId = store.idempotencyMap[data.idempotencyKey];
  if (existingOrderId) {
    return res.status(409).json({
      error: 'Duplicate order prevented. This order was already submitted.',
      orderId: existingOrderId,
    });
  }

  // Validate and price EVERY line item strictly against the authoritative server store
  let subtotal = 0;
  const snapshots: Order['items'] = [];
  const stockAdjustments: {product: Product; variantId?: string; qty: number}[] = [];

  for (const reqItem of data.items) {
    const product = store.products.find((p) => p.id === reqItem.productId && p.active);
    if (!product) {
      return res.status(400).json({error: 'One or more items in your cart are no longer available.'});
    }
    const variant = reqItem.variantId
      ? product.variants.find((v) => v.id === reqItem.variantId)
      : product.variants[0];
    const available = variant ? variant.stock : product.stock;
    if (reqItem.quantity > available) {
      return res.status(409).json({
        error: `Only ${available} unit(s) left in stock for ${product.name}.`,
      });
    }
    const basePrice = product.discountedPrice ?? product.regularPrice;
    const unitPrice = Math.max(0, Math.round(basePrice + (variant?.priceDelta ?? 0)));
    const lineTotal = unitPrice * reqItem.quantity;
    subtotal += lineTotal;
    snapshots.push({
      productId: product.id,
      name: product.name,
      sku: product.sku,
      image: product.images[0] || '',
      size: variant?.size,
      color: variant?.color,
      unitPrice,
      quantity: reqItem.quantity,
      lineTotal,
    });
    stockAdjustments.push({product, variantId: variant?.id, qty: reqItem.quantity});
  }

  // Validate coupon strictly against server store
  let discount = 0;
  let appliedCouponCode: string | undefined;
  let matchedCoupon = undefined;
  if (data.couponCode) {
    const normalized = data.couponCode.toUpperCase();
    const coupon = store.coupons.find((c) => c.code.toUpperCase() === normalized && c.active);
    if (
      coupon &&
      new Date(coupon.expiresAt).getTime() >= Date.now() &&
      coupon.usedCount < coupon.usageLimit &&
      subtotal >= coupon.minPurchase
    ) {
      const raw = coupon.type === 'percentage' ? (subtotal * coupon.value) / 100 : coupon.value;
      discount = Math.round(coupon.maxDiscount ? Math.min(raw, coupon.maxDiscount) : raw);
      appliedCouponCode = coupon.code;
      matchedCoupon = coupon;
    }
  }

  const isDhaka = data.district.toLowerCase() === 'dhaka';
  let deliveryCharge = 0;
  if (data.deliverySpeed === 'express' && isDhaka) {
    deliveryCharge = store.shipping.expressDhaka;
  } else if (subtotal - discount >= store.shipping.freeDeliveryThreshold) {
    deliveryCharge = 0;
  } else {
    deliveryCharge = isDhaka ? store.shipping.insideDhaka : store.shipping.outsideDhaka;
  }

  const total = Math.max(0, subtotal - discount + deliveryCharge);
  const now = new Date().toISOString();
  const orderId = `SHK-${new Date().getFullYear()}-${crypto.randomInt(1000, 9999)}`;

  // Atomically commit stock decrement, coupon count, idempotency key, and order record
  for (const adj of stockAdjustments) {
    adj.product.stock = Math.max(0, adj.product.stock - adj.qty);
    if (adj.variantId) {
      const v = adj.product.variants.find((item) => item.id === adj.variantId);
      if (v) v.stock = Math.max(0, v.stock - adj.qty);
    }
  }
  if (matchedCoupon) {
    matchedCoupon.usedCount += 1;
  }

  const order: Order = {
    id: orderId,
    idempotencyKey: data.idempotencyKey,
    userId: req.authUser?.uid || 'guest',
    customerName: data.customerName,
    phone: data.phone,
    email: data.email.toLowerCase(),
    division: data.division,
    district: data.district,
    upazila: data.upazila,
    area: data.area,
    fullAddress: data.fullAddress,
    instructions: data.instructions || undefined,
    items: snapshots,
    subtotal,
    discount,
    couponCode: appliedCouponCode,
    deliveryCharge,
    total,
    paymentMethod: data.paymentMethod,
    paymentStatus: 'Unpaid',
    status: 'Pending',
    timeline: [
      {
        status: 'Pending',
        note: 'Order verified on server and awaiting confirmation.',
        actor: 'System',
        at: now,
      },
    ],
    createdAt: now,
    updatedAt: now,
  };

  store.idempotencyMap[data.idempotencyKey] = orderId;
  store.orders.unshift(order);
  pushServerNotification({
    audience: 'customer',
    userId: order.userId,
    title: `Order ${order.id} Received`,
    message: `Total ৳${order.total.toLocaleString('en-US')} via Cash on Delivery. We will confirm shortly.`,
    category: 'order',
  });
  pushServerNotification({
    audience: 'admin',
    title: `New Order ${order.id}`,
    message: `${order.customerName} (${order.district}) placed an order for ৳${order.total.toLocaleString('en-US')}.`,
    category: 'order',
  });
  saveServerStore();

  const emailDispatch = await dispatchOrderEmails(order, 'order_placed');

  return res.status(201).json({
    order,
    emailDispatch,
  });
});

// Privacy-preserving public order tracking (full address/phone only when verified)
app.post('/api/orders/track', verifySameOrigin, optionalAuth, rateLimit(25), (req, res) => {
  const schema = z.object({
    orderId: z.string().trim().min(4).max(40),
    phone: z.string().trim().max(30).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({error: 'Enter a valid Order ID.'});
  }
  const store = getServerStore();
  const order = store.orders.find((o) => o.id.toLowerCase() === parsed.data.orderId.toLowerCase());
  if (!order) {
    return res.status(404).json({error: 'No order found with that Order ID.'});
  }

  const normalizedInputPhone = (parsed.data.phone || '').replace(/\D/g, '');
  const normalizedOrderPhone = order.phone.replace(/\D/g, '');
  const isOwner = Boolean(
    req.authUser &&
      (req.authUser.isAdmin ||
        req.authUser.uid === order.userId ||
        (req.authUser.emailVerified && req.authUser.email === order.email.toLowerCase())),
  );
  const phoneVerified = Boolean(
    normalizedInputPhone.length >= 6 && normalizedOrderPhone.endsWith(normalizedInputPhone.slice(-6)),
  );

  if (isOwner || phoneVerified) {
    return res.json({verified: true, order});
  }
  return res.json({
    verified: false,
    order: {
      id: order.id,
      status: order.status,
      district: order.district,
      division: order.division,
      trackingNumber: order.trackingNumber,
      courier: order.courier,
      timeline: order.timeline,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    },
  });
});

// Contact form (persisted)
app.post('/api/contact', verifySameOrigin, rateLimit(15), (req, res) => {
  const schema = z.object({
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().email().max(120),
    subject: z.string().trim().min(2).max(120),
    message: z.string().trim().min(10).max(1500),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({error: parsed.error.issues[0]?.message || 'Please complete all fields.'});
  }
  const store = getServerStore();
  const ticketId = `TKT-${crypto.randomInt(100000, 999999)}`;
  store.contactTickets.unshift({
    id: ticketId,
    name: parsed.data.name,
    email: parsed.data.email.toLowerCase(),
    subject: parsed.data.subject,
    message: parsed.data.message,
    createdAt: new Date().toISOString(),
  });
  pushServerNotification({
    audience: 'admin',
    title: `Support Inquiry ${ticketId}`,
    message: `${parsed.data.name}: ${parsed.data.subject}`,
    category: 'system',
  });
  saveServerStore();
  return res.status(201).json({ok: true, ticketId});
});

// Newsletter subscription (persisted)
app.post('/api/newsletter', verifySameOrigin, rateLimit(20), (req, res) => {
  const schema = z.object({email: z.string().trim().email().max(120)});
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({error: 'Please enter a valid email address.'});
  }
  const store = getServerStore();
  const email = parsed.data.email.toLowerCase();
  if (!store.newsletterSubscribers.some((s) => s.email === email)) {
    store.newsletterSubscribers.unshift({
      id: `sub-${crypto.randomBytes(5).toString('hex')}`,
      email,
      createdAt: new Date().toISOString(),
    });
    saveServerStore();
  }
  return res.status(201).json({ok: true, email});
});

// ---------------------------------------------------------------------------
// Authenticated Customer Routes (Verified Firebase ID Token Required)
// ---------------------------------------------------------------------------
app.post('/api/auth/sync', verifySameOrigin, requireAuth, rateLimit(30), (req, res) => {
  const u = req.authUser!;
  const schema = z.object({
    name: z.string().trim().max(100).optional(),
    phone: z.string().trim().max(30).optional(),
    division: z.string().trim().max(60).optional(),
    district: z.string().trim().max(60).optional(),
    upazila: z.string().trim().max(80).optional(),
    address: z.string().trim().max(300).optional(),
  });
  const parsed = schema.safeParse(req.body || {});
  const patch = parsed.success ? parsed.data : {};

  const store = getServerStore();
  const existing = store.customers.find((c) => c.id === u.uid);
  const profile: UserProfile = {
    id: u.uid,
    name: patch.name || existing?.name || u.name,
    email: u.email,
    phone: patch.phone ?? existing?.phone ?? '',
    photoUrl: u.picture || existing?.photoUrl,
    division: patch.division ?? existing?.division,
    district: patch.district ?? existing?.district,
    upazila: patch.upazila ?? existing?.upazila,
    address: patch.address ?? existing?.address,
    role: u.isAdmin ? 'admin' : 'customer',
    emailVerified: u.emailVerified,
    createdAt: existing?.createdAt || new Date().toISOString(),
  };
  upsertCustomer(profile);
  saveServerStore();
  return res.json({profile});
});

app.delete('/api/auth/account', verifySameOrigin, requireAuth, rateLimit(10), (req, res) => {
  const store = getServerStore();
  store.customers = store.customers.filter((c) => c.id !== req.authUser!.uid);
  saveServerStore();
  return res.json({ok: true});
});

app.get('/api/orders/mine', requireAuth, rateLimit(40), (req, res) => {
  const u = req.authUser!;
  const store = getServerStore();
  const orders = u.isAdmin
    ? store.orders
    : store.orders.filter(
        (o) =>
          o.userId === u.uid ||
          (u.emailVerified && o.email.toLowerCase() === u.email.toLowerCase()),
      );
  return res.json({orders});
});

app.post('/api/orders/:id/return-request', verifySameOrigin, requireAuth, rateLimit(15), (req, res) => {
  const schema = z.object({
    type: z.enum(['cancel', 'return', 'refund']),
    reason: z.string().trim().min(5).max(500),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({error: 'Please provide a clear reason (at least 5 characters).'});
  }
  const store = getServerStore();
  const order = store.orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({error: 'Order not found.'});
  const u = req.authUser!;
  if (!u.isAdmin && order.userId !== u.uid && !(u.emailVerified && order.email.toLowerCase() === u.email)) {
    return res.status(403).json({error: 'You do not have permission to modify this order.'});
  }

  const returnReq: ReturnRequest = {
    id: `ret-${crypto.randomBytes(5).toString('hex')}`,
    orderId: order.id,
    userId: u.uid,
    customerName: order.customerName,
    type: parsed.data.type,
    reason: parsed.data.reason,
    amount: order.total,
    status: 'Pending',
    createdAt: new Date().toISOString(),
  };
  store.returns.unshift(returnReq);
  if (parsed.data.type === 'return') {
    order.status = 'Return Requested';
    order.timeline.push({status: 'Return Requested', note: parsed.data.reason, actor: u.name, at: returnReq.createdAt});
    order.updatedAt = returnReq.createdAt;
  }
  pushServerNotification({
    audience: 'admin',
    title: `${parsed.data.type.toUpperCase()} Request · ${order.id}`,
    message: `${order.customerName}: ${parsed.data.reason}`,
    category: 'return',
  });
  saveServerStore();
  return res.status(201).json({returnRequest: returnReq, order});
});

app.post('/api/products/:id/reviews', verifySameOrigin, requireAuth, rateLimit(15), (req, res) => {
  const schema = z.object({
    rating: z.number().int().min(1).max(5),
    title: z.string().trim().min(2).max(120),
    comment: z.string().trim().min(5).max(1200),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({error: parsed.error.issues[0]?.message || 'Please complete your review.'});
  }
  const store = getServerStore();
  const product = store.products.find((p) => p.id === req.params.id);
  if (!product) return res.status(404).json({error: 'Product not found.'});

  const u = req.authUser!;
  const hasOrdered = store.orders.some(
    (o) =>
      (o.userId === u.uid || (u.emailVerified && o.email.toLowerCase() === u.email)) &&
      o.items.some((i) => i.productId === product.id),
  );
  const review: Review = {
    id: `rev-${crypto.randomBytes(5).toString('hex')}`,
    productId: product.id,
    userId: u.uid,
    userName: u.name,
    rating: parsed.data.rating,
    title: parsed.data.title,
    comment: parsed.data.comment,
    verifiedPurchase: hasOrdered,
    status: 'approved',
    createdAt: new Date().toISOString(),
  };
  store.reviews.unshift(review);
  recomputeProductRating(product.id);
  saveServerStore();
  return res.status(201).json({review});
});

app.post('/api/products/:id/questions', verifySameOrigin, requireAuth, rateLimit(20), (req, res) => {
  const schema = z.object({question: z.string().trim().min(5).max(500)});
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({error: 'Please enter a question (at least 5 characters).'});
  }
  const store = getServerStore();
  const product = store.products.find((p) => p.id === req.params.id);
  if (!product) return res.status(404).json({error: 'Product not found.'});
  const q = {
    id: `q-${crypto.randomBytes(5).toString('hex')}`,
    productId: product.id,
    userName: req.authUser!.name,
    question: parsed.data.question,
    createdAt: new Date().toISOString(),
  };
  store.questions = [q, ...(store.questions || [])];
  pushServerNotification({
    audience: 'admin',
    title: `New Question on ${product.name}`,
    message: q.question,
    category: 'system',
  });
  saveServerStore();
  return res.status(201).json({question: q});
});

// ---------------------------------------------------------------------------
// Protected Owner/Admin Routes (Verified Firebase Owner Email Required)
// ---------------------------------------------------------------------------
app.get('/api/admin/state', requireAdmin, rateLimit(40), (_req, res) => {
  const store = getServerStore();
  return res.json({
    store: {
      products: store.products,
      categories: store.categories,
      brands: store.brands,
      reviews: store.reviews,
      questions: store.questions || [],
      coupons: store.coupons,
      banners: store.banners,
      orders: store.orders,
      returns: store.returns,
      notifications: store.notifications,
      customers: store.customers,
      newsletterSubscribers: store.newsletterSubscribers,
      adminLogs: store.adminLogs,
      emailLogs: store.emailLogs,
      shipping: store.shipping,
      payments: store.payments,
      settings: store.settings,
      flashSaleEndsAt: store.flashSaleEndsAt,
    },
    emailMeta: {
      configured: isEmailProviderConfigured(),
      provider: getEmailProviderName(),
      adminEmail: ADMIN_EMAIL,
    },
  });
});

app.post('/api/admin/products', verifySameOrigin, requireAdmin, (req, res) => {
  const parsed = ProductSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({error: parsed.error.issues[0]?.message || 'Invalid product.'});
  const store = getServerStore();
  const idx = store.products.findIndex((p) => p.id === parsed.data.id);
  const existing = idx >= 0 ? store.products[idx] : null;
  const saved: Product = {
    ...parsed.data,
    rating: existing?.rating ?? 0,
    reviewCount: existing?.reviewCount ?? 0,
    createdAt: parsed.data.createdAt || existing?.createdAt || new Date().toISOString(),
  };
  if (idx >= 0) store.products[idx] = saved;
  else store.products.unshift(saved);
  recordAdminLog(req.authUser!.name, 'Saved Product', 'products', `${saved.name} (${saved.sku})`);
  saveServerStore();
  return res.json({product: saved});
});

app.delete('/api/admin/products/:id', verifySameOrigin, requireAdmin, (req, res) => {
  const store = getServerStore();
  store.products = store.products.filter((p) => p.id !== req.params.id);
  recordAdminLog(req.authUser!.name, 'Deleted Product', 'products', req.params.id);
  saveServerStore();
  return res.json({ok: true});
});

app.post('/api/admin/categories', verifySameOrigin, requireAdmin, (req, res) => {
  const schema = z.object({
    id: z.string().min(1).max(80),
    name: z.string().trim().min(1).max(80),
    nameBn: z.string().trim().max(80).default(''),
    slug: z.string().trim().min(1).max(80),
    description: z.string().trim().max(300).default(''),
    featured: z.boolean().default(false),
    image: z.string().max(400).refine(isSafeUrl, 'Invalid URL').optional(),
    iconName: z.string().max(40).default('Package'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({error: 'Invalid category.'});
  const store = getServerStore();
  const idx = store.categories.findIndex((c) => c.id === parsed.data.id);
  if (idx >= 0) store.categories[idx] = parsed.data;
  else store.categories.push(parsed.data);
  recordAdminLog(req.authUser!.name, 'Saved Category', 'categories', parsed.data.name);
  saveServerStore();
  return res.json({category: parsed.data});
});

app.delete('/api/admin/categories/:id', verifySameOrigin, requireAdmin, (req, res) => {
  const store = getServerStore();
  store.categories = store.categories.filter((c) => c.id !== req.params.id);
  recordAdminLog(req.authUser!.name, 'Deleted Category', 'categories', req.params.id);
  saveServerStore();
  return res.json({ok: true});
});

app.post('/api/admin/brands', verifySameOrigin, requireAdmin, (req, res) => {
  const schema = z.object({
    id: z.string().min(1).max(80),
    name: z.string().trim().min(1).max(80),
    slug: z.string().trim().min(1).max(80),
    origin: z.string().trim().max(80).default('Bangladesh'),
    featured: z.boolean().default(true),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({error: 'Invalid brand.'});
  const store = getServerStore();
  const idx = store.brands.findIndex((b) => b.id === parsed.data.id);
  if (idx >= 0) store.brands[idx] = parsed.data;
  else store.brands.push(parsed.data);
  recordAdminLog(req.authUser!.name, 'Saved Brand', 'brands', parsed.data.name);
  saveServerStore();
  return res.json({brand: parsed.data});
});

app.delete('/api/admin/brands/:id', verifySameOrigin, requireAdmin, (req, res) => {
  const store = getServerStore();
  store.brands = store.brands.filter((b) => b.id !== req.params.id);
  recordAdminLog(req.authUser!.name, 'Deleted Brand', 'brands', req.params.id);
  saveServerStore();
  return res.json({ok: true});
});

app.post('/api/admin/coupons', verifySameOrigin, requireAdmin, (req, res) => {
  const schema = z.object({
    id: z.string().min(1).max(80),
    code: z.string().trim().min(2).max(40),
    type: z.enum(['percentage', 'fixed']),
    value: z.number().positive().max(100_000),
    minPurchase: z.number().nonnegative().max(1_000_000),
    maxDiscount: z.number().nonnegative().max(1_000_000).nullable(),
    expiresAt: z.string().max(60),
    usageLimit: z.number().int().positive().max(100_000),
    usedCount: z.number().int().nonnegative().default(0),
    perCustomerLimit: z.number().int().positive().max(100).default(2),
    active: z.boolean().default(true),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({error: 'Invalid coupon.'});
  const store = getServerStore();
  const normalized = {...parsed.data, code: parsed.data.code.toUpperCase()};
  const idx = store.coupons.findIndex((c) => c.id === normalized.id);
  if (idx >= 0) store.coupons[idx] = normalized;
  else store.coupons.unshift(normalized);
  recordAdminLog(req.authUser!.name, 'Saved Coupon', 'coupons', normalized.code);
  saveServerStore();
  return res.json({coupon: normalized});
});

app.delete('/api/admin/coupons/:id', verifySameOrigin, requireAdmin, (req, res) => {
  const store = getServerStore();
  store.coupons = store.coupons.filter((c) => c.id !== req.params.id);
  recordAdminLog(req.authUser!.name, 'Deleted Coupon', 'coupons', req.params.id);
  saveServerStore();
  return res.json({ok: true});
});

app.post('/api/admin/banners', verifySameOrigin, requireAdmin, (req, res) => {
  const schema = z.object({
    id: z.string().min(1).max(80),
    title: z.string().trim().min(1).max(160),
    titleBn: z.string().trim().max(160).default(''),
    subtitle: z.string().trim().max(320).default(''),
    subtitleBn: z.string().trim().max(320).default(''),
    ctaLabel: z.string().trim().max(60).default('Shop Now'),
    ctaLabelBn: z.string().trim().max(60).default('কিনুন'),
    targetRoute: z.string().max(40).default('products'),
    targetParam: z.string().max(80).optional(),
    image: z.string().max(500).refine(isSafeUrl, 'Invalid banner image URL'),
    placement: z.enum(['hero', 'promo']).default('hero'),
    active: z.boolean().default(true),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({error: 'Invalid banner.'});
  const store = getServerStore();
  const banner = parsed.data as typeof store.banners[number];
  const idx = store.banners.findIndex((b) => b.id === banner.id);
  if (idx >= 0) store.banners[idx] = banner;
  else store.banners.push(banner);
  recordAdminLog(req.authUser!.name, 'Saved Banner', 'banners', banner.title);
  saveServerStore();
  return res.json({banner});
});

app.delete('/api/admin/banners/:id', verifySameOrigin, requireAdmin, (req, res) => {
  const store = getServerStore();
  store.banners = store.banners.filter((b) => b.id !== req.params.id);
  recordAdminLog(req.authUser!.name, 'Deleted Banner', 'banners', req.params.id);
  saveServerStore();
  return res.json({ok: true});
});

app.patch('/api/admin/orders/:id/status', verifySameOrigin, requireAdmin, async (req, res) => {
  const schema = z.object({
    status: z.enum(ORDER_STATUSES),
    note: z.string().trim().max(300).default('Status updated by owner.'),
    trackingNumber: z.string().trim().max(80).optional(),
    courier: z.string().trim().max(80).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({error: 'Invalid status update.'});
  const store = getServerStore();
  const order = store.orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({error: 'Order not found.'});

  const now = new Date().toISOString();
  order.status = parsed.data.status as OrderStatus;
  if (parsed.data.trackingNumber) order.trackingNumber = parsed.data.trackingNumber;
  if (parsed.data.courier) order.courier = parsed.data.courier;
  order.timeline.push({status: order.status, note: parsed.data.note, actor: req.authUser!.name, at: now});
  order.updatedAt = now;

  recordAdminLog(req.authUser!.name, 'Updated Order Status', 'orders', `${order.id} -> ${order.status}`);
  pushServerNotification({
    audience: 'customer',
    userId: order.userId,
    title: `Order ${order.id}: ${order.status}`,
    message: parsed.data.note,
    category: 'order',
  });
  saveServerStore();

  let emailDispatch: EmailLogEntry | null = null;
  if (order.status === 'Confirmed') {
    emailDispatch = await dispatchOrderEmails(order, 'order_confirmed');
  }
  return res.json({order, emailDispatch});
});

app.patch('/api/admin/orders/:id/payment', verifySameOrigin, requireAdmin, (req, res) => {
  const store = getServerStore();
  const order = store.orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({error: 'Order not found.'});
  order.paymentStatus = 'Paid';
  order.updatedAt = new Date().toISOString();
  recordAdminLog(req.authUser!.name, 'Confirmed Payment', 'orders', `${order.id} marked Paid`);
  saveServerStore();
  return res.json({order});
});

app.patch('/api/admin/inventory/:id', verifySameOrigin, requireAdmin, (req, res) => {
  const schema = z.object({stock: z.number().int().min(0).max(100_000)});
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({error: 'Invalid stock quantity.'});
  const store = getServerStore();
  const product = store.products.find((p) => p.id === req.params.id);
  if (!product) return res.status(404).json({error: 'Product not found.'});
  product.stock = parsed.data.stock;
  recordAdminLog(req.authUser!.name, 'Adjusted Stock', 'inventory', `${product.id} -> ${product.stock}`);
  saveServerStore();
  return res.json({product});
});

app.patch('/api/admin/reviews/:id', verifySameOrigin, requireAdmin, (req, res) => {
  const schema = z.object({status: z.enum(['approved', 'pending', 'hidden'])});
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({error: 'Invalid review status.'});
  const store = getServerStore();
  const review = store.reviews.find((r) => r.id === req.params.id);
  if (!review) return res.status(404).json({error: 'Review not found.'});
  review.status = parsed.data.status;
  recomputeProductRating(review.productId);
  recordAdminLog(req.authUser!.name, 'Moderated Review', 'reviews', `${review.id} -> ${review.status}`);
  saveServerStore();
  return res.json({review});
});

app.delete('/api/admin/reviews/:id', verifySameOrigin, requireAdmin, (req, res) => {
  const store = getServerStore();
  const review = store.reviews.find((r) => r.id === req.params.id);
  store.reviews = store.reviews.filter((r) => r.id !== req.params.id);
  if (review) recomputeProductRating(review.productId);
  recordAdminLog(req.authUser!.name, 'Deleted Review', 'reviews', req.params.id);
  saveServerStore();
  return res.json({ok: true});
});

app.post('/api/admin/questions/:id/answer', verifySameOrigin, requireAdmin, (req, res) => {
  const schema = z.object({answer: z.string().trim().min(1).max(1000)});
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({error: 'Answer cannot be empty.'});
  const store = getServerStore();
  const q = (store.questions || []).find((item) => item.id === req.params.id);
  if (!q) return res.status(404).json({error: 'Question not found.'});
  q.answer = parsed.data.answer;
  q.answeredBy = req.authUser!.name;
  q.answeredAt = new Date().toISOString();
  recordAdminLog(req.authUser!.name, 'Answered Q&A', 'questions', q.id);
  saveServerStore();
  return res.json({question: q});
});

app.delete('/api/admin/questions/:id', verifySameOrigin, requireAdmin, (req, res) => {
  const store = getServerStore();
  store.questions = (store.questions || []).filter((item) => item.id !== req.params.id);
  recordAdminLog(req.authUser!.name, 'Deleted Q&A', 'questions', req.params.id);
  saveServerStore();
  return res.json({ok: true});
});

app.patch('/api/admin/returns/:id', verifySameOrigin, requireAdmin, (req, res) => {
  const schema = z.object({status: z.enum(['Pending', 'Approved', 'Rejected', 'Refunded'])});
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({error: 'Invalid return status.'});
  const store = getServerStore();
  const ret = store.returns.find((r) => r.id === req.params.id);
  if (!ret) return res.status(404).json({error: 'Return request not found.'});
  ret.status = parsed.data.status;
  recordAdminLog(req.authUser!.name, 'Updated Return', 'returns', `${ret.id} -> ${ret.status}`);
  saveServerStore();
  return res.json({returnRequest: ret});
});

app.post('/api/admin/notifications', verifySameOrigin, requireAdmin, (req, res) => {
  const schema = z.object({
    audience: z.enum(['customer', 'admin', 'all']).default('all'),
    title: z.string().trim().min(2).max(120),
    message: z.string().trim().min(2).max(500),
    category: z.enum(['order', 'promo', 'system', 'stock', 'return']).default('promo'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({error: 'Invalid notification.'});
  pushServerNotification(parsed.data);
  recordAdminLog(req.authUser!.name, 'Sent Broadcast', 'notifications', parsed.data.title);
  saveServerStore();
  return res.json({ok: true});
});

app.put('/api/admin/shipping', verifySameOrigin, requireAdmin, (req, res) => {
  const schema = z.object({
    insideDhaka: z.number().nonnegative().max(10_000),
    outsideDhaka: z.number().nonnegative().max(10_000),
    expressDhaka: z.number().nonnegative().max(10_000),
    freeDeliveryThreshold: z.number().nonnegative().max(1_000_000),
    estimatedDaysDhaka: z.string().max(60),
    estimatedDaysOutside: z.string().max(60),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({error: 'Invalid shipping settings.'});
  const store = getServerStore();
  store.shipping = parsed.data;
  recordAdminLog(req.authUser!.name, 'Updated Shipping', 'settings', `Dhaka ৳${parsed.data.insideDhaka}`);
  saveServerStore();
  return res.json({shipping: store.shipping});
});

app.put('/api/admin/payments', verifySameOrigin, requireAdmin, (req, res) => {
  const store = getServerStore();
  const schema = z.object({
    cod: z.object({enabled: z.boolean()}).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({error: 'Invalid payment settings.'});
  // Online gateways stay locked server-side until real merchant credentials are configured in env
  if (parsed.data.cod) store.payments.cod.enabled = parsed.data.cod.enabled;
  recordAdminLog(req.authUser!.name, 'Updated Payments', 'settings', 'Updated COD availability.');
  saveServerStore();
  return res.json({payments: store.payments});
});

app.put('/api/admin/settings', verifySameOrigin, requireAdmin, (req, res) => {
  const schema = z.object({
    brandName: z.string().trim().min(1).max(60),
    tagline: z.string().trim().max(200),
    taglineBn: z.string().trim().max(200),
    announcement: z.string().trim().max(240),
    announcementBn: z.string().trim().max(240),
    showAnnouncement: z.boolean(),
    accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    borderRadius: z.number().int().min(8).max(28),
    glassBlur: z.number().int().min(8).max(32),
    contactEmail: z.string().trim().email().max(120),
    contactPhone: z.string().trim().max(40),
    whatsappNumber: z.string().trim().max(24).optional().default('01931806697'),
    supportHours: z.string().trim().max(120).optional().default(''),
    contactIntro: z.string().trim().max(600).optional().default(''),
    aboutTitle: z.string().trim().max(120).optional().default('About SHIKDER SHOP'),
    aboutBody: z.string().trim().max(5000).optional().default(''),
    address: z.string().trim().max(240),
    showFlashSale: z.boolean(),
    showReviews: z.boolean(),
    showNewsletter: z.boolean(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({error: 'Invalid website settings.'});
  const store = getServerStore();
  store.settings = {
    ...store.settings,
    ...parsed.data,
  };
  recordAdminLog(req.authUser!.name, 'Updated Settings', 'settings', parsed.data.brandName);
  saveServerStore();
  return res.json({settings: store.settings});
});

// Trigger/resend confirmation email strictly from stored order (prevents open-relay spam!)
app.post('/api/orders/confirm-email', verifySameOrigin, requireAdmin, rateLimit(20), async (req, res) => {
  const schema = z.object({
    orderId: z.string().trim().min(4).max(40),
    trigger: z.enum(['order_placed', 'order_confirmed']).default('order_confirmed'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({error: 'Invalid order ID.'});
  const store = getServerStore();
  const order = store.orders.find((o) => o.id === parsed.data.orderId);
  if (!order) return res.status(404).json({error: 'Order not found on server.'});
  const emailDispatch = await dispatchOrderEmails(order, parsed.data.trigger);
  return res.status(200).json({ok: true, emailDispatch});
});

app.get('/api/email-logs', requireAdmin, rateLimit(30), (_req, res) => {
  const store = getServerStore();
  return res.json({
    configured: isEmailProviderConfigured(),
    provider: getEmailProviderName(),
    adminEmail: ADMIN_EMAIL,
    logs: store.emailLogs,
  });
});

async function start() {
  // Initialize persistent store on boot
  getServerStore();

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SHIKDER SHOP running securely on http://localhost:${PORT}`);
  });
}

start();
