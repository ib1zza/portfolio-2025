export interface PortfolioLink {
  label: string;
  href: string;
}

type ProjectKind = "commercial" | "pet" | "legacy" | "current" | "internal";

type ProjectAvailability =
  | "public"
  | "private"
  | "offline"
  | "unreleased"
  | "nda";

interface ProjectMetric {
  label: string;
  value: string;
  note?: string;
}

interface CaseStudyBlock {
  problem: string;
  solution: string;
  result?: string;
}

export interface ProjectModel {
  kind:
    | "tooth"
    | "shirt"
    | "printer"
    | "chat-bubble"
    | "kanban-board"
    | "logo"
    | "macintosh";
  label: string;
  src?: string;
  scale?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  extras?: Array<{
    src: string;
    scale?: number;
    position?: [number, number, number];
    rotation?: [number, number, number];
  }>;
  logo?: {
    src: string;
    scale?: number;
    position?: [number, number, number];
    rotationSpeed?: number;
  };
}

export interface PortfolioProject {
  id: string;
  title: string;
  year: string;
  status: string;
  role: string;
  stack: string[];
  summary: string;
  kind?: ProjectKind;
  availability?: ProjectAvailability;
  featured?: boolean;
  priority?: number;
  client?: string;
  agency?: string;
  period?: string;
  responsibilities?: string[];
  features?: string[];
  highlights: string[];
  metrics?: ProjectMetric[];
  caseStudy?: CaseStudyBlock;
  accessNote?: string;
  model?: ProjectModel;
  links: PortfolioLink[];
  images?: Array<{
    src: string;
    alt: string;
    caption?: string;
  }>;
  /** Tall or multi-page shots for MacWeb. Falls back to `images` if omitted. */
  macWebSnapshots?: Array<{
    src: string;
    alt?: string;
  }>;
}

export interface ProjectSection {
  id: string;
  title: string;
  description: string;
  projectIds: string[];
}

export interface EducationItem {
  id: string;
  title: string;
  place: string;
  period: string;
  description: string;
}

export interface ExperienceItem {
  id: string;
  company: string;
  period: string;
  role: string;
  highlights: string[];
}

