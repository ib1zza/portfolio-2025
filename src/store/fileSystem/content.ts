import {
  portfolio,
  type PortfolioProject,
} from "../../data/portfolio";
import type { DocumentBlock } from "./types";
import { projectsUsingSkill } from "./skills";

export const formatProject = (project: PortfolioProject) =>
  [
    { type: "title", text: project.title },
    { type: "meta", label: "Year", value: project.year },
    { type: "meta", label: "Status", value: project.status },
    { type: "meta", label: "Role", value: project.role },
    ...(project.client
      ? [{ type: "meta" as const, label: "Client", value: project.client }]
      : []),
    ...(project.agency
      ? [{ type: "meta" as const, label: "Agency", value: project.agency }]
      : []),
    ...(project.period
      ? [{ type: "meta" as const, label: "Period", value: project.period }]
      : []),
    ...(project.availability
      ? [
          {
            type: "meta" as const,
            label: "Availability",
            value: project.availability,
          },
        ]
      : []),
    { type: "meta", label: "Stack", value: project.stack.join(", ") },
    { type: "paragraph", text: project.summary },
    ...(project.caseStudy
      ? [
          { type: "heading" as const, text: "Problem" },
          { type: "paragraph" as const, text: project.caseStudy.problem },
          { type: "heading" as const, text: "Solution" },
          { type: "paragraph" as const, text: project.caseStudy.solution },
          ...(project.caseStudy.result
            ? [
                { type: "heading" as const, text: "Result" },
                { type: "paragraph" as const, text: project.caseStudy.result },
              ]
            : []),
        ]
      : []),
    ...(project.responsibilities?.length
      ? [
          { type: "heading" as const, text: "Responsibilities" },
          { type: "list" as const, items: project.responsibilities },
        ]
      : []),
    ...(project.features?.length
      ? [
          { type: "heading" as const, text: "Features" },
          { type: "list" as const, items: project.features },
        ]
      : []),
    { type: "heading", text: "Highlights" },
    { type: "list", items: project.highlights },
    ...(project.metrics?.length
      ? [
          { type: "heading" as const, text: "Metrics" },
          {
            type: "list" as const,
            items: project.metrics.map((metric) =>
              [metric.label, metric.value, metric.note]
                .filter(Boolean)
                .join(" - "),
            ),
          },
        ]
      : []),
    ...(project.model
      ? [
          {
            type: "projectModel" as const,
            model: project.model,
          },
        ]
      : []),
    ...(project.accessNote
      ? [{ type: "paragraph" as const, text: project.accessNote }]
      : []),
    ...(project.images?.length
      ? [
          { type: "heading" as const, text: "Screens" },
          ...project.images.map((image) => ({
            type: "image" as const,
            ...image,
          })),
        ]
      : []),
    ...(project.links.length
      ? [
          { type: "heading" as const, text: "Links" },
          { type: "links" as const, items: project.links },
        ]
      : []),
  ] satisfies DocumentBlock[];

export const aboutContent = [
  { type: "title", text: "About Me" },
  { type: "meta", label: "Name", value: portfolio.profile.name },
  { type: "meta", label: "Role", value: portfolio.profile.role },
  { type: "meta", label: "Location", value: portfolio.profile.location },
  {
    type: "paragraph",
    text: "I build interfaces with Vue, Nuxt, React and TypeScript. Here I wanted to see how much of a computer I could fit into a browser.",
  },
  { type: "heading", text: "Why a Macintosh?" },
  {
    type: "paragraph",
    text: "With only black and white pixels, how do you show a shadow, a face or a moving image? I built Dither Studio to try different answers. Open the same photo there and switch between Bayer and Floyd–Steinberg. Watch what happens to the shadows.",
  },
  { type: "heading", text: "On my desk" },
  {
    type: "paragraph",
    text: "I'm learning TouchDesigner. My current experiment, LUMEN, puts video inside letters and moves the camera with the bass. Try watching the letterforms first, then the movement behind them.",
  },
  { type: "heading", text: "Before you leave" },
  {
    type: "paragraph",
    text: "On a desktop, open Terminal and type exit. You can step back from the screen and see where this Macintosh lives.",
  },
  { type: "heading", text: "Focus" },
  { type: "list", items: portfolio.profile.focus },
  { type: "heading", text: "Achievements" },
  { type: "list", items: portfolio.achievements },
  { type: "heading", text: "Skills" },
  {
    type: "paragraph",
    text: "Installed in System Folder -> Extensions.",
  },
  { type: "heading", text: "Experience" },
  ...portfolio.experience.flatMap<DocumentBlock>((item) => [
    {
      type: "meta",
      label: item.company,
      value: `${item.role}, ${item.period}`,
    },
    { type: "list", items: item.highlights },
  ]),
] satisfies DocumentBlock[];

