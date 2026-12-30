import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import { DEFAULT_PORTFOLIO_DATA } from '../src/data/defaultPortfolio.ts';
import type {
  AnimationIntensity,
  GradientStyle,
  HeroAnimationStyle,
  HeroBackgroundStyle,
  MediaAsset,
  PortfolioData,
  SectionKey,
  ServiceIconKey,
} from '../src/types/portfolio.ts';
import {
  claimAdminRecordOnce,
  createUserRecord,
  deleteMediaBlob,
  deleteUserRecord,
  findUserById,
  findUserByUsername,
  getStorageInfo,
  getUploadsDir,
  pingStorage,
  readClaimedAdminRecord,
  readMediaBlob,
  readPortfolioRecord,
  readUsers,
  saveMediaBlob,
  toPublicUser,
  updateClaimedAdminRecord,
  updateUserRecord,
  writePortfolioRecord,
  type StoredAdminAuth,
  type StoredUserAccount,
} from './storage.ts';

dotenv.config();

const SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET && process.env.ADMIN_SESSION_SECRET.length >= 16
    ? process.env.ADMIN_SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const TOKEN_TTL_MS = 1000 * 60 * 60 * 8;
const MAX_LOCAL_UPLOAD_BYTES = 15 * 1024 * 1024;
const MAX_SERVERLESS_UPLOAD_BYTES = 3 * 1024 * 1024;
const MAX_PASSWORD_LENGTH = 200;
const USERNAME_PATTERN = /^[a-zA-Z0-9._@+-]{3,100}$/;

const MIME_TO_EXT: Record<string, { ext: string; type: 'image' | 'video' }> = {
  'image/jpeg': { ext: '.jpg', type: 'image' },
  'image/png': { ext: '.png', type: 'image' },
  'image/webp': { ext: '.webp', type: 'image' },
  'image/gif': { ext: '.gif', type: 'image' },
  'video/mp4': { ext: '.mp4', type: 'video' },
  'video/webm': { ext: '.webm', type: 'video' },
};

const VALID_SECTIONS: SectionKey[] = ['home', 'about', 'skills', 'services', 'work', 'contact'];
const VALID_ICONS: ServiceIconKey[] = [
  'code',
  'layout',
  'palette',
  'film',
  'sparkles',
  'cpu',
  'globe',
  'layers',
];

interface SessionClaims {
  sub: string;
  username: string;
  displayName: string;
  role: 'admin' | 'editor';
  kind: 'env' | 'primary' | 'user';
  pwv: number;
  exp: number;
}

declare global {
  namespace Express {
    interface Request {
      authUser?: SessionClaims;
    }
  }
}

function hasEnvAdmin(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.length > 0);
}

function getEnvAdminUsername(): string {
  const raw = (process.env.ADMIN_USERNAME || 'admin').trim().toLowerCase();
  return raw || 'admin';
}

function safeCompareStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function normalizeUsername(value: unknown): string {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

function getAllowedOrigins(): Set<string> {
  const set = new Set<string>();
  const addUrl = (raw?: string) => {
    if (!raw) return;
    const trimmed = raw.trim().replace(/\/+$/, '');
    if (!trimmed) return;
    if (/^https?:\/\//i.test(trimmed)) {
      try {
        set.add(new URL(trimmed).origin);
      } catch {
        // ignore invalid origin
      }
    } else {
      set.add(`https://${trimmed}`);
    }
  };
  addUrl(process.env.APP_URL);
  addUrl(process.env.VERCEL_URL);
  addUrl(process.env.VERCEL_PROJECT_PRODUCTION_URL);
  for (const part of (process.env.ALLOWED_ORIGINS || '').split(',')) {
    addUrl(part);
  }
  return set;
}

function isOriginAllowed(origin: string | undefined, host: string | undefined): boolean {
  if (!origin) return false;
  try {
    const parsedOrigin = new URL(origin);
    if (host && parsedOrigin.host.toLowerCase() === host.toLowerCase()) {
      return true;
    }
    if (getAllowedOrigins().has(parsedOrigin.origin)) {
      return true;
    }
    if (
      parsedOrigin.hostname === 'localhost' ||
      parsedOrigin.hostname === '127.0.0.1'
    ) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

function createSignedToken(claims: Omit<SessionClaims, 'exp'>): string {
  const payload = {
    ...claims,
    exp: Date.now() + TOKEN_TTL_MS,
    nonce: crypto.randomBytes(8).toString('hex'),
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

async function verifySignedToken(token: string): Promise<SessionClaims | null> {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  if (!safeCompareStrings(providedSig, expectedSig)) return null;

  try {
    const decoded = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8')
    ) as SessionClaims;

    if (
      !decoded ||
      (decoded.role !== 'admin' && decoded.role !== 'editor') ||
      typeof decoded.exp !== 'number' ||
      decoded.exp < Date.now()
    ) {
      return null;
    }

    if (decoded.kind === 'env') {
      if (!hasEnvAdmin() || decoded.pwv !== 0) return null;
      return decoded;
    }

    if (decoded.kind === 'primary') {
      if (hasEnvAdmin()) return null;
      const claimed = await readClaimedAdminRecord();
      if (!claimed) return null;
      const currentVersion =
        typeof claimed.passwordVersion === 'number' ? claimed.passwordVersion : 1;
      if (decoded.pwv !== currentVersion) return null;
      return decoded;
    }

    if (decoded.kind === 'user') {
      const user = await findUserById(decoded.sub);
      if (!user || !user.active || user.passwordVersion !== decoded.pwv) {
        return null;
      }
      return {
        ...decoded,
        username: user.username,
        displayName: user.displayName,
        role: user.role,
      };
    }

    return null;
  } catch {
    return null;
  }
}

function sanitizeSafeUrl(
  value: unknown,
  options: { allowMailto?: boolean; allowHash?: boolean } = {}
): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('/src/assets/') ||
    trimmed.startsWith('/assets/') ||
    trimmed.startsWith('/uploads/') ||
    trimmed.startsWith('/api/media/file/')
  ) {
    return trimmed;
  }
  if (options.allowHash && trimmed.startsWith('#') && /^#[a-zA-Z0-9_-]+$/.test(trimmed)) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    if (options.allowMailto && (parsed.protocol === 'mailto:' || parsed.protocol === 'tel:')) {
      return trimmed;
    }
    return '';
  } catch {
    return '';
  }
}

function sanitizeHexColor(value: unknown, fallback: string): string {
  if (typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value.trim())) {
    return value.trim().toUpperCase();
  }
  return fallback;
}

