import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { DEFAULT_PORTFOLIO_DATA } from './src/data/defaultPortfolio.ts';
import type {
  AnimationIntensity,
  GradientStyle,
  HeroAnimationStyle,
  HeroBackgroundStyle,
  MediaAsset,
  PortfolioData,
  SectionKey,
  ServiceIconKey,
} from './src/types/portfolio.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), 'data');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const PORTFOLIO_FILE = path.join(DATA_DIR, 'portfolio.json');
const ADMIN_AUTH_FILE = path.join(DATA_DIR, 'admin-auth.json');

const SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET && process.env.ADMIN_SESSION_SECRET.length >= 16
    ? process.env.ADMIN_SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const TOKEN_TTL_MS = 1000 * 60 * 60 * 8;
const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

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

interface StoredAdminAuth {
  salt: string;
  passwordHash: string;
  createdAt: string;
  updatedAt?: string;
  passwordVersion?: number;
}

const MAX_PASSWORD_LENGTH = 200;

function ensureDataDirs(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

function readPortfolio(): PortfolioData {
  ensureDataDirs();
  if (!fs.existsSync(PORTFOLIO_FILE)) {
    fs.writeFileSync(PORTFOLIO_FILE, JSON.stringify(DEFAULT_PORTFOLIO_DATA, null, 2), 'utf8');
    return DEFAULT_PORTFOLIO_DATA;
  }
  try {
    const raw = fs.readFileSync(PORTFOLIO_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PortfolioData>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !parsed.schemaVersion ||
      parsed.schemaVersion < 24
    ) {
      fs.writeFileSync(PORTFOLIO_FILE, JSON.stringify(DEFAULT_PORTFOLIO_DATA, null, 2), 'utf8');
      return DEFAULT_PORTFOLIO_DATA;
    }
    return sanitizePortfolioPayload(parsed as PortfolioData) || DEFAULT_PORTFOLIO_DATA;
  } catch {
    return DEFAULT_PORTFOLIO_DATA;
  }
}

function writePortfolio(data: PortfolioData): void {
  ensureDataDirs();
  fs.writeFileSync(PORTFOLIO_FILE, JSON.stringify(data, null, 2), 'utf8');
}

function readClaimedAdmin(): StoredAdminAuth | null {
  if (!fs.existsSync(ADMIN_AUTH_FILE)) {
    return null;
  }
  try {
    const raw = fs.readFileSync(ADMIN_AUTH_FILE, 'utf8');
    const parsed = JSON.parse(raw) as StoredAdminAuth;
    if (!parsed?.salt || !parsed?.passwordHash) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function getCurrentPasswordVersion(): number {
  if (hasEnvAdmin()) {
    return 0;
  }
  const claimed = readClaimedAdmin();
  return typeof claimed?.passwordVersion === 'number' ? claimed.passwordVersion : 1;
}

function hasEnvAdmin(): boolean {
  const password = process.env.ADMIN_PASSWORD || '';
  return password.length > 0;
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

function writeClaimedAdminAtomic(record: StoredAdminAuth): void {
  ensureDataDirs();
  const tmpFile = path.join(DATA_DIR, `.admin-auth.${crypto.randomBytes(6).toString('hex')}.tmp`);
  fs.writeFileSync(tmpFile, JSON.stringify(record, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpFile, ADMIN_AUTH_FILE);
}

function createSignedToken(passwordVersion = getCurrentPasswordVersion()): string {
  const payload = {
    role: 'admin',
    pwv: passwordVersion,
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

function verifySignedToken(token: string): { role: 'admin' } | null {
  const parts = token.split('.');
  if (parts.length !== 2) {
    return null;
  }
  const [encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) {
    return null;
  }
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  if (!safeCompareStrings(providedSig, expectedSig)) {
    return null;
  }
  try {
    const decoded = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as {
      role?: string;
      pwv?: number;
      exp?: number;
    };
    if (decoded.role !== 'admin' || typeof decoded.exp !== 'number' || decoded.exp < Date.now()) {
      return null;
    }
    if (decoded.pwv !== getCurrentPasswordVersion()) {
      return null;
    }
    return { role: 'admin' };
  } catch {
    return null;
  }
}

function sanitizeSafeUrl(
  value: unknown,
  options: { allowMailto?: boolean; allowHash?: boolean } = {}
): string {
  if (typeof value !== 'string') {
    return '';
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return '';
  }
  if (
    trimmed.startsWith('/src/assets/') ||
    trimmed.startsWith('/assets/') ||
    trimmed.startsWith('/uploads/')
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

function sanitizePortfolioPayload(input: PortfolioData): PortfolioData | null {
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
    : DEFAULT_PORTFOLIO_DATA.navigation;

  // Ensure all sections exist in navigation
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

function requireAdminAuth(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const verified = verifySignedToken(token);
  if (!verified) {
    res.status(401).json({ error: 'Invalid or expired session' });
    return;
  }
  next();
}

async function startServer(): Promise<void> {
  ensureDataDirs();
  const app = express();
  app.use(express.json({ limit: '22mb' }));

  // Serve uploaded media safely from confined directory
  app.use('/uploads', express.static(UPLOADS_DIR));

  app.get('/api/portfolio', (_req, res) => {
    res.json(readPortfolio());
  });

  app.get('/api/admin/status', (_req, res) => {
    const envManaged = hasEnvAdmin();
    const claimed = readClaimedAdmin() !== null;
    res.json({
      configured: envManaged || claimed,
      envManaged,
    });
  });

  app.post('/api/admin/claim', (req, res) => {
    if (hasEnvAdmin() || readClaimedAdmin() !== null) {
      res.status(409).json({ error: 'Admin access is already configured' });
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

    ensureDataDirs();
    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = hashPassword(password, salt);
    const now = new Date().toISOString();
    const record: StoredAdminAuth = {
      salt,
      passwordHash,
      createdAt: now,
      updatedAt: now,
      passwordVersion: 1,
    };
    try {
      fs.writeFileSync(ADMIN_AUTH_FILE, JSON.stringify(record, null, 2), {
        encoding: 'utf8',
        mode: 0o600,
        flag: 'wx',
      });
    } catch {
      res.status(409).json({ error: 'Admin access is already configured' });
      return;
    }
    const token = createSignedToken(1);
    res.status(201).json({ token });
  });

  app.post('/api/admin/login', (req, res) => {
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!password) {
      res.status(400).json({ error: 'Password is required' });
      return;
    }
    if (password.length > MAX_PASSWORD_LENGTH) {
      res.status(400).json({ error: 'Invalid password' });
      return;
    }

    if (hasEnvAdmin()) {
      const envPassword = process.env.ADMIN_PASSWORD || '';
      if (safeCompareStrings(password, envPassword)) {
        res.json({ token: createSignedToken(0) });
        return;
      }
      res.status(401).json({ error: 'Invalid password' });
      return;
    }

    const claimed = readClaimedAdmin();
    if (!claimed) {
      res.status(409).json({ error: 'Admin access not initialized yet' });
      return;
    }

    const candidateHash = hashPassword(password, claimed.salt);
    if (safeCompareStrings(candidateHash, claimed.passwordHash)) {
      const version = typeof claimed.passwordVersion === 'number' ? claimed.passwordVersion : 1;
      res.json({ token: createSignedToken(version) });
      return;
    }

    res.status(401).json({ error: 'Invalid password' });
  });

  app.post('/api/admin/change-password', requireAdminAuth, (req, res) => {
    if (hasEnvAdmin()) {
      res.status(409).json({
        error: 'Password is managed via the ADMIN_PASSWORD environment secret. Update it in Settings → Secrets.',
      });
      return;
    }

    const currentPassword =
      typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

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
      res.status(400).json({ error: 'New password must be different from your current password' });
      return;
    }

    const claimed = readClaimedAdmin();
    if (!claimed) {
      res.status(409).json({ error: 'Admin access not initialized yet' });
      return;
    }

    const currentHash = hashPassword(currentPassword, claimed.salt);
    if (!safeCompareStrings(currentHash, claimed.passwordHash)) {
      res.status(401).json({ error: 'Current password is incorrect' });
      return;
    }

    const nextVersion =
      (typeof claimed.passwordVersion === 'number' ? claimed.passwordVersion : 1) + 1;
    const newSalt = crypto.randomBytes(16).toString('hex');
    const newHash = hashPassword(newPassword, newSalt);
    const updated: StoredAdminAuth = {
      salt: newSalt,
      passwordHash: newHash,
      createdAt: claimed.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      passwordVersion: nextVersion,
    };

    try {
      writeClaimedAdminAtomic(updated);
    } catch {
      res.status(500).json({ error: 'Failed to update password. Please try again.' });
      return;
    }

    const nextToken = createSignedToken(nextVersion);
    res.json({ updated: true, token: nextToken });
  });

  app.put('/api/portfolio', requireAdminAuth, (req, res) => {
    const sanitized = sanitizePortfolioPayload(req.body as PortfolioData);
    if (!sanitized) {
      res.status(400).json({ error: 'Invalid portfolio payload' });
      return;
    }
    writePortfolio(sanitized);
    res.json(sanitized);
  });

  app.post('/api/portfolio/reset', requireAdminAuth, (_req, res) => {
    writePortfolio(DEFAULT_PORTFOLIO_DATA);
    res.json(DEFAULT_PORTFOLIO_DATA);
  });

  app.post('/api/media/upload', requireAdminAuth, (req, res) => {
    const rawName = typeof req.body?.name === 'string' ? req.body.name.trim() : 'upload';
    const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType.trim() : '';
    const dataBase64 = typeof req.body?.dataBase64 === 'string' ? req.body.dataBase64 : '';

    const meta = MIME_TO_EXT[mimeType];
    if (!meta) {
      res.status(400).json({ error: 'Unsupported media format. Use JPG, PNG, WEBP, GIF, MP4, or WEBM.' });
      return;
    }

    const cleanBase64 = dataBase64.includes(',') ? dataBase64.split(',')[1] : dataBase64;
    if (!cleanBase64) {
      res.status(400).json({ error: 'Missing file payload' });
      return;
    }

    const buffer = Buffer.from(cleanBase64, 'base64');
    if (buffer.byteLength === 0 || buffer.byteLength > MAX_UPLOAD_BYTES) {
      res.status(400).json({ error: 'File must be between 1 byte and 15 MB' });
      return;
    }

    ensureDataDirs();
    const safeDiskName = `${Date.now()}_${crypto.randomBytes(6).toString('hex')}${meta.ext}`;
    const resolvedTarget = path.resolve(UPLOADS_DIR, safeDiskName);
    if (!resolvedTarget.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid destination path' });
      return;
    }

    fs.writeFileSync(resolvedTarget, buffer);

    const asset: MediaAsset = {
      id: `med-${crypto.randomBytes(6).toString('hex')}`,
      name: rawName.replace(/[^a-zA-Z0-9._\-\s]/g, '').slice(0, 80) || 'Uploaded Asset',
      url: `/uploads/${safeDiskName}`,
      type: meta.type,
      mimeType,
      uploadedAt: new Date().toISOString(),
    };

    res.status(201).json(asset);
  });

  app.delete('/api/media/:filename', requireAdminAuth, (req, res) => {
    const filename = String(req.params.filename || '').trim();
    if (!filename || filename.includes('/') || filename.includes('\\') || filename.includes('..')) {
      res.status(400).json({ error: 'Invalid filename' });
      return;
    }
    const resolvedTarget = path.resolve(UPLOADS_DIR, filename);
    if (!resolvedTarget.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid path' });
      return;
    }
    if (fs.existsSync(resolvedTarget)) {
      fs.unlinkSync(resolvedTarget);
    }
    res.json({ deleted: true });
  });

  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found' });
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MUHAMMED SAHAL K portfolio server listening on http://localhost:${PORT}`);
  });
}

startServer();
