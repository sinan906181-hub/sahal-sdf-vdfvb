export type SkillCategory = 'CODE' | 'DESIGN' | 'MOTION' | 'AI';

export type ProjectLayoutType = 'large' | 'small' | 'horizontal';

export type SectionKey = 'home' | 'about' | 'skills' | 'services' | 'work' | 'contact';

export type ServiceIconKey =
  | 'code'
  | 'layout'
  | 'palette'
  | 'film'
  | 'sparkles'
  | 'cpu'
  | 'globe'
  | 'layers';

export type HeroBackgroundStyle = 'grid' | 'radial' | 'gradient' | 'minimal';
export type HeroAnimationStyle = 'blur-rise' | 'slide-left' | 'scale-in' | 'none';
export type AnimationIntensity = 'subtle' | 'standard' | 'dynamic';
export type GradientStyle = 'none' | 'subtle-accent' | 'obsidian-radial';

export interface InfoBlock {
  id: string;
  label: string;
  value: string;
  accent?: boolean;
}

export interface StatItem {
  id: string;
  value: string;
  label: string;
}

export interface SkillItem {
  id: string;
  name: string;
  category: SkillCategory;
  proficiency: number;
  detail: string;
}

export interface ServiceItem {
  id: string;
  number: string;
  title: string;
  description: string;
  deliverable: string;
  icon: ServiceIconKey;
}

export interface ProjectItem {
  id: string;
  number: string;
  title: string;
  category: string;
  description: string;
  year: string;
  imageUrl: string;
  videoUrl: string;
  projectUrl: string;
  featured: boolean;
  layout: ProjectLayoutType;
  role: string;
  stack: string;
}

export interface SocialLink {
  id: string;
  label: string;
  handle: string;
  url: string;
}

export interface NavSectionItem {
  id: SectionKey;
  label: string;
  enabled: boolean;
}

export interface MediaAsset {
  id: string;
  name: string;
  url: string;
  type: 'image' | 'video';
  mimeType: string;
  uploadedAt: string;
}

export interface ThemeConfig {
  accentColor: string;
  backgroundColor: string;
  surfaceColor: string;
  textColor: string;
  gradientStyle: GradientStyle;
  glowIntensity: number;
}

export interface AnimationConfig {
  introEnabled: boolean;
  sectionAnimations: boolean;
  scrollAnimations: boolean;
  hoverEffects: boolean;
  intensity: AnimationIntensity;
}

export interface SiteSettings {
  websiteTitle: string;
  faviconUrl: string;
  seoTitle: string;
  seoDescription: string;
  socialPreviewImage: string;
  footerText: string;
}

export interface PortfolioData {
  schemaVersion: number;
  brandName: string;
  hero: {
    label: string;
    firstName: string;
    lastName: string;
    supportingText: string;
    description: string;
    ctaLabel: string;
    ctaUrl: string;
    statusText: string;
    portraitUrl: string;
    backgroundStyle: HeroBackgroundStyle;
    animationStyle: HeroAnimationStyle;
    year: string;
  };
  about: {
    statementLines: string[];
    description: string;
    imageUrl: string;
    infoBlocks: InfoBlock[];
    stats: StatItem[];
  };
  skills: SkillItem[];
  services: ServiceItem[];
  projects: ProjectItem[];
  contact: {
    headlineLines: string[];
    subcopy: string;
    ctaLabel: string;
    ctaUrl: string;
    email: string;
    location: string;
    socials: SocialLink[];
  };
  navigation: NavSectionItem[];
  theme: ThemeConfig;
  animations: AnimationConfig;
  settings: SiteSettings;
  mediaLibrary: MediaAsset[];
}