export function sanitizePortfolioPayload(input: PortfolioData): PortfolioData | null {
  if (!input || typeof input !== 'object' || !input.hero || !input.about || !input.contact) {
    return null;
  }

  const bgStyles: HeroBackgroundStyle[] = ['grid', 'radial', 'gradient', 'minimal'];
  const heroAnims: HeroAnimationStyle[] = ['blur-rise', 'slide-left', 'scale-in', 'none'];
  const intensities: AnimationIntensity[] = ['subtle', 'standard', 'dynamic'];
  const gradients: GradientStyle[] = ['none', 'subtle-accent', 'obsidian-radial'];

  const cleanNavigation = Array.isArray(input.navigation)
    ? input.navigation
        .filter((n) => n && VALID_SECTIONS.includes(n.id))
        .map((n) => ({
          id: n.id,
          label: String(n.label || n.id.toUpperCase()).slice(0, 32),
          enabled: Boolean(n.enabled),
        }))
    : [...DEFAULT_PORTFOLIO_DATA.navigation];

  for (const key of VALID_SECTIONS) {
    if (!cleanNavigation.some((n) => n.id === key)) {
      const def = DEFAULT_PORTFOLIO_DATA.navigation.find((n) => n.id === key);
      if (def) cleanNavigation.push(def);
    }
  }

  const cleanProjects = Array.isArray(input.projects)
    ? input.projects.map((p, idx) => ({
        id: String(p.id || `prj-${idx + 1}`),
        number: String(p.number || String(idx + 1).padStart(2, '0')),
        title: String(p.title || '').slice(0, 120),
        category: String(p.category || '').slice(0, 120),
        description: String(p.description || '').slice(0, 600),
        year: String(p.year || '2026').slice(0, 12),
        imageUrl: sanitizeSafeUrl(p.imageUrl),
        videoUrl: sanitizeSafeUrl(p.videoUrl),
        projectUrl: sanitizeSafeUrl(p.projectUrl),
        featured: Boolean(p.featured),
        layout: (p.layout === 'large' || p.layout === 'small' || p.layout === 'horizontal'
          ? p.layout
          : 'large') as 'large' | 'small' | 'horizontal',
        role: String(p.role || '').slice(0, 120),
        stack: String(p.stack || '').slice(0, 160),
      }))
    : DEFAULT_PORTFOLIO_DATA.projects;

  const cleanSocials = Array.isArray(input.contact.socials)
    ? input.contact.socials.map((s, idx) => ({
        id: String(s.id || `soc-${idx + 1}`),
        label: String(s.label || '').slice(0, 40),
        handle: String(s.handle || '').slice(0, 100),
        url: sanitizeSafeUrl(s.url, { allowMailto: true }) || '#',
      }))
    : DEFAULT_PORTFOLIO_DATA.contact.socials;

  const cleanMedia: MediaAsset[] = Array.isArray(input.mediaLibrary)
    ? input.mediaLibrary
        .filter((m) => m && typeof m.url === 'string')
        .map((m, idx) => ({
          id: String(m.id || `med-${idx + 1}`),
          name: String(m.name || 'Media Asset').slice(0, 100),
          url: sanitizeSafeUrl(m.url) || DEFAULT_PORTFOLIO_DATA.hero.portraitUrl,
          type: m.type === 'video' ? 'video' : 'image',
          mimeType: String(m.mimeType || 'image/jpeg').slice(0, 64),
          uploadedAt: String(m.uploadedAt || new Date().toISOString()),
        }))
    : DEFAULT_PORTFOLIO_DATA.mediaLibrary;

  return {
    schemaVersion: 24,
    brandName: String(input.brandName || 'SAHAL').slice(0, 60),
    hero: {
      label: String(input.hero.label || '').slice(0, 100),
      firstName: String(input.hero.firstName || '').slice(0, 60),
      lastName: String(input.hero.lastName || '').slice(0, 60),
      supportingText: String(input.hero.supportingText || '').slice(0, 200),
      description: String(input.hero.description || '').slice(0, 600),
      ctaLabel: String(input.hero.ctaLabel || 'VIEW WORK').slice(0, 40),
      ctaUrl: sanitizeSafeUrl(input.hero.ctaUrl, { allowMailto: true, allowHash: true }) || '#work',
      statusText: String(input.hero.statusText || '').slice(0, 100),
      portraitUrl:
        sanitizeSafeUrl(input.hero.portraitUrl) || DEFAULT_PORTFOLIO_DATA.hero.portraitUrl,
      backgroundStyle: bgStyles.includes(input.hero.backgroundStyle)
        ? input.hero.backgroundStyle
        : 'grid',
      animationStyle: heroAnims.includes(input.hero.animationStyle)
        ? input.hero.animationStyle
        : 'blur-rise',
      year: String(input.hero.year || '2026').slice(0, 12),
    },
    about: {
      statementLines: Array.isArray(input.about.statementLines)
        ? input.about.statementLines.map((line) => String(line).slice(0, 80)).slice(0, 6)
        : DEFAULT_PORTFOLIO_DATA.about.statementLines,
      description: String(input.about.description || '').slice(0, 700),
      imageUrl: sanitizeSafeUrl(input.about.imageUrl),
      infoBlocks: Array.isArray(input.about.infoBlocks)
        ? input.about.infoBlocks.map((ib, idx) => ({
            id: String(ib.id || `ib-${idx + 1}`),
            label: String(ib.label || '').slice(0, 50),
            value: String(ib.value || '').slice(0, 260),
            accent: Boolean(ib.accent),
          }))
        : DEFAULT_PORTFOLIO_DATA.about.infoBlocks,
      stats: Array.isArray(input.about.stats)
        ? input.about.stats.map((st, idx) => ({
            id: String(st.id || `st-${idx + 1}`),
            value: String(st.value || '').slice(0, 20),
            label: String(st.label || '').slice(0, 40),
          }))
        : DEFAULT_PORTFOLIO_DATA.about.stats,
    },
    skills: Array.isArray(input.skills)
      ? input.skills.map((sk, idx) => ({
          id: String(sk.id || `sk-${idx + 1}`),
          name: String(sk.name || '').slice(0, 80),
          category:
            sk.category === 'CODE' ||
            sk.category === 'DESIGN' ||
            sk.category === 'MOTION' ||
            sk.category === 'AI'
              ? sk.category
              : 'CODE',
          proficiency: Math.min(100, Math.max(0, Number(sk.proficiency) || 0)),
          detail: String(sk.detail || '').slice(0, 260),
        }))
      : DEFAULT_PORTFOLIO_DATA.skills,
    services: Array.isArray(input.services)
      ? input.services.map((srv, idx) => ({
          id: String(srv.id || `srv-${idx + 1}`),
          number: String(srv.number || String(idx + 1).padStart(2, '0')).slice(0, 10),
          title: String(srv.title || '').slice(0, 80),
          description: String(srv.description || '').slice(0, 400),
          deliverable: String(srv.deliverable || '').slice(0, 100),
          icon: VALID_ICONS.includes(srv.icon) ? srv.icon : 'code',
        }))
      : DEFAULT_PORTFOLIO_DATA.services,
    projects: cleanProjects,
    contact: {
      headlineLines: Array.isArray(input.contact.headlineLines)
        ? input.contact.headlineLines.map((line) => String(line).slice(0, 40)).slice(0, 6)
        : DEFAULT_PORTFOLIO_DATA.contact.headlineLines,
      subcopy: String(input.contact.subcopy || '').slice(0, 300),
      ctaLabel: String(input.contact.ctaLabel || 'START A PROJECT').slice(0, 40),
      ctaUrl:
        sanitizeSafeUrl(input.contact.ctaUrl, { allowMailto: true, allowHash: true }) ||
        `mailto:${String(input.contact.email || 'ngsahal212@gmail.com')}`,
      email: String(input.contact.email || '').slice(0, 120),
      location: String(input.contact.location || '').slice(0, 120),
      socials: cleanSocials,
    },
    navigation: cleanNavigation,
    theme: {
      accentColor: sanitizeHexColor(input.theme?.accentColor, '#B8FF00'),
      backgroundColor: sanitizeHexColor(input.theme?.backgroundColor, '#000000'),
      surfaceColor: sanitizeHexColor(input.theme?.surfaceColor, '#000000'),
      textColor: sanitizeHexColor(input.theme?.textColor, '#FFFFFF'),
      gradientStyle: gradients.includes(input.theme?.gradientStyle)
        ? input.theme.gradientStyle
        : 'subtle-accent',
      glowIntensity: Math.min(100, Math.max(0, Number(input.theme?.glowIntensity ?? 35))),
    },
    animations: {
      introEnabled: Boolean(input.animations?.introEnabled),
      sectionAnimations: input.animations?.sectionAnimations !== false,
      scrollAnimations: input.animations?.scrollAnimations !== false,
      hoverEffects: input.animations?.hoverEffects !== false,
      intensity: intensities.includes(input.animations?.intensity)
        ? input.animations.intensity
        : 'standard',
    },
    settings: {
      websiteTitle: String(
        input.settings?.websiteTitle || DEFAULT_PORTFOLIO_DATA.settings.websiteTitle
      ).slice(0, 120),
      faviconUrl: sanitizeSafeUrl(input.settings?.faviconUrl),
      seoTitle: String(
        input.settings?.seoTitle || DEFAULT_PORTFOLIO_DATA.settings.seoTitle
      ).slice(0, 120),
      seoDescription: String(
        input.settings?.seoDescription || DEFAULT_PORTFOLIO_DATA.settings.seoDescription
      ).slice(0, 300),
      socialPreviewImage:
        sanitizeSafeUrl(input.settings?.socialPreviewImage) ||
        DEFAULT_PORTFOLIO_DATA.settings.socialPreviewImage,
      footerText: String(
        input.settings?.footerText || DEFAULT_PORTFOLIO_DATA.settings.footerText
      ).slice(0, 160),
    },
    mediaLibrary: cleanMedia,
  };
}

