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
  kind: "tooth" | "shirt" | "printer" | "chat-bubble" | "kanban-board";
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
        "Lead frontend development of the Nuxt 4 ecommerce storefront.",
        "Own catalog, product, cart, checkout, warranty, and wholesale UI.",
        "Ship checkout integrations, multi-market storefronts, and SSR/SSG cache work.",
        "Guide Vue admin/CMS pieces for warranties, sales metrics, and product tables.",
      ],
    },
    {
      id: "grokhotov-studio",
      company: "GROKHOTOV STUDIO",
      period: "Sep 2025 - Mar 2026",
      role: "Nuxt developer",
      highlights: [
        "Build interactive interfaces with Vue 3, Composition API, and Nuxt 4.",
        "Implement complex UI components, Swiper interactions, custom transitions, and scroll animations.",
        "Improve Lighthouse metrics through SSR, lazy loading, dynamic imports, and asset optimization.",
        "Work on reusable UI kits, commercial pages, code review, and production delivery.",
      ],
    },
    {
      id: "apex-nova-tech",
      company: "ApexNovaTech",
      period: "Jan 2025 - Aug 2025",
      role: "React + TypeScript developer",
      highlights: [
        "Implemented profile and recommendations UI.",
        "Built interface animations with Motion.",
        "Worked closely with UX/UI designers and backend developers on API integration.",
        "Refactored legacy code and participated in code review.",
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
      links: [
        { label: "Live", href: "https://ib1zza.com" },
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
        "Production website for Simplex Clinic: services, doctors, case portfolio, vacancies, and appointment-oriented flows on Nuxt 4 and Vue 3.",
      responsibilities: [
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
        "Large share of post-release UI, slider, and page work on an existing Nuxt clinic site.",
        "Interactive symptom maps and portfolio sliders, not only static landing blocks.",
        "Shared media components and accessibility labels across main commercial pages.",
        "Load and scroll work on home, portfolio, and services after launch.",
      ],
      macWebSnapshots: [{ src: "/projects/simplex/macweb-home.png" }],
      images: [
        {
          src: "/projects/simplex/home.png",
          alt: "Simplex Clinic home page",
          caption: "Home",
        },
        {
          src: "/projects/simplex/services.png",
          alt: "Simplex Clinic services page",
          caption: "Services",
        },
        {
          src: "/projects/simplex/portfolio.png",
          alt: "Simplex Clinic portfolio page",
          caption: "Portfolio",
        },
        {
          src: "/projects/simplex/doctors.png",
          alt: "Simplex Clinic doctors page",
          caption: "Doctors",
        },
      ],
      caseStudy: {
        problem:
          "The clinic already had a Nuxt site that needed production pages, interactive service tools, and media-heavy portfolio/doctor flows — not a greenfield rewrite.",
        solution:
          "I owned a large part of the frontend after launch: service and doctor pages, Swiper cases, symptom maps, shared image/video components, forms, and page-load work.",
        result:
          "The live site covers services, doctors, portfolio, and hiring flows with reusable media blocks and interactive sections.",
      },
      model: {
        kind: "tooth",
        label: "Interactive 1-bit dental model",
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
        label: "Interactive 1-bit clothing model",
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
      links: [{ label: "Live", href: "https://xn--b1algdhloc.xn--p1ai/" }],
      images: [
        {
          src: "/projects/silkworm/preview.webp",
          alt: "Silkworm website home screen",
          caption: "Production website reference",
        },
      ],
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
        "Production ecommerce for a 3D-printer store: catalog, product bundles, cart, checkout, warranties, and multi-market storefront on Nuxt 4.",
      responsibilities: [
        "Owned a large share of the Nuxt storefront: catalog, product pages, cart, checkout, wholesale, and account-adjacent UI.",
        "Built catalog bundles, product-type filters, rich content on bundle pages, and price-filter / sort behavior.",
        "Implemented checkout delivery flows, including Ozon PVZ map/list, pickup quotes, and Yandex Split widgets.",
        "Worked on warranties (product-page flow, serial validation, gift filament with printers) and related cart edge cases.",
        "Tuned SSR/SSG caching headers, catalog SWR, and browser cache behavior for storefront routes.",
        "Also shipped Vue admin/CMS pieces: warranty lists, dashboard sales metrics/export, and adaptive product tables.",
      ],
      features: [
        "Catalog with filters, sorting, and product bundles.",
        "Cart and checkout with pickup points and installment widgets.",
        "Warranty and serial-number flows.",
        "Wholesale and legal-entity pages.",
        "RU / BY / KZ storefront variants.",
      ],
      highlights: [
        "Majority of recent storefront commits: catalog, cart, checkout, and warranties.",
        "Checkout integrations (Ozon PVZ, Yandex Split) and multi-market setup.",
        "SSR/SSG route caching and catalog performance work.",
        "Matching admin work for warranties and sales reports.",
      ],
      macWebSnapshots: [{ src: "/projects/3d-outlet/macweb-home.png" }],
      images: [
        {
          src: "/projects/3d-outlet/home.png",
          alt: "3D Outlet home page",
          caption: "Home",
        },
        {
          src: "/projects/3d-outlet/catalog.png",
          alt: "3D Outlet catalog",
          caption: "Catalog",
        },
        {
          src: "/projects/3d-outlet/product.png",
          alt: "3D Outlet printers catalog",
          caption: "Printers",
        },
        {
          src: "/projects/3d-outlet/wholesale.png",
          alt: "3D Outlet wholesale page",
          caption: "Wholesale",
        },
      ],
      caseStudy: {
        problem:
          "The store needed a production Nuxt shop for printers, filament, and accessories — catalog complexity, delivery options, and warranty flows on top of an existing codebase.",
        solution:
          "I worked across catalog, bundles, cart, checkout (pickup maps, Split), warranties, wholesale, and caching, plus related Vue admin screens.",
        result:
          "The public storefront and admin cover the live commerce journey from catalog to pickup checkout, with multi-market routes.",
      },
      model: {
        kind: "printer",
        label: "Interactive 1-bit printer model",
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
      kind: "pet",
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
      model: { kind: "chat-bubble", label: "Interactive 1-bit chat model" },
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
      model: { kind: "kanban-board", label: "Interactive 1-bit Kanban model" },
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
