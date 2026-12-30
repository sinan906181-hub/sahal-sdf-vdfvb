import type { PortfolioData } from '../types/portfolio.ts';

export const DEFAULT_PORTFOLIO_DATA: PortfolioData = {
  schemaVersion: 24,
  brandName: 'SAHAL',
  hero: {
    label: 'SAHAL · Creative Digital Professional',
    firstName: 'SAHAL',
    lastName: '',
    supportingText: 'Creative Digital Professional',
    description:
      'Designing bold visual identities, high-retention video edits, cinematic posters, and modern web experiences that help creators and brands stand out with precision.',
    ctaLabel: 'Explore My Work',
    ctaUrl: '#work',
    statusText: 'Open for Selective Projects · Available Worldwide · Remote Studio',
    portraitUrl: '/assets/aistudio/image__1__bbe1b593.png',
    backgroundStyle: 'grid',
    animationStyle: 'blur-rise',
    year: '2026',
  },
  about: {
    statementLines: ['Turning creative vision', 'into purposeful', 'digital craft'],
    description:
      'Hi, I’m Sahal. I’m a young creative who enjoys learning and creating things with technology and design. I like video editing, poster design, graphic design, and making websites.',
    imageUrl: '',
    infoBlocks: [
      {
        id: 'ib-status',
        label: 'Status',
        value: 'Open for Selective Projects',
        accent: true,
      },
      {
        id: 'ib-about',
        label: 'About Me',
        value:
          'I’m always interested in trying new ideas and improving my skills. I enjoy turning simple ideas into creative visuals and digital projects.',
      },
      {
        id: 'ib-interests',
        label: 'My Interests',
        value:
          'Video Editing, Graphic Design, Poster Design, Web Design, and Creative Content.',
      },
      {
        id: 'ib-goal',
        label: 'My Goal',
        value:
          'My goal is to keep learning, improve my creativity, and create better projects that I can be proud of.',
      },
    ],
    stats: [
      {
        id: 'st-1',
        value: '1 Year',
        label: 'Experience',
      },
      {
        id: 'st-2',
        value: '140+ Projects',
        label: 'Delivered',
      },
      {
        id: 'st-3',
        value: '65+ Clients',
        label: 'Clients',
      },
    ],
  },
  skills: [
    {
      id: 'sk-video',
      name: 'Video Editing',
      category: 'MOTION',
      proficiency: 96,
      detail:
        'Story-driven pacing, crisp sound design, and filmic color grading tailored for commercial films, documentaries, and creator channels.',
    },
    {
      id: 'sk-graphic',
      name: 'Graphic Design',
      category: 'DESIGN',
      proficiency: 94,
      detail:
        'Cohesive visual systems, typography-led brand assets, and print-ready layouts built for lasting brand recognition.',
    },
    {
      id: 'sk-poster',
      name: 'Poster Design',
      category: 'DESIGN',
      proficiency: 95,
      detail:
        'Bold architectural compositions and expressive key art crafted for events, campaigns, film releases, and editorial exhibitions.',
    },
    {
      id: 'sk-thumbnail',
      name: 'Thumbnail Design',
      category: 'DESIGN',
      proficiency: 97,
      detail:
        'High-contrast, curiosity-led visual hooks engineered to maximize click-through rates without sacrificing brand polish.',
    },
    {
      id: 'sk-uiux',
      name: 'UI/UX Design',
      category: 'DESIGN',
      proficiency: 91,
      detail:
        'Intuitive user flows, clean information architecture, and refined component systems tested for effortless digital interaction.',
    },
    {
      id: 'sk-web',
      name: 'Web Design',
      category: 'CODE',
      proficiency: 92,
      detail:
        'Responsive, fast-loading dark and editorial web experiences combining strong visual hierarchy with modern front-end craft.',
    },
    {
      id: 'sk-motion',
      name: 'Motion Graphics',
      category: 'MOTION',
      proficiency: 89,
      detail:
        'Kinetic typography, title sequences, and smooth UI animations that bring static brand elements to life on screen.',
    },
    {
      id: 'sk-content',
      name: 'Creative Content',
      category: 'MOTION',
      proficiency: 93,
      detail:
        'End-to-end digital campaign ideation and cross-platform visual direction designed for modern social and web audiences.',
    },
  ],
  services: [
    {
      id: 'srv-1',
      number: '01',
      title: 'Video Editing',
      description:
        'Full post-production for YouTube documentaries, brand films, and short-form reels with precision pacing, soundscapes, and color.',
      deliverable: '4K Master Cut · Color Grade · Sound Mix',
      icon: 'film',
    },
    {
      id: 'srv-2',
      number: '02',
      title: 'Poster Design',
      description:
        'Custom exhibition, film, music, and event posters balancing bold typographic structure with atmospheric imagery.',
      deliverable: 'Print Ready CMYK · Digital Social Ratios',
      icon: 'layers',
    },
    {
      id: 'srv-3',
      number: '03',
      title: 'Graphic Design',
      description:
        'Brand identity kits, packaging mockups, pitch decks, and editorial collateral crafted with disciplined visual consistency.',
      deliverable: 'Brand Assets · Vector Source · Style Guide',
      icon: 'palette',
    },
    {
      id: 'srv-4',
      number: '04',
      title: 'Social Media Design',
      description:
        'Scroll-stopping carousel templates, launch graphics, and cohesive feed systems tailored for creators and modern brands.',
      deliverable: 'Carousel Kits · Story Templates · Launch Graphics',
      icon: 'sparkles',
    },
    {
      id: 'srv-5',
      number: '05',
      title: 'Thumbnail Design',
      description:
        'High-performing YouTube thumbnails built around clear focal hierarchy, dramatic lighting, and instant readability at any size.',
      deliverable: 'A/B Variations · PSD Source · 16:9 Exports',
      icon: 'layout',
    },
    {
      id: 'srv-6',
      number: '06',
      title: 'Web Design',
      description:
        'Bespoke portfolio, agency, and product landing pages designed for clarity, responsiveness, and strong conversion.',
      deliverable: 'Responsive UI · Interactive Prototype · Production Handoff',
      icon: 'code',
    },
  ],
  projects: [
    {
      id: 'prj-1',
      number: '01',
      title: 'Sheru Bhai Orders Golden Helicopter',
      category: 'Video',
      description:
        'Creative short-form AI visual story featuring high-impact pacing, cinematic framing, sound design, and crisp color grading.',
      year: '2026',
      imageUrl: '',
      videoUrl: '/assets/aistudio/Sheru_Bhai_orders_golden_helicopter_3bcedf75__1__006d2903.mp4',
      projectUrl: '',
      featured: true,
      layout: 'large',
      role: 'SAHAL Video Studio',
      stack: 'Video · Open Preview',
    },
    {
      id: 'prj-2',
      number: '02',
      title: 'Jackfruit Street Story — Short Edit',
      category: 'Video',
      description:
        'Story-driven social short edit combining rhythmic cuts, atmospheric audio balance, and engaging visual storytelling.',
      year: '2026',
      imageUrl: '',
      videoUrl: '/assets/aistudio/Man_asking_for_jackfruit_ae47c2fb__1__8ee0b53c.mp4',
      projectUrl: '',
      featured: true,
      layout: 'large',
      role: 'SAHAL Video Studio',
      stack: 'Video · Open Preview',
    },
    {
      id: 'prj-4',
      number: '03',
      title: 'Wedding Feast Story — Short Edit',
      category: 'Video',
      description:
        'Character-led short video edit crafted with expressive pacing, rich color grading, and crisp ambient audio design.',
      year: '2026',
      imageUrl: '',
      videoUrl: '/assets/aistudio/Man_eating_at_wedding_feast_70cc3ccb_a4cddfb9.mp4',
      projectUrl: '',
      featured: true,
      layout: 'large',
      role: 'SAHAL Video Studio',
      stack: 'Video · Open Preview',
    },
    {
      id: 'prj-5',
      number: '04',
      title: 'Helicopter Gold Drop — Concept Film',
      category: 'Video',
      description:
        'High-energy visual storytelling reel combining dramatic aerial framing, dynamic sound effects, and cinematic sequence transitions.',
      year: '2026',
      imageUrl: '',
      videoUrl: '/assets/aistudio/Helicopter_drops_gold_at_school_c2f13515__1__864b7518.mp4',
      projectUrl: '',
      featured: true,
      layout: 'horizontal',
      role: 'SAHAL Video Studio',
      stack: 'Video · Open Preview',
    },
  ],
  contact: {
    headlineLines: ["Let's Create", 'Something Great.'],
    subcopy:
      'Whether you need a high-impact showreel, custom poster series, creator thumbnails, or a modern web presence, send a note and let us map out the vision.',
    ctaLabel: 'Send Message',
    ctaUrl: 'mailto:ngsahal212@gmail.com',
    email: 'ngsahal212@gmail.com',
    location: 'Available Worldwide · Remote Studio',
    socials: [
      {
        id: 'soc-phone',
        label: 'Phone',
        handle: '8086671798',
        url: 'tel:+918086671798',
      },
      {
        id: 'soc-yt',
        label: 'YouTube',
        handle: 'youtube.com/@pixora212',
        url: 'https://www.youtube.com/@pixora212',
      },
      {
        id: 'soc-yt-darkframe',
        label: 'YouTube · DARKFRAME',
        handle: 'youtube.com/@DARKFRAME-12',
        url: 'https://www.youtube.com/@DARKFRAME-12',
      },
      {
        id: 'soc-pin',
        label: 'Pinterest',
        handle: 'pin.it/1JgagLNcR',
        url: 'https://pin.it/1JgagLNcR',
      },
    ],
  },
  navigation: [
    { id: 'home', label: 'Home', enabled: true },
    { id: 'about', label: 'About', enabled: true },
    { id: 'skills', label: 'Skills', enabled: true },
    { id: 'services', label: 'Services', enabled: true },
    { id: 'work', label: 'Projects', enabled: true },
    { id: 'contact', label: 'Contact', enabled: true },
  ],
  theme: {
    accentColor: '#B8FF00',
    backgroundColor: '#000000',
    surfaceColor: '#000000',
    textColor: '#FFFFFF',
    gradientStyle: 'subtle-accent',
    glowIntensity: 35,
  },
  animations: {
    introEnabled: true,
    sectionAnimations: true,
    scrollAnimations: true,
    hoverEffects: true,
    intensity: 'standard',
  },
  settings: {
    websiteTitle: 'SAHAL — Creative Digital Professional',
    faviconUrl: '',
    seoTitle: 'SAHAL — Creative Digital Professional',
    seoDescription:
      'Designing bold visual identities, high-retention video edits, cinematic posters, and modern web experiences that help creators and brands stand out with precision.',
    socialPreviewImage: '/assets/aistudio/image__1__bbe1b593.png',
    footerText: '© 2026 SAHAL. All rights reserved.',
  },
  mediaLibrary: [
    {
      id: 'med-hero',
      name: 'SAHAL — Portrait',
      url: '/assets/aistudio/image__1__bbe1b593.png',
      type: 'image',
      mimeType: 'image/png',
      uploadedAt: '2026-12-09T00:00:00.000Z',
    },
    {
      id: 'med-vid-1',
      name: 'Sheru Bhai Orders Golden Helicopter',
      url: '/assets/aistudio/Sheru_Bhai_orders_golden_helicopter_3bcedf75__1__006d2903.mp4',
      type: 'video',
      mimeType: 'video/mp4',
      uploadedAt: '2026-12-09T00:00:00.000Z',
    },
    {
      id: 'med-vid-2',
      name: 'Jackfruit Street Story — Short Edit',
      url: '/assets/aistudio/Man_asking_for_jackfruit_ae47c2fb__1__8ee0b53c.mp4',
      type: 'video',
      mimeType: 'video/mp4',
      uploadedAt: '2026-12-09T00:00:00.000Z',
    },
    {
      id: 'med-vid-3',
      name: 'Wedding Feast Story — Short Edit',
      url: '/assets/aistudio/Man_eating_at_wedding_feast_70cc3ccb_a4cddfb9.mp4',
      type: 'video',
      mimeType: 'video/mp4',
      uploadedAt: '2026-12-09T00:00:00.000Z',
    },
    {
      id: 'med-vid-4',
      name: 'Helicopter Gold Drop — Concept Film',
      url: '/assets/aistudio/Helicopter_drops_gold_at_school_c2f13515__1__864b7518.mp4',
      type: 'video',
      mimeType: 'video/mp4',
      uploadedAt: '2026-12-09T00:00:00.000Z',
    },
  ],
};
