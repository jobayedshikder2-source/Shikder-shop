import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {INITIAL_STORE_STATE} from '../src/data/seed.ts';
import type {EmailLogEntry, StoreState} from '../src/types/shop.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '..', 'data');
const STORE_FILE = path.resolve(DATA_DIR, 'store.json');

export interface ContactTicket {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface ServerStore extends StoreState {
  emailLogs: EmailLogEntry[];
  contactTickets: ContactTicket[];
  idempotencyMap: Record<string, string>;
}

function makeDefaultStore(): ServerStore {
  return {
    ...structuredClone(INITIAL_STORE_STATE),
    emailLogs: [],
    contactTickets: [],
    idempotencyMap: {},
  };
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true, mode: 0o700});
  }
}

function assertInsideDataDir(target: string) {
  const resolved = path.resolve(target);
  if (!resolved.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Refusing to access path outside data directory.');
  }
}

let cachedStore: ServerStore | null = null;

export function getServerStore(): ServerStore {
  if (cachedStore) return cachedStore;
  ensureDataDir();
  assertInsideDataDir(STORE_FILE);
  try {
    if (fs.existsSync(STORE_FILE)) {
      const raw = fs.readFileSync(STORE_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<ServerStore>;
      const defaults = makeDefaultStore();
      cachedStore = {
        ...defaults,
        ...parsed,
        settings: {
          ...defaults.settings,
          ...(parsed.settings || {}),
          whatsappNumber: parsed.settings?.whatsappNumber || defaults.settings.whatsappNumber,
          supportHours: parsed.settings?.supportHours || defaults.settings.supportHours,
          contactIntro: parsed.settings?.contactIntro || defaults.settings.contactIntro,
          aboutTitle: parsed.settings?.aboutTitle || defaults.settings.aboutTitle,
          aboutBody: parsed.settings?.aboutBody || defaults.settings.aboutBody,
        },
        questions: Array.isArray(parsed.questions) ? parsed.questions : [],
        emailLogs: Array.isArray(parsed.emailLogs) ? parsed.emailLogs : [],
        contactTickets: Array.isArray(parsed.contactTickets) ? parsed.contactTickets : [],
        idempotencyMap:
          parsed.idempotencyMap && typeof parsed.idempotencyMap === 'object'
            ? parsed.idempotencyMap
            : {},
      };
      return cachedStore;
    }
  } catch (err) {
    console.error('Failed to read store.json, initializing fresh store:', err);
  }
  cachedStore = makeDefaultStore();
  saveServerStore();
  return cachedStore;
}

export function saveServerStore() {
  if (!cachedStore) return;
  ensureDataDir();
  assertInsideDataDir(STORE_FILE);
  // Trim bounded histories
  if (cachedStore.emailLogs.length > 200) cachedStore.emailLogs.length = 200;
  if (cachedStore.adminLogs.length > 200) cachedStore.adminLogs.length = 200;
  if (cachedStore.notifications.length > 150) cachedStore.notifications.length = 150;
  if (cachedStore.contactTickets.length > 200) cachedStore.contactTickets.length = 200;
  const keys = Object.keys(cachedStore.idempotencyMap);
  if (keys.length > 2000) {
    for (const k of keys.slice(0, keys.length - 2000)) {
      delete cachedStore.idempotencyMap[k];
    }
  }

  const tmpPath = path.resolve(DATA_DIR, `store.tmp.${process.pid}.${Date.now()}.json`);
  assertInsideDataDir(tmpPath);
  fs.writeFileSync(tmpPath, JSON.stringify(cachedStore, null, 2), {encoding: 'utf8', mode: 0o600});
  fs.renameSync(tmpPath, STORE_FILE);
}

export function getPublicStoreView(store: ServerStore) {
  return {
    products: store.products.filter((p) => p.active),
    categories: store.categories,
    brands: store.brands,
    banners: store.banners.filter((b) => b.active),
    reviews: store.reviews.filter((r) => r.status === 'approved'),
    questions: store.questions || [],
    coupons: store.coupons.filter((c) => c.active),
    shipping: store.shipping,
    payments: store.payments,
    settings: store.settings,
    flashSaleEndsAt: store.flashSaleEndsAt,
    // Strictly empty for public responses — never expose private records
    orders: [],
    customers: [],
    returns: [],
    notifications: store.notifications.filter((n) => n.audience === 'all' || n.audience === 'customer').slice(0, 20),
    newsletterSubscribers: [],
    adminLogs: [],
    emailLogs: [],
  };
}
