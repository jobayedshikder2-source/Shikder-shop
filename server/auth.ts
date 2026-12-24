import crypto from 'crypto';
import type express from 'express';

export const FIREBASE_PROJECT_ID = process.env.FIREBASE_PROJECT_ID || 'shikder-shop1';
export const ADMIN_EMAIL = (process.env.ADMIN_ORDER_EMAIL || 'jobayedshikder2@gmail.com').trim().toLowerCase();

const CERTS_URL = 'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

export interface VerifiedAuthUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  name: string;
  picture?: string;
  isAdmin: boolean;
}

declare global {
  namespace Express {
    interface Request {
      authUser?: VerifiedAuthUser;
    }
  }
}

let cachedCerts: Record<string, string> | null = null;
let certsExpiresAt = 0;

function base64UrlToBuffer(input: string): Buffer {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (normalized.length % 4)) % 4;
  return Buffer.from(normalized + '='.repeat(padLen), 'base64');
}

async function getGooglePublicCerts(forceRefresh = false): Promise<Record<string, string>> {
  const now = Date.now();
  if (!forceRefresh && cachedCerts && now < certsExpiresAt) {
    return cachedCerts;
  }
  const resp = await fetch(CERTS_URL);
  if (!resp.ok) {
    throw new Error(`Unable to fetch Firebase public certificates (${resp.status}).`);
  }
  const json = (await resp.json()) as Record<string, string>;
  const cc = resp.headers.get('cache-control') || '';
  const maxAgeMatch = cc.match(/max-age=(\d+)/i);
  const maxAgeSec = maxAgeMatch ? Math.min(21600, Math.max(300, Number(maxAgeMatch[1]))) : 3600;
  cachedCerts = json;
  certsExpiresAt = now + maxAgeSec * 1000;
  return json;
}

export async function verifyFirebaseIdToken(token: string): Promise<VerifiedAuthUser> {
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new Error('Malformed authentication token.');
  }
  const [headerB64, payloadB64, sigB64] = parts;

  let header: {alg?: string; kid?: string};
  let payload: {
    iss?: string;
    aud?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    auth_time?: number;
    email?: string;
    email_verified?: boolean;
    name?: string;
    picture?: string;
  };
  try {
    header = JSON.parse(base64UrlToBuffer(headerB64).toString('utf8'));
    payload = JSON.parse(base64UrlToBuffer(payloadB64).toString('utf8'));
  } catch {
    throw new Error('Invalid authentication token encoding.');
  }

  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
    throw new Error('Unsupported authentication token algorithm.');
  }

  let certs = await getGooglePublicCerts(false);
  let certPem = certs[header.kid];
  if (!certPem) {
    certs = await getGooglePublicCerts(true);
    certPem = certs[header.kid];
  }
  if (!certPem) {
    throw new Error('Authentication token signing key not recognized.');
  }

  const signatureValid = crypto.verify(
    'RSA-SHA256',
    Buffer.from(`${headerB64}.${payloadB64}`, 'utf8'),
    certPem,
    base64UrlToBuffer(sigB64),
  );
  if (!signatureValid) {
    throw new Error('Authentication token signature verification failed.');
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const expectedIss = `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`;
  if (payload.iss !== expectedIss) {
    throw new Error('Authentication token issuer mismatch.');
  }
  if (payload.aud !== FIREBASE_PROJECT_ID) {
    throw new Error('Authentication token audience mismatch.');
  }
  if (!payload.sub || typeof payload.sub !== 'string' || payload.sub.length > 128) {
    throw new Error('Authentication token subject missing.');
  }
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) {
    throw new Error('Authentication token expired.');
  }
  if (typeof payload.iat !== 'number' || payload.iat > nowSec + 60) {
    throw new Error('Authentication token issued in the future.');
  }

  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  const emailVerified = Boolean(payload.email_verified);
  const isAdmin = Boolean(emailVerified && email && email === ADMIN_EMAIL);

  return {
    uid: payload.sub,
    email,
    emailVerified,
    name: typeof payload.name === 'string' && payload.name.trim() ? payload.name.trim() : email.split('@')[0] || 'Customer',
    picture: typeof payload.picture === 'string' ? payload.picture : undefined,
    isAdmin,
  };
}

function extractBearerToken(req: express.Request): string | null {
  const header = req.get('authorization') || '';
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token.length > 20 ? token : null;
}

export async function optionalAuth(req: express.Request, _res: express.Response, next: express.NextFunction) {
  const token = extractBearerToken(req);
  if (!token) return next();
  try {
    req.authUser = await verifyFirebaseIdToken(token);
  } catch {
    // Optional auth ignores invalid tokens so public routes stay reachable as guest
  }
  next();
}

export async function requireAuth(req: express.Request, res: express.Response, next: express.NextFunction) {
  const token = extractBearerToken(req);
  if (!token) {
    return res.status(401).json({error: 'Authentication required. Please sign in.'});
  }
  try {
    req.authUser = await verifyFirebaseIdToken(token);
    return next();
  } catch {
    return res.status(401).json({error: 'Invalid or expired session. Please sign in again.'});
  }
}

export async function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
  const token = extractBearerToken(req);
  if (!token) {
    return res.status(401).json({error: 'Admin sign-in required.'});
  }
  try {
    const verified = await verifyFirebaseIdToken(token);
    req.authUser = verified;
    if (!verified.isAdmin) {
      return res.status(403).json({error: 'Forbidden. Verified owner account required.'});
    }
    return next();
  } catch {
    return res.status(401).json({error: 'Invalid or expired admin session. Please sign in again.'});
  }
}