export const formatExtension = (skill: string): DocumentBlock[] => {
  const projects = projectsUsingSkill(skill);

  return [
    { type: "title", text: `${skill}.ext` },
    { type: "meta", label: "Kind", value: "INIT / Extension" },
    {
      type: "meta",
      label: "Status",
      value: projects.length > 0 ? "Installed" : "Installed — unused in cases",
    },
    { type: "paragraph", text: `${skill} is installed on this Macintosh.` },
    ...(projects.length > 0
      ? [
          { type: "heading" as const, text: "Used in" },
          {
            type: "list" as const,
            items: projects.map(
              (project) => `${project.title} (${project.year}) — ${project.role}`,
            ),
          },
        ]
      : [
          {
            type: "paragraph" as const,
            text: "No case study on this disk lists this extension in its stack yet.",
          },
        ]),
  ];
};

export const formatWorkDiskReadme = (
  diskName: string,
  period: string,
  role: string,
  diskId?: string,
): DocumentBlock[] => {
  if (diskId === "grokhotovHd" || diskName === "GROKHOTOV") {
    return [
      { type: "title", text: diskName },
      { type: "meta", label: "Period", value: period },
      { type: "meta", label: "Role", value: role },
      {
        type: "paragraph",
        text: "This was my first on-site office experience, working with a fantastic team that was always a pleasure to collaborate with.",
      },
      {
        type: "paragraph",
        text: "During my time at the office, I grew substantially both in technical expertise and soft skills. We teamed up closely with designers to brainstorm and deliver the best visual and interaction solutions for our projects.",
      },
      {
        type: "paragraph",
        text: "My primary project was Simplex, which I worked on from the repository's initial setup all the way through release and ongoing support. In addition, I contributed to several other studio projects and websites:",
      },
      {
        type: "list",
        items: [
          "Simplex (primary project, from initial setup to support)",
          "Big Data House",
          "Cosmostom",
          "Dreamteam & Dreamteam WebApp",
          "Grokhotov.ru",
          "IQ Care",
          "Pavel Pola",
          "VLCode (vlcode.ru)",
        ],
      },
      {
        type: "paragraph",
        text: "Working with vintage design and archives taught me that looking at empty canvases with an alternate perspective often reveals hidden layers of history.",
      },
    ];
  }

  if (diskId === "apexHd" || diskName === "ApexNovaTech") {
    return [
      { type: "title", text: diskName },
      { type: "meta", label: "Period", value: period },
      { type: "meta", label: "Role", value: role },
      {
        type: "paragraph",
        text: "This was my first commercial experience in web development, working remotely as a Junior Frontend Developer.",
      },
      {
        type: "paragraph",
        text: "During my time with the team, we built two main projects: a corporate company website and a dating platform.",
      },
      {
        type: "paragraph",
        text: "My responsibilities were typical for an early-career engineer: getting comfortable with team workflows and collaboration tools, implementing UI layouts, developing frontend logic, and coordinating with teammates during regular team syncs and standups.",
      },
      {
        type: "paragraph",
        text: "Built on foundational web tech, a love for classic arcade games, and an enduring fascination with command-line aesthetics — where typing the secret name of the simulated matrix into the terminal peels back reality.",
      },
    ];
  }

  if (diskId === "outletHd" || diskName === "3D Outlet") {
    return [
      { type: "title", text: diskName },
      { type: "meta", label: "Period", value: period },
      { type: "meta", label: "Role", value: role },
      {
        type: "paragraph",
        text: "Working remotely as the Lead Frontend Developer, I own the client-side architecture and technical vision for the region's leading ecommerce storefront specializing in 3D printers, scanners, and additive manufacturing supplies. Having joined at the project's inception, I helped shape its technical foundation from day one.",
      },
      {
        type: "paragraph",
        text: "I lead a team of two frontend engineers, orchestrating architectural choices, sprint task delegation, code reviews, and release readiness. I work closely in cross-functional syncs with product stakeholders, design, QA, and the backend lead to ensure seamless API integrations and reliable checkout flows.",
      },
      {
        type: "paragraph",
        text: "I also champion the pragmatic adoption of modern AI-assisted workflows across our frontend development to accelerate productivity, coupled with strict code review practices and proactive risk management to preserve architectural integrity and production stability.",
      },
    ];
  }

  return [
    { type: "title", text: diskName },
    { type: "meta", label: "Period", value: period },
    { type: "meta", label: "Role", value: role },
  ];
};