async function getPortfolioOrDefault(): Promise<PortfolioData> {
  const existing = await readPortfolioRecord();
  if (
    !existing ||
    typeof existing !== 'object' ||
    !existing.schemaVersion ||
    existing.schemaVersion < 24
  ) {
    await writePortfolioRecord(DEFAULT_PORTFOLIO_DATA).catch(() => {});
    return DEFAULT_PORTFOLIO_DATA;
  }
  return sanitizePortfolioPayload(existing) || DEFAULT_PORTFOLIO_DATA;
}

async function requireAuth(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const token = authHeader.slice('Bearer '.length).trim();
    const verified = await verifySignedToken(token);
    if (!verified) {
      res.status(401).json({ error: 'Invalid or expired session' });
      return;
    }
    req.authUser = verified;
    next();
  } catch (err) {
    next(err);
  }
}

function requireAdminRole(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
  if (!req.authUser || req.authUser.role !== 'admin') {
    res.status(403).json({ error: 'Admin role required for this action' });
    return;
  }
  next();
}

export function attachApiRoutes(app: express.Express): void {
  app.use(express.json({ limit: '22mb' }));

  // Scoped CORS for API endpoints (no wildcard '*' on authenticated endpoints)
  app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    const host = (req.headers['x-forwarded-host'] as string | undefined) || req.headers.host;
    if (origin && isOriginAllowed(origin, host)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  // Serve file-backed uploads safely
  app.get('/uploads/:filename', (req, res) => {
    const filename = String(req.params.filename || '').trim();
    if (!filename || filename.includes('/') || filename.includes('\\') || filename.includes('..')) {
      res.status(400).json({ error: 'Invalid filename' });
      return;
    }
    const uploadsDir = getUploadsDir();
    const resolvedTarget = path.resolve(uploadsDir, filename);
    if (!resolvedTarget.startsWith(uploadsDir + path.sep) || !fs.existsSync(resolvedTarget)) {
      res.status(404).json({ error: 'File not found' });
      return;
    }
    res.sendFile(resolvedTarget);
  });

  // Real backend health & storage check
  app.get('/api/health', async (_req, res) => {
    const storage = getStorageInfo();
    const ping = await pingStorage();
    res.status(ping.ok ? 200 : 503).json({
      ok: ping.ok,
      storage: storage.kind,
      storageLabel: storage.label,
      persistent: storage.persistent,
      timestamp: new Date().toISOString(),
      ...(ping.error ? { error: ping.error } : {}),
    });
  });

  app.get('/api/portfolio', async (_req, res, next) => {
    try {
      res.json(await getPortfolioOrDefault());
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/admin/status', async (_req, res, next) => {
    try {
      const envManaged = hasEnvAdmin();
      const claimed = (await readClaimedAdminRecord()) !== null;
      const users = await readUsers();
      const storage = getStorageInfo();
      res.json({
        configured: envManaged || claimed || users.length > 0,
        envManaged,
        hasPrimaryAdmin: envManaged || claimed,
        hasUsers: users.length > 0,
        primaryUsername: envManaged ? getEnvAdminUsername() : 'admin',
        storage: storage.kind,
        storageLabel: storage.label,
        persistent: storage.persistent,
      });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/admin/claim', async (req, res, next) => {
    try {
      const claimed = await readClaimedAdminRecord();
      const existingUsers = await readUsers();
      if (hasEnvAdmin() || claimed !== null || existingUsers.length > 0) {
        res.status(409).json({ error: 'Admin access is already configured' });
        return;
      }

      const rawUsername = normalizeUsername(req.body?.username) || 'admin';
      if (!USERNAME_PATTERN.test(rawUsername)) {
        res.status(400).json({
          error: 'Username or email must be 3–100 valid characters.',
        });
        return;
      }

      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      if (password.length < 4) {
        res.status(400).json({ error: 'Enter a password (minimum 4 characters)' });
        return;
      }
      if (password.length > MAX_PASSWORD_LENGTH) {
        res.status(400).json({ error: `Password must be ${MAX_PASSWORD_LENGTH} characters or fewer` });
        return;
      }

      const salt = crypto.randomBytes(16).toString('hex');
      const passwordHash = hashPassword(password, salt);
      const now = new Date().toISOString();
      const record: StoredAdminAuth = {
        username: rawUsername,
        salt,
        passwordHash,
        createdAt: now,
        updatedAt: now,
        passwordVersion: 1,
      };

      const saved = await claimAdminRecordOnce(record);
      if (!saved) {
        res.status(409).json({ error: 'Admin access is already configured' });
        return;
      }

      const claims: Omit<SessionClaims, 'exp'> = {
        sub: 'primary-admin',
        username: rawUsername,
        displayName: rawUsername === 'admin' ? 'Primary Admin' : rawUsername,
        role: 'admin',
        kind: 'primary',
        pwv: 1,
      };
      const token = createSignedToken(claims);
      res.status(201).json({
        token,
        user: {
          id: claims.sub,
          username: claims.username,
          displayName: claims.displayName,
          role: claims.role,
          isEnvAdmin: false,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/admin/login', async (req, res, next) => {
    try {
      const username = normalizeUsername(req.body?.username);
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (!password) {
        res.status(400).json({ error: 'Password is required' });
        return;
      }
      if (password.length > MAX_PASSWORD_LENGTH) {
        res.status(400).json({ error: 'Invalid credentials' });
        return;
      }

      // 1. Check user-created accounts first whenever a username is entered
      if (username) {
        const userAccount = await findUserByUsername(username);
        if (userAccount) {
          if (!userAccount.active) {
            res.status(403).json({ error: 'This user account is disabled' });
            return;
          }
          const candidateHash = hashPassword(password, userAccount.salt);
          if (safeCompareStrings(candidateHash, userAccount.passwordHash)) {
            const claims: Omit<SessionClaims, 'exp'> = {
              sub: userAccount.id,
              username: userAccount.username,
              displayName: userAccount.displayName,
              role: userAccount.role,
              kind: 'user',
              pwv: userAccount.passwordVersion,
            };
            res.json({
              token: createSignedToken(claims),
              user: {
                id: claims.sub,
                username: claims.username,
                displayName: claims.displayName,
                role: claims.role,
                isEnvAdmin: false,
              },
            });
            return;
          }
          res.status(401).json({ error: 'Invalid username or password' });
          return;
        }
      }

      // 2. Check environment-managed primary admin
      if (hasEnvAdmin()) {
        const envUsername = getEnvAdminUsername();
        const envPassword = process.env.ADMIN_PASSWORD || '';
        const usernameMatches = !username || username === envUsername;
        if (usernameMatches && safeCompareStrings(password, envPassword)) {
          const claims: Omit<SessionClaims, 'exp'> = {
            sub: 'env-admin',
            username: envUsername,
            displayName: 'Admin',
            role: 'admin',
            kind: 'env',
            pwv: 0,
          };
          res.json({
            token: createSignedToken(claims),
            user: {
              id: claims.sub,
              username: claims.username,
              displayName: claims.displayName,
              role: claims.role,
              isEnvAdmin: true,
            },
          });
          return;
        }
        res.status(401).json({ error: username ? 'Invalid username or password' : 'Invalid password' });
        return;
      }

      // 3. Check claimed primary admin
      const claimed = await readClaimedAdminRecord();
      if (!claimed) {
        res.status(409).json({ error: 'Admin access not initialized yet' });
        return;
      }
      const primaryUsername = (claimed.username || 'admin').toLowerCase();
      const primaryMatches = !username || username === primaryUsername;
      const candidateHash = hashPassword(password, claimed.salt);
      if (primaryMatches && safeCompareStrings(candidateHash, claimed.passwordHash)) {
        const version = typeof claimed.passwordVersion === 'number' ? claimed.passwordVersion : 1;
        const claims: Omit<SessionClaims, 'exp'> = {
          sub: 'primary-admin',
          username: primaryUsername,
          displayName: primaryUsername === 'admin' ? 'Primary Admin' : primaryUsername,
          role: 'admin',
          kind: 'primary',
          pwv: version,
        };
        res.json({
          token: createSignedToken(claims),
          user: {
            id: claims.sub,
            username: claims.username,
            displayName: claims.displayName,
            role: claims.role,
            isEnvAdmin: false,
          },
        });
        return;
      }

      res.status(401).json({ error: username ? 'Invalid username or password' : 'Invalid password' });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/admin/me', requireAuth, (req, res) => {
    const auth = req.authUser!;
    const storage = getStorageInfo();
    res.json({
      user: {
        id: auth.sub,
        username: auth.username,
        displayName: auth.displayName,
        role: auth.role,
        isEnvAdmin: auth.kind === 'env',
      },
      storage: storage.kind,
      storageLabel: storage.label,
      persistent: storage.persistent,
    });
  });

  app.post('/api/admin/change-password', requireAuth, async (req, res, next) => {
    try {
      const auth = req.authUser!;
      const currentPassword =
        typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
      const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

      if (auth.kind === 'env') {
        res.status(409).json({
          error:
            'Password is managed via the ADMIN_PASSWORD environment variable. Update it in your hosting dashboard.',
        });
        return;
      }

      if (!currentPassword) {
        res.status(400).json({ error: 'Current password is required' });
        return;
      }
      if (currentPassword.length > MAX_PASSWORD_LENGTH) {
        res.status(401).json({ error: 'Current password is incorrect' });
        return;
      }
      if (newPassword.length < 4) {
        res.status(400).json({ error: 'New password must be at least 4 characters' });
        return;
      }
      if (newPassword.length > MAX_PASSWORD_LENGTH) {
        res
          .status(400)
          .json({ error: `New password must be ${MAX_PASSWORD_LENGTH} characters or fewer` });
        return;
      }
      if (currentPassword === newPassword) {
        res
          .status(400)
          .json({ error: 'New password must be different from your current password' });
        return;
      }

      if (auth.kind === 'user') {
        const user = await findUserById(auth.sub);
        if (!user) {
          res.status(404).json({ error: 'User account not found' });
          return;
        }
        if (!safeCompareStrings(hashPassword(currentPassword, user.salt), user.passwordHash)) {
          res.status(401).json({ error: 'Current password is incorrect' });
          return;
        }
        const nextVersion = user.passwordVersion + 1;
        const newSalt = crypto.randomBytes(16).toString('hex');
        const updatedUser: StoredUserAccount = {
          ...user,
          salt: newSalt,
          passwordHash: hashPassword(newPassword, newSalt),
          passwordVersion: nextVersion,
          updatedAt: new Date().toISOString(),
        };
        await updateUserRecord(updatedUser);
        const token = createSignedToken({
          sub: updatedUser.id,
          username: updatedUser.username,
          displayName: updatedUser.displayName,
          role: updatedUser.role,
          kind: 'user',
          pwv: nextVersion,
        });
        res.json({ updated: true, token });
        return;
      }

      const claimed = await readClaimedAdminRecord();
      if (!claimed) {
        res.status(409).json({ error: 'Admin access not initialized yet' });
        return;
      }

      if (!safeCompareStrings(hashPassword(currentPassword, claimed.salt), claimed.passwordHash)) {
        res.status(401).json({ error: 'Current password is incorrect' });
        return;
      }

      const nextVersion =
        (typeof claimed.passwordVersion === 'number' ? claimed.passwordVersion : 1) + 1;
      const newSalt = crypto.randomBytes(16).toString('hex');
      const updated: StoredAdminAuth = {
        username: claimed.username || 'admin',
        salt: newSalt,
        passwordHash: hashPassword(newPassword, newSalt),
        createdAt: claimed.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        passwordVersion: nextVersion,
      };
      await updateClaimedAdminRecord(updated);
      const token = createSignedToken({
        sub: 'primary-admin',
        username: updated.username || 'admin',
        displayName: updated.username === 'admin' ? 'Primary Admin' : updated.username || 'Admin',
        role: 'admin',
        kind: 'primary',
        pwv: nextVersion,
      });
      res.json({ updated: true, token });
    } catch (err) {
      next(err);
    }
  });

  // User Management (Admin only)
  app.get('/api/admin/users', requireAuth, requireAdminRole, async (_req, res, next) => {
    try {
      const users = await readUsers();
      res.json({ users: users.map(toPublicUser) });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/admin/users', requireAuth, requireAdminRole, async (req, res, next) => {
    try {
      const username = normalizeUsername(req.body?.username);
      const displayName =
        typeof req.body?.displayName === 'string' && req.body.displayName.trim()
          ? req.body.displayName.trim().slice(0, 60)
          : username;
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const role = req.body?.role === 'admin' ? 'admin' : 'editor';

      if (!USERNAME_PATTERN.test(username)) {
        res.status(400).json({
          error: 'Username or email must be 3–100 valid characters.',
        });
        return;
      }
      if (password.length < 4 || password.length > MAX_PASSWORD_LENGTH) {
        res.status(400).json({ error: `Password must be between 4 and ${MAX_PASSWORD_LENGTH} characters.` });
        return;
      }

      const claimed = await readClaimedAdminRecord();
      const reservedPrimary = hasEnvAdmin()
        ? getEnvAdminUsername()
        : (claimed?.username || 'admin').toLowerCase();
      if (username === reservedPrimary) {
        res.status(409).json({ error: 'That username is reserved for the primary admin account.' });
        return;
      }

      const existing = await findUserByUsername(username);
      if (existing) {
        res.status(409).json({ error: `Username "${username}" already exists.` });
        return;
      }

      const now = new Date().toISOString();
      const salt = crypto.randomBytes(16).toString('hex');
      const created: StoredUserAccount = {
        id: `usr-${crypto.randomBytes(6).toString('hex')}`,
        username,
        displayName,
        role,
        salt,
        passwordHash: hashPassword(password, salt),
        active: true,
        passwordVersion: 1,
        createdAt: now,
        updatedAt: now,
      };
      await createUserRecord(created);
      res.status(201).json({ user: toPublicUser(created) });
    } catch (err) {
      next(err);
    }
  });

  app.patch('/api/admin/users/:id', requireAuth, requireAdminRole, async (req, res, next) => {
    try {
      const id = String(req.params.id || '').trim();
      const user = await findUserById(id);
      if (!user) {
        res.status(404).json({ error: 'User not found' });
        return;
      }

      const nextDisplayName =
        typeof req.body?.displayName === 'string' && req.body.displayName.trim()
          ? req.body.displayName.trim().slice(0, 60)
          : user.displayName;
      const nextRole =
        req.body?.role === 'admin' || req.body?.role === 'editor' ? req.body.role : user.role;
      const nextActive = typeof req.body?.active === 'boolean' ? req.body.active : user.active;

      if (req.authUser!.sub === user.id && (!nextActive || nextRole !== 'admin')) {
        res.status(400).json({ error: 'You cannot disable or demote your own active account.' });
        return;
      }

      let nextSalt = user.salt;
      let nextHash = user.passwordHash;
      let nextPwv = user.passwordVersion;
      if (typeof req.body?.password === 'string' && req.body.password.length > 0) {
        if (req.body.password.length < 4 || req.body.password.length > MAX_PASSWORD_LENGTH) {
          res.status(400).json({
            error: `Password must be between 4 and ${MAX_PASSWORD_LENGTH} characters.`,
          });
          return;
        }
        nextSalt = crypto.randomBytes(16).toString('hex');
        nextHash = hashPassword(req.body.password, nextSalt);
        nextPwv += 1;
      } else if (!nextActive) {
        nextPwv += 1;
      }

      const updated: StoredUserAccount = {
        ...user,
        displayName: nextDisplayName,
        role: nextRole,
        active: nextActive,
        salt: nextSalt,
        passwordHash: nextHash,
        passwordVersion: nextPwv,
        updatedAt: new Date().toISOString(),
      };
      await updateUserRecord(updated);
      res.json({ user: toPublicUser(updated) });
    } catch (err) {
      next(err);
    }
  });

  app.delete('/api/admin/users/:id', requireAuth, requireAdminRole, async (req, res, next) => {
    try {
      const id = String(req.params.id || '').trim();
      if (req.authUser!.sub === id) {
        res.status(400).json({ error: 'You cannot delete the account you are signed in with.' });
        return;
      }
      const deleted = await deleteUserRecord(id);
      if (!deleted) {
        res.status(404).json({ error: 'User not found' });
        return;
      }
      res.json({ deleted: true });
    } catch (err) {
      next(err);
    }
  });

  app.put('/api/portfolio', requireAuth, async (req, res, next) => {
    try {
      const sanitized = sanitizePortfolioPayload(req.body as PortfolioData);
      if (!sanitized) {
        res.status(400).json({ error: 'Invalid portfolio payload' });
        return;
      }
      await writePortfolioRecord(sanitized);
      res.json(sanitized);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/portfolio/reset', requireAuth, requireAdminRole, async (_req, res, next) => {
    try {
      await writePortfolioRecord(DEFAULT_PORTFOLIO_DATA);
      res.json(DEFAULT_PORTFOLIO_DATA);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/media/upload', requireAuth, async (req, res, next) => {
    try {
      const rawName = typeof req.body?.name === 'string' ? req.body.name.trim() : 'upload';
      const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType.trim() : '';
      const dataBase64 = typeof req.body?.dataBase64 === 'string' ? req.body.dataBase64 : '';

      const meta = MIME_TO_EXT[mimeType];
      if (!meta) {
        res
          .status(400)
          .json({ error: 'Unsupported media format. Use JPG, PNG, WEBP, GIF, MP4, or WEBM.' });
        return;
      }

      const cleanBase64 = dataBase64.includes(',') ? dataBase64.split(',')[1] : dataBase64;
      if (!cleanBase64) {
        res.status(400).json({ error: 'Missing file payload' });
        return;
      }

      const buffer = Buffer.from(cleanBase64, 'base64');
      const storage = getStorageInfo();
      const maxBytes =
        storage.kind === 'postgres' || storage.kind === 'upstash-redis'
          ? MAX_SERVERLESS_UPLOAD_BYTES
          : MAX_LOCAL_UPLOAD_BYTES;

      if (buffer.byteLength === 0 || buffer.byteLength > maxBytes) {
        res.status(400).json({
          error: `File must be between 1 byte and ${Math.round(maxBytes / (1024 * 1024))} MB`,
        });
        return;
      }

      const safeDisplayName =
        rawName.replace(/[^a-zA-Z0-9._\-\s]/g, '').slice(0, 80) || 'Uploaded Asset';
      const id = `med-${crypto.randomBytes(6).toString('hex')}`;
      const uploadedAt = new Date().toISOString();

      if (storage.kind === 'postgres' || storage.kind === 'upstash-redis') {
        await saveMediaBlob({
          id,
          name: safeDisplayName,
          mimeType,
          type: meta.type,
          dataBase64: cleanBase64,
          uploadedAt,
        });
        const asset: MediaAsset = {
          id,
          name: safeDisplayName,
          url: `/api/media/file/${id}`,
          type: meta.type,
          mimeType,
          uploadedAt,
        };
        res.status(201).json(asset);
        return;
      }

      const uploadsDir = getUploadsDir();
      const safeDiskName = `${Date.now()}_${crypto.randomBytes(6).toString('hex')}${meta.ext}`;
      const resolvedTarget = path.resolve(uploadsDir, safeDiskName);
      if (!resolvedTarget.startsWith(uploadsDir + path.sep)) {
        res.status(400).json({ error: 'Invalid destination path' });
        return;
      }

      fs.writeFileSync(resolvedTarget, buffer);

      const asset: MediaAsset = {
        id,
        name: safeDisplayName,
        url: `/uploads/${safeDiskName}`,
        type: meta.type,
        mimeType,
        uploadedAt,
      };
      res.status(201).json(asset);
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/media/file/:id', async (req, res, next) => {
    try {
      const id = String(req.params.id || '').trim();
      if (!/^med-[a-f0-9]{12}$/.test(id)) {
        res.status(400).json({ error: 'Invalid media ID' });
        return;
      }
      const blob = await readMediaBlob(id);
      if (!blob) {
        res.status(404).json({ error: 'Media not found' });
        return;
      }
      const buffer = Buffer.from(blob.dataBase64, 'base64');
      res.setHeader('Content-Type', blob.mimeType);
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.send(buffer);
    } catch (err) {
      next(err);
    }
  });

  app.delete('/api/media/:filename', requireAuth, async (req, res, next) => {
    try {
      const filename = String(req.params.filename || '').trim();
      if (!filename || filename.includes('/') || filename.includes('\\') || filename.includes('..')) {
        res.status(400).json({ error: 'Invalid filename' });
        return;
      }
      if (/^med-[a-f0-9]{12}$/.test(filename)) {
        await deleteMediaBlob(filename);
        res.json({ deleted: true });
        return;
      }
      const uploadsDir = getUploadsDir();
      const resolvedTarget = path.resolve(uploadsDir, filename);
      if (!resolvedTarget.startsWith(uploadsDir + path.sep)) {
        res.status(400).json({ error: 'Invalid path' });
        return;
      }
      if (fs.existsSync(resolvedTarget)) {
        fs.unlinkSync(resolvedTarget);
      }
      res.json({ deleted: true });
    } catch (err) {
      next(err);
    }
  });

  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found' });
  });

  // Always return clean JSON errors for /api/*
  app.use(
    '/api',
    (err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
      const message = err instanceof Error ? err.message : 'Internal server error';
      console.error('[API Error]', message);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Server error while processing request' });
      }
    }
  );
}

export function createApiApp(): express.Express {
  const app = express();
  attachApiRoutes(app);
  return app;
}