export const portfolio = {
  profile: {
    name: "Mikhail Pshenichny",
    role: "Lead Frontend developer",
    location: "Saint Petersburg, Russia",
    summary:
      "Lead Frontend developer at 3D Outlet, with commercial experience in Nuxt, Vue, React, and TypeScript. I build responsive interfaces, reusable UI kits, animation-rich pages, and performance-oriented production websites.",
    focus: [
      "Commercial Nuxt/Vue websites",
      "React + TypeScript applications",
      "Reusable UI kits",
      "Interface animation",
      "Lighthouse and frontend performance",
    ],
  },
  focusAreas: [
    "Nuxt/Vue production websites",
    "React + TypeScript applications",
    "UI kit development",
    "Animation and transitions",
    "Frontend performance optimization",
  ],
  achievements: [
    "Built reusable UI kits for faster and more consistent page development.",
    "Worked on production ecommerce and service websites in a studio environment.",
    "Improved Lighthouse-oriented metrics through lazy loading, media optimization, SSR practices, and component-level performance work.",
  ],
  contacts: [
    { label: "Telegram", href: "https://t.me/ib1zza" },
    { label: "VK", href: "https://vk.com/ib1zza" },
    { label: "GitHub", href: "https://github.com/ib1zza" },
    { label: "Email", href: "mailto:dremast1337@gmail.com" },
  ],
  skills: [
    "JavaScript",
    "TypeScript",
    "React",
    "Next.js",
    "Redux Toolkit",
    "RTK Query",
    "Vue",
    "Nuxt",
    "Pinia",
    "SCSS",
    "CSS Modules",
    "Motion",
    "Storybook",
    "Jest",
    "Cypress",
    "Vite",
    "Webpack",
    "Firebase",
    "i18next",
    "Git",
  ],
  experience: [
    {
      id: "3d-outlet-work",
      company: "3D Outlet",
      period: "Mar 2026 - Present",
      role: "Lead Frontend developer",
      highlights: [
        "Lead frontend architecture and technical vision from project inception.",
        "Manage and mentor two frontend developers, delegating tasks and reviewing code.",
        "Collaborate closely with business stakeholders, product designer, QA, and backend lead.",
        "Ship checkout integrations, multi-market storefronts, and SSR/SSG caching performance.",
        "Adopt pragmatic AI-assisted workflows with risk management and strict code standards.",
        "Deliver Vue admin/CMS tools for warranties, sales analytics, and catalog management.",
      ],
    },
    {
      id: "grokhotov-studio",
      company: "GROKHOTOV STUDIO",
      period: "Sep 2025 - Mar 2026",
      role: "Nuxt developer",
      highlights: [
        "First on-site office experience, collaborating closely with designers and teammates.",
        "Developed Simplex from initial repository setup to production launch and support.",
        "Contributed to multiple studio client sites (Big Data House, Cosmostom, Dreamteam, IQ Care, Pavel Pola, VLCode).",
        "Built interactive Vue 3/Nuxt 4 components, Swiper animations, and optimized Lighthouse performance.",
      ],
    },
    {
      id: "apex-nova-tech",
      company: "ApexNovaTech",
      period: "Jan 2025 - Aug 2025",
      role: "React + TypeScript developer",
      highlights: [
        "First commercial experience, working remotely as a Junior Frontend Developer.",
        "Built UI layouts and frontend logic for a corporate website and a dating platform.",
        "Engaged in daily team collaboration, regular standups, and developer tooling workflows.",
        "Implemented interface animations and integrated REST APIs with backend teams.",
      ],
    },
  ] satisfies ExperienceItem[],
  education: [
    {
      id: "spbpu-ispo",
      title: "Information technologies and programming",
      place: "ISPO at SPbPU",
      period: "2021 - 2025",
      description: "Secondary vocational education.",
    },
    {
      id: "top-academy",
      title: "WEB project development and promotion",
      place: "Computer Academy TOP",
      period: "2022 - 2023",
      description:
        "Additional education focused on JavaScript, React, TypeScript, CSS, HTML, and web development.",
    },
  ] satisfies EducationItem[],
  projectSections: [
    {
      id: "featured",
      title: "Featured Projects",
      description: "Commercial and production-ready projects.",
      projectIds: ["3d-outlet", "portfolio-2025", "simplex", "silkworm"],
    },
    {
      id: "legacy",
      title: "Legacy Projects",
      description:
        "Older projects that show React, Firebase, testing, and architecture practice.",
      projectIds: ["realtime-chat", "kanban"],
    },
  ] satisfies ProjectSection[],
  projects: [
    {
      id: "portfolio-2025",
      title: "Macintosh Portfolio",
      year: "2025",
      status: "Personal production project",
      kind: "pet",
      availability: "public",
      featured: true,
      priority: 1,
      role: "Frontend developer",
      stack: [
        "React 19",
        "TypeScript",
        "Vite",
        "Zustand",
        "Motion",
        "React Three Fiber",
        "PWA",
        "Storybook",
        "Vitest",
        "Playwright",
      ],
      summary:
        "Interactive 1-bit Macintosh System 6/7 desktop that hosts this portfolio: Finder windows, built-in apps, deep links, easter eggs, and a PWA install.",
      responsibilities: [
        "Designed and implemented a windowed desktop shell with persisted layout.",
        "Built Finder-style apps: Icon Painter, Dither Studio, Terminal, Badge Generator, and Space Invaders.",
        "Integrated React Three Fiber model viewers and live dither pipelines.",
        "Added SPA deep-linking, static SEO metadata, and offline PWA caching.",
      ],
      features: [
        "Movable and resizable windows with classic open/close zoom.",
        "Pixel-art cursors, 1-bit UI kit, and menu bar.",
        "Hidden easter eggs with saved progress.",
        "Installable PWA with prerendered route metadata.",
      ],
      highlights: [
        "The site itself is the main case study for interaction, performance, and art direction.",
        "Combines a nostalgic OS metaphor with a modern React 19 and Vite stack.",
        "Includes tests, Storybook, and CI around the desktop shell.",
      ],
      macWebSnapshots: [
        { src: "/projects/macintosh-portfolio/fullsize-mac.webp" },
      ],
      images: [
        {
          src: "/projects/macintosh-portfolio/fullsize-mac.webp",
          alt: "Macintosh Portfolio desktop interface",
          caption: "Desktop interface",
        },
        {
          src: "/projects/macintosh-portfolio/fullsize-mac2.webp",
          alt: "Macintosh Portfolio windows and apps",
          caption: "System apps and windows",
        },
      ],
      model: {
        kind: "macintosh",
        label: "1-bit Macintosh computer model",
        src: "/models/low-poly_macintosh_plus.glb",
        scale: 1.15,
        position: [0, -0.28, 0],
        logo: {
          src: "/models/logo.glb",
          scale: 0.6,
          position: [0, 0.92, 0],
          rotationSpeed: 0.7,
        },
      },
      links: [
        { label: "Live", href: "https://ib1zza.me" },
        { label: "GitHub", href: "https://github.com/ib1zza/portfolio-2025" },
      ],
    },
    {
      id: "simplex",
      title: "Simplex Clinic",
      year: "2026",
      status: "Commercial production project",
      kind: "commercial",
      availability: "public",
      featured: true,
      priority: 2,
      client: "Simplex Clinic",
      agency: "GROKHOTOV STUDIO",
      period: "2025 - 2026",
      role: "Frontend developer",
      stack: [
        "Nuxt 4",
        "Vue 3",
        "TypeScript",
        "Pinia",
        "Sass",
        "Motion",
        "nuxt-swiper",
        "Maska",
      ],
      summary:
        "Production website for Simplex Clinic: full-lifecycle frontend development from initial repository creation to post-release maintenance on Nuxt 4 and Vue 3.",
      responsibilities: [
        "Participated from initial repository creation through production launch and ongoing support.",
        "Built and shipped inner pages: services, service slugs, doctors, portfolio cases, vacancies, documents, and contacts.",
        "Implemented interactive service symptom maps, FAQ blocks, and treatment-stage layouts wired to backend content.",
        "Worked on Swiper galleries (portfolio stories, tech slider, doctor showcases) including fade, autoplay, and category resets.",
        "Refactored shared image/video primitives (CommonImg, CommonVideo) and reused them across pages.",
        "Handled forms (job applications with captcha, tax/documents, payment/certificate flows) and input accessibility.",
        "Optimized first-page load, scroll pagination, and media handling after release.",
      ],
      features: [
        "Service catalog with slug pages, FAQ, and symptom maps.",
        "Doctor profiles with education files and showcases.",
        "Portfolio cases with sliders and category navigation.",
        "Vacancies and job application form.",
        "Responsive header, documents, and contacts pages.",
      ],
      highlights: [
        "Core project at GROKHOTOV STUDIO: full lifecycle from repo initialization to post-release support.",
        "Interactive symptom maps and portfolio sliders, not only static landing blocks.",
        "Shared media components and accessibility labels across main commercial pages.",
        "Load and scroll work on home, portfolio, and services after launch.",
      ],
      macWebSnapshots: [{ src: "/projects/simplex/simplex-fullsize.webp" }],
      images: [
        {
          src: "/projects/simplex/home.webp",
          alt: "Simplex Clinic home page",
          caption: "Home",
        },
        {
          src: "/projects/simplex/services.webp",
          alt: "Simplex Clinic services page",
          caption: "Services",
        },
        {
          src: "/projects/simplex/o-klinike.webp",
          alt: "Simplex Clinic about page",
          caption: "About",
        },
        {
          src: "/projects/simplex/stoma-tourism.webp",
          alt: "Simplex Clinic dental tourism page",
          caption: "Dental tourism",
        },
      ],
      caseStudy: {
        problem:
          "The clinic needed a full-featured modern website from scratch covering complex medical service catalogs, doctor profiles, interactive symptom maps, and patient acquisition flows.",
        solution:
          "I was involved from the repository's initial setup through production launch and maintenance, building core pages, interactive symptom maps, media-rich Swiper showcases, shared image/video components, and page-load optimizations.",
        result:
          "The live site covers services, doctors, portfolio, and hiring flows with reusable media blocks, interactive sections, and ongoing support.",
      },
      model: {
        kind: "tooth",
        label: "1-bit dental model",
        src: "/models/cartoon-teeth-set.glb",
        scale: 1.85,
        position: [0, -0.3, 0],
        rotation: [0, -Math.PI / 2, 0],
        logo: {
          src: "/models/simplex.glb",
          scale: 1.05,
          position: [0, 0.95, 0],
          rotationSpeed: 0.7,
        },
      },
      links: [{ label: "Live", href: "https://simplexclinic.ru/" }],
    },
    {
      id: "silkworm",
      title: "Silkworm",
      year: "2026",
      status: "Commercial production project",
      kind: "commercial",
      availability: "public",
      featured: true,
      priority: 3,
      client: "Silkworm",
      role: "Frontend developer",
      stack: ["Ecommerce", "Catalog", "Cart", "Responsive UI"],
      summary:
        "Clothing ecommerce website with catalog, gallery, cart, product pages, and delivery information.",
      responsibilities: [
        "Built responsive ecommerce pages and reusable product interface blocks.",
        "Worked on catalog, product, cart, payment, and delivery flows.",
        "Adapted the interface for mobile and desktop commerce scenarios.",
        "Maintained a restrained black-and-white visual system across pages.",
      ],
      features: [
        "Product catalog.",
        "Product pages.",
        "Cart flow.",
        "Delivery and payment pages.",
        "Gallery and brand content.",
      ],
      highlights: [
        "Public production website for a clothing brand.",
        "Minimal black-and-white visual system that fits the new 1-bit portfolio direction.",
        "Includes catalog, gallery, cart, offer, payment, and delivery pages.",
      ],
      caseStudy: {
        problem:
          "The project needed a public ecommerce experience with a clear product journey and a minimal visual direction.",
        solution:
          "I worked on responsive ecommerce UI, product-facing pages, cart-related interface pieces, and consistent visual presentation.",
        result:
          "The website presents the brand and product catalog through a production ecommerce flow.",
      },
      model: {
        kind: "shirt",
        label: "1-bit clothing model",
        src: "/models/t-shirt.glb",
        scale: 1.2,
        position: [-0.4, -0.4, 0],
        rotation: [0, Math.PI, 0],
        extras: [
          {
            src: "/models/cap.glb",
            scale: 0.65,
            position: [0.72, -0.42, 0],
          },
        ],
        logo: {
          src: "/models/silkworm.glb",
          scale: 0.75,
          position: [0, 0.8, 0],
          rotationSpeed: 0.65,
        },
      },
      macWebSnapshots: [{ src: "/projects/silkworm/fullsize.webp" }],
      images: [
        {
          src: "/projects/silkworm/catalog.webp",
          alt: "Silkworm catalog",
          caption: "Catalog",
        },
        {
          src: "/projects/silkworm/product-page.webp",
          alt: "Silkworm product page",
          caption: "Product",
        },
      ],
      links: [{ label: "Live", href: "https://xn--b1algdhloc.xn--p1ai/" }],
    },
    {
      id: "3d-outlet",
      title: "3D Outlet",
      year: "2026",
      status: "Current commercial project",
      kind: "current",
      availability: "public",
      featured: true,
      priority: 0,
      client: "3D Outlet",
      period: "Mar 2026 - Present",
      role: "Lead Frontend developer",
      stack: [
        "Nuxt 4",
        "Vue 3",
        "TypeScript",
        "Pinia",
        "Sass",
        "Motion",
        "Swiper",
        "VeeValidate",
        "VueUse",
        "Storybook",
      ],
      summary:
        "Production ecommerce for the region's leading 3D-printer and supplies retailer: high-load catalog, product bundles, cart, checkout, warranties, and multi-market storefront on Nuxt 4.",
      responsibilities: [
        "Lead frontend development from project inception, owning all client-side architecture and technical decisions.",
        "Manage and mentor two frontend developers, conducting code reviews and coordinating sprint task execution.",
        "Collaborate closely across teams with business stakeholders, product designer, QA, and backend engineers.",
        "Built catalog bundles, product-type filters, rich content on bundle pages, and price-filter / sort behavior.",
        "Implemented checkout delivery flows, including Ozon PVZ map/list, pickup quotes, and Yandex Split widgets.",
        "Worked on warranties (product-page flow, serial validation, gift filament with printers) and related cart edge cases.",
        "Integrated pragmatic AI-assisted development workflows while controlling risks through strict code review and validation.",
        "Tuned SSR/SSG caching headers, catalog SWR, and browser cache behavior for storefront routes.",
        "Shipped Vue admin/CMS tools: warranty lists, dashboard sales metrics/export, and adaptive product tables.",
      ],
      features: [
        "Catalog with filters, sorting, and product bundles.",
        "Cart and checkout with pickup points and installment widgets.",
        "Warranty and serial-number flows.",
        "Wholesale and legal-entity pages.",
        "RU / BY / KZ storefront variants.",
      ],
      highlights: [
        "Lead Frontend role on the region's top 3D printing ecommerce platform, involved from day one.",
        "Technical leadership over a 2-person frontend team, code reviews, and architectural roadmap.",
        "End-to-end delivery of complex commerce flows: bundles, multi-market PVZ checkout, warranties, and admin dashboard.",
        "Pragmatic adoption of AI developer tooling with strong risk mitigation and production code standards.",
        "SSR/SSG route caching and catalog performance work.",
      ],
      macWebSnapshots: [{ src: "/projects/3d-outlet/fullsize.webp" }],
      images: [
        {
          src: "/projects/3d-outlet/index.webp",
          alt: "3D Outlet home page",
          caption: "Home",
        },
        {
          src: "/projects/3d-outlet/catalog.webp",
          alt: "3D Outlet catalog",
          caption: "Catalog",
        },
        {
          src: "/projects/3d-outlet/product_page.webp",
          alt: "3D Outlet product page",
          caption: "Product",
        },
        {
          src: "/projects/3d-outlet/cart.webp",
          alt: "3D Outlet cart",
          caption: "Cart",
        },
        {
          src: "/projects/3d-outlet/account.webp",
          alt: "3D Outlet account page",
          caption: "Account",
        },
        {
          src: "/projects/3d-outlet/login.webp",
          alt: "3D Outlet login page",
          caption: "Login",
        },
      ],
      caseStudy: {
        problem:
          "The region's leading 3D printing retailer needed a scalable, high-performance ecommerce platform from the ground up — handling rich product catalogs, complex bundles, multi-market delivery flows, and internal management tools.",
        solution:
          "Leading the frontend team from inception, I architected the Nuxt 4 platform, established core coding standards, coordinated with business and backend teams, and guided two developers across key storefront and admin features.",
        result:
          "A high-performing, resilient storefront and back-office ecosystem powering live commerce, checkout integrations, warranty handling, and multi-market expansion.",
      },
      model: {
        kind: "printer",
        label: "1-bit printer model",
        src: "/models/printer-scanner.glb",
        scale: 2.2,
      },
      links: [{ label: "Live", href: "https://www.3d-outlet.ru/" }],
    },
    {
      id: "realtime-chat",
      title: "Realtime Chat App",
      year: "2024",
      status: "Legacy portfolio project",
      kind: "legacy",
      availability: "public",
      featured: false,
      priority: 4,
      role: "Frontend developer",
      stack: [
        "React",
        "TypeScript",
        "SCSS",
        "Firebase",
        "Redux Toolkit",
        "Motion",
        "Vite",
        "i18next",
        "date-fns",
      ],
      summary:
        "Realtime messaging app with auth, user search, messages, files, profile editing, themes, and localization.",
      responsibilities: [
        "Implemented realtime chat UI and Firebase data flow.",
        "Built authentication, profile editing, user search, themes, and localization.",
        "Added file sending and responsive layouts for mobile and desktop.",
      ],
      features: [
        "Email and Google authentication.",
        "Realtime messages.",
        "File sending.",
        "Profile editing.",
        "Themes and localization.",
      ],
      highlights: [
        "Email and Google account authentication.",
        "Realtime message delivery through Firebase.",
        "File sending, chat deletion, profile editing, and app themes.",
        "Responsive layout for mobile and desktop screens.",
      ],
      model: { kind: "chat-bubble", label: "1-bit chat model" },
      links: [
        { label: "Live", href: "https://react-chat-dusky.vercel.app" },
        { label: "GitHub", href: "https://github.com/ib1zza/react-chat" },
      ],
      images: [
        {
          src: "/projects/realtime-chat/preview.webp",
          alt: "Realtime chat interface",
          caption: "Chat screen preview",
        },
      ],
    },
    {
      id: "kanban",
      title: "Kanban",
      year: "2024",
      status: "Legacy portfolio project",
      kind: "legacy",
      availability: "public",
      featured: false,
      priority: 5,
      role: "Frontend developer",
      stack: [
        "React",
        "TypeScript",
        "SCSS",
        "Redux Toolkit",
        "Firebase",
        "i18next",
        "Jest",
        "Storybook",
      ],
      summary:
        "Collaborative Kanban board app with realtime board data powered by Firebase Realtime Database.",
      responsibilities: [
        "Built a collaborative board UI with reusable React components.",
        "Structured the project using Feature-Sliced Design.",
        "Added Storybook stories and Jest coverage for core UI pieces.",
      ],
      features: [
        "Shared Kanban boards.",
        "Realtime Firebase data.",
        "Redux Toolkit state management.",
        "Storybook component documentation.",
      ],
      highlights: [
        "Supports shared Kanban boards for multiple users.",
        "Uses Redux Toolkit for client state.",
        "Built with Feature-Sliced Design structure.",
        "Includes Storybook and Jest coverage.",
      ],
      model: { kind: "kanban-board", label: "1-bit Kanban model" },
      links: [
        { label: "Live", href: "https://react-kanban-delta.vercel.app/" },
        { label: "GitHub", href: "https://github.com/ib1zza/react-kanban" },
      ],
      images: [
        {
          src: "/projects/kanban/preview.webp",
          alt: "Kanban application interface",
          caption: "Board interface preview",
        },
      ],
    },
  ] satisfies PortfolioProject[],
};