export const formatWorkDiskRole = (
  company: string,
  role: string,
  period: string,
  highlights: string[],
): DocumentBlock[] => [
  { type: "title", text: "Role.txt" },
  { type: "meta", label: "Company", value: company },
  { type: "meta", label: "Role", value: role },
  { type: "meta", label: "Period", value: period },
  { type: "heading", text: "Highlights" },
  { type: "list", items: highlights },
];

export const educationContent = [
  { type: "title", text: "Education" },
  ...portfolio.education.flatMap<DocumentBlock>((item) => [
    { type: "heading", text: item.place },
    { type: "meta", label: "Program", value: item.title },
    { type: "meta", label: "Period", value: item.period },
    { type: "paragraph", text: item.description },
  ]),
] satisfies DocumentBlock[];

export const contactsContent = [
  { type: "title", text: "Contact" },
  { type: "links", items: portfolio.contacts },
] satisfies DocumentBlock[];

export const timeMachineScreenshotContent = [
  {
    type: "image",
    src: "easter-eggs/screenshot_1988.png",
    alt: "A monochrome Macintosh desktop screenshot from 1988",
    caption: "Screenshot_1988.png",
  },
] satisfies DocumentBlock[];

export const futureProjectsContent = `Future Project Ideas

* Build software that feels physical
* Explore procedural art
* Make smaller things with more care
* Discover what remains hidden in the archive disks`;

export const readmeFrom2035Content = `React 37 is finally stable.

CSS now has only 14 ways to center a div.

Most AI assistants spend their time helping people rename variables.

Somehow floppy disks are cool again.

Looking at familiar menus from a shifted perspective still holds surprises.`;

export const lastDiskContent = `Every computer becomes a museum piece eventually.

Some are remembered because of their hardware.

Some because of their software.

The lucky ones are remembered because somebody loved them.

Thanks for visiting.`;

