import { useState } from 'react';
import { ArrowUp, ArrowUpRight, Check, Copy, Loader2, Send } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { AnimationConfig, NavSectionItem, PortfolioData } from '../types/portfolio.ts';
import { MagneticButton } from './MagneticButton.tsx';
import { SectionHeaderBanner } from './SectionHeaderBanner.tsx';
import { LetterReveal } from './TextMotion.tsx';

interface ContactSectionProps {
  brandName: string;
  contact: PortfolioData['contact'];
  navigation: NavSectionItem[];
  footerText: string;
  animations: AnimationConfig;
  onNavigate: (sectionId: string) => void;
}

const EASE = [0.16, 1, 0.3, 1] as const;

function getSafeSocialHref(url: string): string {
  try {
    const parsed = new URL(url);
    if (
      parsed.protocol === 'https:' ||
      parsed.protocol === 'http:' ||
      parsed.protocol === 'mailto:' ||
      parsed.protocol === 'tel:'
    ) {
      return url;
    }
    return '#';
  } catch {
    return '#';
  }
}

export function ContactSection({
  brandName: _brandName,
  contact,
  navigation,
  footerText,
  animations,
  onNavigate,
}: ContactSectionProps) {
  const [copied, setCopied] = useState(false);
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [projectBrief, setProjectBrief] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [briefReady, setBriefReady] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [copiedBrief, setCopiedBrief] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(contact.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleComposeBrief = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!senderName.trim() || !senderEmail.trim() || !projectBrief.trim()) {
      setFormError('Please fill in your name, email, and project message.');
      return;
    }

    setSubmitting(true);
    window.setTimeout(() => {
      setSubmitting(false);
      setBriefReady(true);
    }, 320);
  };

  const formattedMailto = (() => {
    const subject = encodeURIComponent(`Project Inquiry from ${senderName.trim() || 'Client'}`);
    const body = encodeURIComponent(
      `Name: ${senderName.trim()}\nEmail: ${senderEmail.trim()}\n\nMessage:\n${projectBrief.trim()}`
    );
    return `mailto:${contact.email}?subject=${subject}&body=${body}`;
  })();

  const handleCopyBrief = async () => {
    const summary = `To: ${contact.email}\nFrom: ${senderName.trim()} (${senderEmail.trim()})\n\n${projectBrief.trim()}`;
    try {
      await navigator.clipboard.writeText(summary);
      setCopiedBrief(true);
      setTimeout(() => setCopiedBrief(false), 2200);
    } catch {
      setCopiedBrief(false);
    }
  };

  const safeCtaUrl = getSafeSocialHref(contact.ctaUrl || `mailto:${contact.email}`);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer id="contact" className="relative scroll-mt-16 bg-[#000000]">
      <div className="relative z-10 max-w-[1440px] mx-auto">
        <SectionHeaderBanner
          title="Contact"
          subtitle="Collaborate"
          indexLabel="06 / 06"
          animations={animations}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 border-b border-[#B8FF00]/16">
          {/* Left Column: Headline + Inquiry Form */}
          <div className="lg:col-span-7 px-5 py-10 sm:p-12 lg:p-16 xl:p-20 border-b lg:border-b-0 lg:border-r border-[#B8FF00]/16 flex flex-col justify-between gap-10 lg:gap-12">
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-[-0.03em] leading-[1.08] text-[#FFFFFF]">
              {contact.headlineLines.map((line, idx) => (
                <LetterReveal
                  key={idx}
                  as="span"
                  text={line}
                  enabled={animations.sectionAnimations}
                  mode="inView"
                  delay={idx * 0.14}
                  stagger={0.028}
                  duration={0.54}
                  blur
                  className={
                    idx === contact.headlineLines.length - 1
                      ? 'block text-[#B8FF00]'
                      : 'block text-[#FFFFFF]'
                  }
                />
              ))}
            </h2>

            {/* Quick Inquiry Form */}
            <form
              onSubmit={handleComposeBrief}
              noValidate
              className="border border-[#B8FF00]/24 bg-[#000000] p-6 sm:p-8 space-y-6"
            >
              <div className="flex items-center justify-between font-mono text-[11px] tracking-[0.14em] text-[#FFFFFF]/55">
                <span>Project Inquiry</span>
                <span className="text-[#B8FF00]">Direct Dispatch</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <label className="group block">
                  <span className="block font-mono text-xs tracking-[0.08em] text-[#FFFFFF]/60 group-focus-within:text-[#B8FF00] transition-colors mb-2">
                    Name
                  </span>
                  <input
                    type="text"
                    required
                    value={senderName}
                    onChange={(e) => {
                      setSenderName(e.target.value);
                      setBriefReady(false);
                      setFormError(null);
                    }}
                    placeholder="Your name"
                    className="w-full lime-input px-3.5 py-2.5 text-[15px] min-h-[44px]"
                  />
                </label>

                <label className="group block">
                  <span className="block font-mono text-xs tracking-[0.08em] text-[#FFFFFF]/60 group-focus-within:text-[#B8FF00] transition-colors mb-2">
                    Email
                  </span>
                  <input
                    type="email"
                    required
                    value={senderEmail}
                    onChange={(e) => {
                      setSenderEmail(e.target.value);
                      setBriefReady(false);
                      setFormError(null);
                    }}
                    placeholder="you@domain.com"
                    className="w-full lime-input px-3.5 py-2.5 text-[15px] min-h-[44px]"
                  />
                </label>
              </div>

              <label className="group block">
                <span className="block font-mono text-xs tracking-[0.08em] text-[#FFFFFF]/60 group-focus-within:text-[#B8FF00] transition-colors mb-2">
                  Message
                </span>
                <textarea
                  rows={3}
                  required
                  value={projectBrief}
                  onChange={(e) => {
                    setProjectBrief(e.target.value);
                    setBriefReady(false);
                    setFormError(null);
                  }}
                  placeholder="Tell me what we are building..."
                  className="w-full lime-input px-3.5 py-2.5 text-[15px] resize-none"
                />
              </label>

              <AnimatePresence mode="wait">
                {formError && (
                  <motion.p
                    key="form-error"
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.2 }}
                    className="text-xs font-mono text-[#B8FF00] border border-[#B8FF00]/50 bg-[#B8FF00]/[0.08] px-3.5 py-2.5"
                    role="alert"
                  >
                    {formError}
                  </motion.p>
                )}
              </AnimatePresence>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <MagneticButton
                  type="submit"
                  disabled={submitting}
                  strength={4}
                  enabled={animations.hoverEffects}
                  className="inline-flex items-center gap-2 lime-btn-primary font-mono text-xs font-semibold tracking-[0.1em] px-6 py-3 cursor-pointer min-h-[44px]"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  <span>{submitting ? 'Preparing...' : 'Send Message'}</span>
                </MagneticButton>

                <AnimatePresence>
                  {briefReady && (
                    <motion.div
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.22, ease: EASE }}
                      className="flex flex-wrap items-center gap-2"
                    >
                      <a
                        href={formattedMailto}
                        className="inline-flex items-center gap-1.5 lime-btn-primary font-mono text-xs font-semibold tracking-[0.06em] px-3.5 py-2 min-h-[40px]"
                      >
                        <span>Open Email App</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                      <button
                        type="button"
                        onClick={handleCopyBrief}
                        className="inline-flex items-center gap-1.5 lime-btn-secondary font-mono text-xs tracking-[0.06em] px-3.5 py-2 cursor-pointer min-h-[40px]"
                      >
                        {copiedBrief ? (
                          <Check className="w-3.5 h-3.5 text-[#B8FF00]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedBrief ? 'Copied Brief' : 'Copy Brief'}</span>
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </form>

            <motion.div
              initial={animations.sectionAnimations ? { opacity: 0, y: 12 } : false}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ duration: 0.48, delay: 0.14, ease: EASE }}
              className="flex flex-wrap items-center gap-4"
            >
              <MagneticButton
                href={safeCtaUrl}
                target={safeCtaUrl.startsWith('http') ? '_blank' : undefined}
                rel={safeCtaUrl.startsWith('http') ? 'noopener noreferrer' : undefined}
                strength={4}
                enabled={animations.hoverEffects}
                className="inline-flex items-center gap-2.5 lime-btn-primary font-mono text-xs font-semibold tracking-[0.1em] px-6 py-3.5 whitespace-nowrap min-h-[46px]"
              >
                <span>{contact.ctaLabel}</span>
                <ArrowUpRight className="w-4 h-4" />
              </MagneticButton>

              <MagneticButton
                strength={4}
                enabled={animations.hoverEffects}
                onClick={handleCopyEmail}
                className="inline-flex items-center gap-2 lime-btn-secondary font-mono text-xs tracking-[0.06em] px-5 py-3.5 cursor-pointer whitespace-nowrap min-h-[46px]"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-[#B8FF00]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copied ? 'Copied' : `${contact.email} · Copy`}</span>
              </MagneticButton>
            </motion.div>
          </div>

          {/* Right Column: Contact Details & Social Channels */}
          <div className="lg:col-span-5 flex flex-col justify-between bg-[#000000]">
            <div className="px-5 py-8 sm:p-12 border-b border-[#B8FF00]/16">
              <p className="text-[15px] sm:text-base text-[#FFFFFF]/76 leading-[1.72]">
                {contact.subcopy}
              </p>
              <p className="mt-4 font-mono text-xs tracking-[0.12em] text-[#B8FF00]">
                {contact.location}
              </p>
            </div>

            <div className="divide-y divide-[#B8FF00]/16">
              {contact.socials.map((social, idx) => (
                <motion.a
                  key={social.id}
                  href={getSafeSocialHref(social.url)}
                  target={
                    social.url.startsWith('mailto:') || social.url.startsWith('tel:')
                      ? undefined
                      : '_blank'
                  }
                  rel={
                    social.url.startsWith('mailto:') || social.url.startsWith('tel:')
                      ? undefined
                      : 'noopener noreferrer'
                  }
                  initial={animations.sectionAnimations ? { opacity: 0, y: 12 } : false}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 'some' }}
                  transition={{ duration: 0.44, delay: idx * 0.06, ease: EASE }}
                  className="group px-5 sm:px-12 py-6 flex items-center justify-between gap-4 bg-[#000000] hover:bg-[#B8FF00]/[0.05] transition-colors duration-250"
                >
                  <div>
                    <span className="block font-mono text-xs tracking-[0.12em] text-[#B8FF00]/72 group-hover:text-[#B8FF00] transition-colors">
                      {social.label}
                    </span>
                    <span className="mt-1.5 block text-[15px] font-medium text-[#FFFFFF] group-hover:translate-x-1 transition-transform duration-250 ease-[cubic-bezier(0.16,1,0.3,1)]">
                      {social.handle}
                    </span>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-[#B8FF00]/65 group-hover:text-[#B8FF00] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-[transform,color] duration-200" />
                </motion.a>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Footer + Back-to-Top */}
        <div className="px-5 sm:px-10 lg:px-16 py-10 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 border-b border-[#B8FF00]/16 pb-8">
            <div className="flex items-center gap-4">
              <p className="text-sm text-[#FFFFFF]/65">
                Creative Mind. Digital Skills. Powerful Results.
              </p>
            </div>

            <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-6">
              {navigation
                .filter((item) => item.enabled)
                .map((item) => (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(item.id);
                    }}
                    className="group relative font-mono text-xs tracking-[0.1em] text-[#FFFFFF]/65 hover:text-[#B8FF00] transition-colors whitespace-nowrap py-1"
                  >
                    <span>{item.label}</span>
                    <span
                      aria-hidden="true"
                      className="absolute left-0 right-0 bottom-0 h-px bg-[#B8FF00] origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-250"
                    />
                  </a>
                ))}
            </nav>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 font-mono text-xs tracking-[0.1em] text-[#FFFFFF]/55">
            <span>{footerText}</span>
            <div className="flex flex-wrap items-center gap-6">
              {contact.socials
                .filter((s) => s.url.startsWith('http'))
                .map((s) => (
                  <a
                    key={`footer-${s.id}`}
                    href={getSafeSocialHref(s.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#FFFFFF]/65 hover:text-[#B8FF00] transition-colors py-1"
                  >
                    {s.label}
                  </a>
                ))}
              <MagneticButton
                strength={3}
                enabled={animations.hoverEffects}
                onClick={scrollToTop}
                ariaLabel="Back to top"
                className="inline-flex items-center gap-2 lime-btn-secondary px-4 py-2 cursor-pointer whitespace-nowrap min-h-[40px]"
              >
                <span>Back to top</span>
                <ArrowUp className="w-3.5 h-3.5" />
              </MagneticButton>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
