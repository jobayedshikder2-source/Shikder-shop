export type Language = 'en' | 'bn';
export type ThemeMode = 'light' | 'dark';

export type RouteId =
  | 'home'
  | 'products'
  | 'categories'
  | 'product'
  | 'search'
  | 'cart'
  | 'wishlist'
  | 'checkout'
  | 'login'
  | 'register'
  | 'forgot-password'
  | 'profile'
  | 'orders'
  | 'tracking'
  | 'notifications'
  | 'contact'
  | 'about'
  | 'faq'
  | 'privacy'
  | 'terms'
  | 'returns'
  | 'admin';

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Packed'
  | 'Shipped'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled'
  | 'Return Requested'
  | 'Returned'
  | 'Refunded';

export type PaymentMethod = 'cod' | 'bkash' | 'nagad' | 'sslcommerz';

export interface ProductVariant {
  id: string;
  size: string;
  color: string;
  colorHex: string;
  stock: number;
  priceDelta?: number;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  name: string;
  nameBn: string;
  slug: string;
  sku: string;
  shortDescription: string;
  description: string;
  categoryId: string;
  brandId: string;
  regularPrice: number;
  discountedPrice: number | null;
  images: string[];
  videoUrl?: string;
  svgArt?: 'earbuds' | 'wallet' | 'lamp' | 'fragrance' | 'keyboard' | 'bag';
  variants: ProductVariant[];
  stock: number;
  specifications: ProductSpec[];
  shippingInfo: string;
  featured: boolean;
  trending: boolean;
  bestSeller: boolean;
  newArrival: boolean;
  flashSale: boolean;
  active: boolean;
  seoTitle: string;
  seoDescription: string;
  rating: number;
  reviewCount: number;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  nameBn: string;
  slug: string;
  description: string;
  featured: boolean;
  image?: string;
  iconName: string;
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  origin: string;
  featured: boolean;
}

export interface CartItem {
  key: string;
  productId: string;
  variantId?: string;
  size?: string;
  color?: string;
  quantity: number;
}

export interface Review {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  rating: number;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
  status: 'approved' | 'pending' | 'hidden';
  createdAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  type: 'percentage' | 'fixed';
  value: number;
  minPurchase: number;
  maxDiscount: number | null;
  expiresAt: string;
  usageLimit: number;
  usedCount: number;
  perCustomerLimit: number;
  categoryId?: string;
  productId?: string;
  active: boolean;
}

export interface Banner {
  id: string;
  title: string;
  titleBn: string;
  subtitle: string;
  subtitleBn: string;
  ctaLabel: string;
  ctaLabelBn: string;
  targetRoute: RouteId;
  targetParam?: string;
  image: string;
  placement: 'hero' | 'promo';
  active: boolean;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'customer' | 'admin';
  emailVerified: boolean;
  photoUrl?: string;
  division?: string;
  district?: string;
  upazila?: string;
  address?: string;
  createdAt: string;
}

export interface OrderItemSnapshot {
  productId: string;
  name: string;
  sku: string;
  image: string;
  size?: string;
  color?: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderTimelineEntry {
  status: OrderStatus;
  note: string;
  actor: string;
  at: string;
}

export interface Order {
  id: string;
  idempotencyKey: string;
  userId: string;
  customerName: string;
  phone: string;
  email: string;
  division: string;
  district: string;
  upazila: string;
  area: string;
  fullAddress: string;
  instructions?: string;
  items: OrderItemSnapshot[];
  subtotal: number;
  discount: number;
  couponCode?: string;
  deliveryCharge: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: 'Unpaid' | 'Pending Verification' | 'Paid' | 'Refunded';
  status: OrderStatus;
  trackingNumber?: string;
  courier?: string;
  timeline: OrderTimelineEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface ReturnRequest {
  id: string;
  orderId: string;
  userId: string;
  customerName: string;
  type: 'cancel' | 'return' | 'refund';
  reason: string;
  amount: number;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Refunded';
  createdAt: string;
}

export interface ShopNotification {
  id: string;
  audience: 'customer' | 'admin' | 'all';
  userId?: string;
  title: string;
  message: string;
  category: 'order' | 'promo' | 'system' | 'stock' | 'return';
  read: boolean;
  createdAt: string;
}

export interface ShippingSettings {
  insideDhaka: number;
  outsideDhaka: number;
  expressDhaka: number;
  freeDeliveryThreshold: number;
  estimatedDaysDhaka: string;
  estimatedDaysOutside: string;
}

export interface PaymentGatewayConfig {
  enabled: boolean;
  configured: boolean;
  label: string;
  labelBn: string;
  note: string;
}

export interface PaymentSettings {
  cod: PaymentGatewayConfig;
  bkash: PaymentGatewayConfig;
  nagad: PaymentGatewayConfig;
  sslcommerz: PaymentGatewayConfig;
}

export interface WebsiteSettings {
  brandName: string;
  tagline: string;
  taglineBn: string;
  announcement: string;
  announcementBn: string;
  showAnnouncement: boolean;
  accentColor: string;
  borderRadius: number;
  glassBlur: number;
  contactEmail: string;
  contactPhone: string;
  whatsappNumber?: string;
  supportHours?: string;
  contactIntro?: string;
  aboutTitle?: string;
  aboutBody?: string;
  address: string;
  showFlashSale: boolean;
  showReviews: boolean;
  showNewsletter: boolean;
}

export interface AdminLog {
  id: string;
  actor: string;
  action: string;
  entity: string;
  detail: string;
  createdAt: string;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  createdAt: string;
}

export interface ProductQuestion {
  id: string;
  productId: string;
  userName: string;
  question: string;
  answer?: string;
  answeredBy?: string;
  answeredAt?: string;
  createdAt: string;
}

export interface EmailLogEntry {
  id: string;
  orderId: string;
  trigger: 'order_placed' | 'order_confirmed';
  customerEmail: string;
  adminEmail: string;
  subject: string;
  provider: 'resend' | 'smtp' | 'none';
  status: 'sent' | 'queued_needs_config' | 'failed';
  detail: string;
  createdAt: string;
}

export interface StoreState {
  products: Product[];
  categories: Category[];
  brands: Brand[];
  reviews: Review[];
  questions?: ProductQuestion[];
  coupons: Coupon[];
  banners: Banner[];
  orders: Order[];
  returns: ReturnRequest[];
  notifications: ShopNotification[];
  customers: UserProfile[];
  newsletterSubscribers: NewsletterSubscriber[];
  adminLogs: AdminLog[];
  emailLogs?: EmailLogEntry[];
  shipping: ShippingSettings;
  payments: PaymentSettings;
  settings: WebsiteSettings;
  flashSaleEndsAt: string;
}