export const creditsContent = [
  { type: "title", text: "Credits & Licenses" },
  {
    type: "paragraph",
    text: "This portfolio is a personal, non-affiliated homage to early Macintosh interface culture. It combines original implementation work with credited references, fonts, icons, 3D assets, screenshots, and brand marks used to describe real projects.",
  },
  { type: "heading", text: "Apple Inspiration" },
  {
    type: "paragraph",
    text: "Special thanks to Apple and the designers of the original Macintosh, Finder, MacPaint, and System 6/System 7 interface language. The monochrome windows, menu bar, title stripes, pixel cursors, scrollbars, document metaphors, and interaction patterns in this site are built as a modern web tribute to that design era.",
  },
  {
    type: "paragraph",
    text: "In 1983, Susan Kare crafted the iconic pirate flag for the Macintosh team under Steve Jobs' motto: 'Why join the navy if you can be a pirate?'. We carry that rebel spirit right beneath the smile of our Happy Mac: holding an alternate (Option) view reveals the pirate within.",
  },
  {
    type: "paragraph",
    text: "In 1986, Kazuhisa Hashimoto created the legendary Konami code — a secret sequence that became a permanent part of gaming folklore. Classic arcade players might find that this desktop's keyboard still honors it.",
  },
  {
    type: "paragraph",
    text: "In 1987, Bill Atkinson introduced HyperCard — a breakthrough hypermedia environment that empowered anyone to link ideas, sound, and graphics into stacks of interactive cards. That classic stack still slumbers in this system's memory: typing its name across the desktop awakens it.",
  },
  {
    type: "paragraph",
    text: "This project is not affiliated with, endorsed by, or sponsored by Apple Inc. Apple, Macintosh, Finder, MacPaint, and related product names are trademarks of their respective owners.",
  },
  { type: "heading", text: "Design References" },
  {
    type: "list",
    items: [
      "Classic Macintosh UI Kit by Iftach: used as the primary visual reference for buttons, pop-up menus, window chrome, cursors, and classic Macintosh component proportions.",
      "Charlie Dean portfolio: credited as a contemporary portfolio reference and inspiration source.",
      "Gleb Solutions: credited as a contemporary web/portfolio reference and inspiration source.",
    ],
  },
  { type: "heading", text: "3D Models" },
  {
    type: "list",
    items: [
      "cartoon-teeth-set.glb: Cartoon Teeth Set from Get3DModels. Source lists author as poly by google and license as CC Attribution.",
      "open-wardrobe-closet.glb: Open Wardrobe Closet from Get3DModels. Source lists author as poly by google and license as CC Attribution.",
      "cap.glb: Low Poly Cap from Get3DModels. Source lists author as poly by google and license as CC Attribution.",
      "printer-scanner.glb: Office Printer from Get3DModels. Source lists author as Chenchanchong and license as CC Attribution.",
      "t-shirt.glb: local GLB contains mesh names based on Shirt_adid, but no reliable source/license metadata was found in the asset or public search results. Treat as source-to-verify before final production attribution, or replace with a model that has explicit license data.",
      "simplex.glb: Simplex project logo converted to GLB for case-study presentation. Treated as client/brand material used only to identify the commercial project.",
      "silkworm.glb: Silkworm project logo converted to GLB for case-study presentation. Treated as client/brand material used only to identify the commercial project.",
      "logo.glb: personal brand logo model converted to GLB for Macintosh portfolio presentation.",
      'low-poly_macintosh_plus.glb: "Macintosh 128K Computer (1984)" (https://skfb.ly/6SLnE) by Daz is licensed under Creative Commons Attribution-NonCommercial (http://creativecommons.org/licenses/by-nc/4.0/).',
      "desk-lamp.glb: Desk Lamp by involuntary tsetse [CC-BY] via Poly Pizza.",
    ],
  },
  { type: "heading", text: "Fonts" },
  {
    type: "list",
    items: [
      "ChiKareGo2.ttf: pixel font by Giles Booth, based on the classic Macintosh Chicago direction by Susan Kare.",
      "FindersKeepers.ttf: font by Giles Booth, based on the 9pt Geneva/Finder label look documented by the author.",
      "Both fonts are used for the retro interface typography in this portfolio.",
    ],
  },
  { type: "heading", text: "Icons, Cursors, UI Assets" },
  {
    type: "list",
    items: [
      "Finder-style folder, file, app, contact, trash, and tool icons are custom SVG/pixel drawings created for this project or adapted from user-provided SVGs.",
      "VK, Telegram, Email, GitHub, trash, and Icon Painter icons were created/provided during the project and converted into the local 1-bit icon style.",
      "Cursor SVGs are local 1-bit recreations for arrow, hand, beam, grab, resize, pencil, precision, busy, and watch states.",
      "Happy Mac and Sad Mac style icons are used as nostalgic references to classic Macintosh system imagery, not as official Apple assets.",
    ],
  },
  { type: "heading", text: "Project Screenshots & Logos" },
  {
    type: "list",
    items: [
      "Project preview screenshots under /projects are used as portfolio case-study material for the author's own work.",
      "Simplex and Silkworm marks are used only as project identifiers inside their case studies.",
      "Generated Icon Painter, Dither Studio, and Badge Generator outputs are user-created assets stored locally in the browser.",
    ],
  },
  { type: "heading", text: "Open Source Runtime" },
  {
    type: "paragraph",
    text: "The site is built with React, TypeScript, Vite, Zustand, Three.js, React Three Fiber, Motion, QRCode, and related frontend tooling. Dependency licenses should be reviewed from package metadata before redistribution.",
  },
  { type: "heading", text: "Source Links" },
  {
    type: "links",
    items: [
      {
        label: "Classic Macintosh UI Kit by Iftach",
        href: "https://dribbble.com/shots/6102247-Classic-Macintosh-UI-Kit",
      },
      {
        label: "Classic Macintosh UI Kit product page",
        href: "https://gum.co/ClassicMacintoshUIKit",
      },
      {
        label: "Charlie Dean",
        href: "https://charliedean.com/portfolio",
      },
      {
        label: "Gleb Solutions",
        href: "https://gleb.solutions/",
      },
      {
        label: "Cartoon Teeth Set",
        href: "https://www.get3dmodels.com/anatomy/cartoon-teeth-set/",
      },
      {
        label: "Open Wardrobe Closet",
        href: "https://www.get3dmodels.com/fashion/open-wardrobe-closet/",
      },
      {
        label: "Low Poly Cap",
        href: "https://www.get3dmodels.com/fashion/low-poly-cap/",
      },
      {
        label: "Office Printer",
        href: "https://www.get3dmodels.com/architecture/office-printer/",
      },
      {
        label: "Macintosh 128K Computer (1984) by Daz (Sketchfab)",
        href: "https://skfb.ly/6SLnE",
      },
      {
        label: "Creative Commons Attribution-NonCommercial 4.0 International",
        href: "http://creativecommons.org/licenses/by-nc/4.0/",
      },
      {
        label: "Desk Lamp by involuntary tsetse (Poly Pizza)",
        href: "https://poly.pizza",
      },
      {
        label: "Creative Commons Attribution 4.0 International",
        href: "http://creativecommons.org/licenses/by/4.0/",
      },
      {
        label: "FindersKeepers by Giles Booth",
        href: "https://www.suppertime.co.uk/blogmywiki/2017/04/finderskeepers/",
      },
      {
        label: "ChiKareGo2 / FindersKeepers font mirror",
        href: "https://tilde.club/~georgemoody/fonts/",
      },
    ],
  },
] satisfies DocumentBlock[];
