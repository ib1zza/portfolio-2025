import {
  portfolio,
  type PortfolioLink,
  type PortfolioProject,
} from "../../data/portfolio";
import { EASTER_EGG_DEFINITIONS } from "../../features/easter-eggs/easterEggDefinitions";

export type AssistantLanguage = "en";

export interface PortfolioSearchHit {
  kind: "profile" | "experience" | "project" | "skills" | "app" | "secret";
  id: string;
  title: string;
  score: number;
  matchedFields: string[];
  summary: string;
  links: PortfolioLink[];
  details: string[];
}

export interface AssistantAnswer {
  language: AssistantLanguage;
  text: string;
  hits: PortfolioSearchHit[];
  suggestedQuestions: string[];
}

interface AssistantProviderInput {
  question: string;
  language: AssistantLanguage;
  hits: PortfolioSearchHit[];
  portfolioContext: typeof portfolio;
}

export interface AssistantProvider {
  generateAnswer: (input: AssistantProviderInput) => Promise<AssistantAnswer>;
}

interface SearchField {
  name: string;
  text: string;
  weight: number;
}

interface SearchDocument {
  kind: PortfolioSearchHit["kind"];
  id: string;
  title: string;
  summary: string;
  fields: SearchField[];
  links: PortfolioLink[];
  details: string[];
}

const SUGGESTIONS = [
  "Commercial Vue experience",
  "Projects with Firebase",
  "What did you do in Simplex",
  "What's on this desktop?",
];

const DESKTOP_APPS = [
  {
    id: "iconPainter",
    title: "Icon Painter",
    summary: "Pixel icon editor on the desktop.",
    details: ["Draw, invert, save, and export 1-bit desktop icons."],
    text: "icon painter pixel editor desktop app",
  },
  {
    id: "ditherStudio",
    title: "Dither Studio",
    summary: "1-bit image dithering studio.",
    details: ["Upload an image and apply Bayer, Floyd, dots, or ASCII dither."],
    text: "dither studio image filter desktop app",
  },
  {
    id: "ditherCamera",
    title: "Dither Camera",
    summary: "Live webcam dither camera.",
    details: ["Capture a 1-bit snapshot from the webcam."],
    text: "dither camera webcam snapshot desktop app",
  },
  {
    id: "modelViewer",
    title: "Model Viewer",
    summary: "3D model viewer with 1-bit rendering.",
    details: ["Inspect GLB models in a flat wireframe-style viewer."],
    text: "model viewer 3d glb desktop app",
  },
  {
    id: "badgeGenerator",
    title: "Badge Generator",
    summary: "Shareable developer badge card.",
    details: ["Export a PNG badge or copy a shareable link."],
    text: "badge generator share export desktop app",
  },
  {
    id: "audioPlayer",
    title: "Audio Player",
    summary: "Classic audio player with a visualizer.",
    details: ["Play local audio files with loop and volume controls."],
    text: "audio player music visualizer desktop app",
  },
  {
    id: "videoPlayer",
    title: "Video Player",
    summary: "Dithered video player.",
    details: ["Play video through a live 1-bit dither pipeline."],
    text: "video player dither movie desktop app",
  },
  {
    id: "spaceInvaders",
    title: "Space Invaders",
    summary: "Arcade Space Invaders clone.",
    details: ["Play a 1-bit Space Invaders game on the desktop."],
    text: "space invaders game arcade desktop app",
  },
  {
    id: "portfolioAssistant",
    title: "Assistant",
    summary: "Local keyword search over this portfolio.",
    details: ["Ask about projects, stack, desktop apps, and hidden secrets."],
    text: "assistant search ai finder desktop app",
  },
  {
    id: "terminal",
    title: "Terminal",
    summary: "Classic Macintosh command line.",
    details: ["Browse files, open apps, and run the matrix easter egg."],
    text: "terminal cli shell matrix desktop app",
  },
  {
    id: "macWeb",
    title: "MacWeb",
    summary: "1-bit Mosaic snapshots of live project sites.",
    details: ["Open a bookmark for a dithered local preview, or Open Live."],
    text: "macweb mosaic browser dither snapshot bookmarks desktop app",
  },
  {
    id: "puzzle",
    title: "Puzzle",
    summary: "Classic Macintosh 15-puzzle with a Happy Mac picture.",
    details: ["Shuffle the tiles, show numbers, or Autosolve one move at a time."],
    text: "puzzle sliding fifteen happy mac desktop app autosolve",
  },
  {
    id: "resEdit",
    title: "ResEdit",
    summary: "Read-only resource fork of this Macintosh.",
    details: [
      "Get Info on CURS, FONT, DITL, CODE, and ICN#.",
      "Try live dialogs or jump to MacWeb, Dither Studio, and Icon Painter.",
    ],
    text: "resedit resources cursor font dialog shader icon get info desktop app",
  },
];

const TOKEN_ALIASES: Record<string, string[]> = {
  "3d": ["3d-outlet", "printer", "ecommerce"],
  ai: ["assistant", "search", "finder"],
  api: ["integration", "frontend", "backend"],
  chat: ["realtime-chat", "messages", "firebase"],
  commercial: ["production", "client", "agency", "ecommerce", "nuxt", "vue"],
  ecommerce: ["store", "catalog", "cart", "payment", "delivery"],
  firebase: ["realtime", "auth", "database", "chat", "kanban"],
  grokhotov: ["agency", "commercial", "nuxt", "vue"],
  nuxt: ["vue", "commercial", "ssr"],
  react: ["typescript", "redux", "vite"],
  simplex: ["clinic", "dental", "nuxt", "vue", "commercial"],
  vue: ["nuxt", "commercial", "composition"],
  vue3: ["vue", "nuxt"],
  desktop: ["finder", "apps", "terminal", "icon", "dither"],
  finder: ["desktop", "apps", "folders"],
  terminal: ["cli", "matrix", "shell"],
  easter: ["egg", "hidden", "secret", "hypercard", "matrix"],
  egg: ["easter", "hidden", "secret"],
  hypercard: ["easter", "stack", "secret"],
  matrix: ["terminal", "easter", "secret"],
};

export const sanitizeAssistantQuestion = (value: string) =>
  value.replace(/[^a-zA-Z0-9 ]/g, "").replace(/\s+/g, " ");

const normalize = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9+#.\-\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const tokenize = (value: string) =>
  normalize(value)
    .split(" ")
    .map((token) => token.trim())
    .filter((token) => token.length > 1);

const unique = <T,>(items: T[]) => Array.from(new Set(items));

const expandTokens = (tokens: string[]) =>
  unique(tokens.flatMap((token) => [token, ...(TOKEN_ALIASES[token] ?? [])]));

const joinText = (items: Array<string | undefined>) =>
  items.filter(Boolean).join(" ");

const searchDocuments: SearchDocument[] = [
  {
    kind: "profile",
    id: "profile",
    title: portfolio.profile.name,
    summary: portfolio.profile.summary,
    links: portfolio.contacts,
    details: [...portfolio.profile.focus, ...portfolio.achievements],
    fields: [
      {
        name: "profile",
        text: joinText([
          portfolio.profile.name,
          portfolio.profile.role,
          portfolio.profile.location,
          portfolio.profile.summary,
        ]),
        weight: 4,
      },
      {
        name: "focus",
        text: portfolio.profile.focus.join(" "),
        weight: 3,
      },
      {
        name: "achievements",
        text: portfolio.achievements.join(" "),
        weight: 2,
      },
    ],
  },
  {
    kind: "skills",
    id: "skills",
    title: "Skills",
    summary:
      "Installed in System Folder -> Extensions. Open a .ext file to see which projects use that skill.",
    links: portfolio.contacts,
    details: portfolio.focusAreas,
    fields: [
      {
        name: "skills",
        text: portfolio.skills.join(" "),
        weight: 5,
      },
      {
        name: "focus",
        text: portfolio.focusAreas.join(" "),
        weight: 3,
      },
    ],
  },
  ...portfolio.experience.map<SearchDocument>((item) => ({
    kind: "experience",
    id: item.id,
    title: item.company,
    summary: `${item.role}, ${item.period}`,
    links: portfolio.contacts,
    details: item.highlights,
    fields: [
      {
        name: "company",
        text: item.company,
        weight: 7,
      },
      {
        name: "role",
        text: item.role,
        weight: 5,
      },
      {
        name: "period",
        text: item.period,
        weight: 2,
      },
      {
        name: "highlights",
        text: item.highlights.join(" "),
        weight: 3,
      },
    ],
  })),
  ...portfolio.projects.map<SearchDocument>((project: PortfolioProject) => ({
    kind: "project",
    id: project.id,
    title: project.title,
    summary: project.summary,
    links: project.links,
    details: [
      ...(project.responsibilities ?? []),
      ...(project.features ?? []),
      ...project.highlights,
      project.caseStudy?.problem,
      project.caseStudy?.solution,
      project.caseStudy?.result,
      project.accessNote,
    ].filter((item): item is string => Boolean(item)),
    fields: [
      {
        name: "title",
        text: joinText([project.title, project.id, project.client]),
        weight: 8,
      },
      {
        name: "stack",
        text: project.stack.join(" "),
        weight: 6,
      },
      {
        name: "status",
        text: joinText([
          project.status,
          project.kind,
          project.availability,
          project.agency,
          project.client,
          project.period,
          project.role,
        ]),
        weight: 4,
      },
      {
        name: "summary",
        text: project.summary,
        weight: 3,
      },
      {
        name: "responsibilities",
        text: project.responsibilities?.join(" ") ?? "",
        weight: 3,
      },
      {
        name: "features",
        text: project.features?.join(" ") ?? "",
        weight: 2,
      },
      {
        name: "case study",
        text: joinText([
          project.caseStudy?.problem,
          project.caseStudy?.solution,
          project.caseStudy?.result,
        ]),
        weight: 2,
      },
    ],
  })),
  ...DESKTOP_APPS.map<SearchDocument>((app) => ({
    kind: "app",
    id: app.id,
    title: app.title,
    summary: app.summary,
    links: [],
    details: app.details,
    fields: [
      { name: "title", text: app.title, weight: 8 },
      { name: "summary", text: `${app.summary} ${app.text}`, weight: 5 },
    ],
  })),
  ...EASTER_EGG_DEFINITIONS.map<SearchDocument>((egg) => ({
    kind: "secret",
    id: egg.id,
    title: egg.label,
    summary: `Hidden easter egg: ${egg.label}.`,
    links: [],
    details: [
      "A secret on this Macintosh desktop. Progress is saved locally.",
    ],
    fields: [
      {
        name: "title",
        text: `${egg.label} ${egg.id} easter egg hidden secret`,
        weight: 8,
      },
      {
        name: "summary",
        text: "easter eggs hidden secrets hypercard time machine special last disk trash bomb terminal matrix",
        weight: 4,
      },
    ],
  })),
];

const scoreField = (field: SearchField, exactQuery: string, tokens: string[]) => {
  const text = normalize(field.text);
  if (!text) return 0;

  const exactScore =
    exactQuery.length > 2 && text.includes(exactQuery) ? field.weight * 8 : 0;
  const tokenScore = tokens.reduce((score, token) => {
    if (text === token) return score + field.weight * 4;
    if (text.includes(token)) return score + field.weight;
    return score;
  }, 0);

  return exactScore + tokenScore;
};

const searchPortfolio = (question: string): AssistantAnswer => {
  const language: AssistantLanguage = "en";
  const cleanQuestion = sanitizeAssistantQuestion(question);
  const normalizedQuestion = normalize(cleanQuestion);
  const questionTokens = tokenize(cleanQuestion);
  const expandedTokens = expandTokens(questionTokens);

  if (!expandedTokens.length) {
    return {
      language,
      text: "Ask about the stack, commercial experience, a specific project, this desktop, or a hidden easter egg.",
      hits: [],
      suggestedQuestions: SUGGESTIONS,
    };
  }

  // ⚡ Bolt: single-pass reduce + insertion sort to optimize search scoring
  // 💡 What: Replaced array chain `.map().filter().sort().slice(0, 6)` with a single `.reduce()` pass and inline insertion sort bounded to 6 elements.
  // 🎯 Why: Avoids creating intermediate arrays and prevents O(N log N) full sorting, replacing it with an O(N * 6) pass.
  // 📊 Impact: Significantly reduces allocations and CPU time when searching many documents.
  // 🔬 Measurement: Run search profiling; expected to be measurably faster.
  const scoredHits = searchDocuments.reduce<PortfolioSearchHit[]>((acc, document) => {
    const fieldScores = document.fields.map((field) => ({
      name: field.name,
      score: scoreField(field, normalizedQuestion, expandedTokens),
    }));
    const score = fieldScores.reduce((total, field) => total + field.score, 0);

    if (score <= 0) return acc;

    const hit: PortfolioSearchHit = {
      kind: document.kind,
      id: document.id,
      title: document.title,
      score,
      matchedFields: fieldScores
        .reduce((accScores: typeof fieldScores, field) => {
          if (field.score > 0) {
            let i = 0;
            while (i < accScores.length && accScores[i].score >= field.score) {
              i++;
            }
            accScores.splice(i, 0, field);
          }
          return accScores;
        }, [])
        .map((field) => field.name),
      summary: document.summary,
      links: document.links,
      details: document.details,
    };

    let i = 0;
    while (
      i < acc.length &&
      (acc[i].score > hit.score ||
        (acc[i].score === hit.score && acc[i].title.localeCompare(hit.title) <= 0))
    ) {
      i++;
    }

    if (i < 6) {
      acc.splice(i, 0, hit);
      if (acc.length > 6) {
        acc.pop();
      }
    }

    return acc;
  }, []);
  const hasDesktopIntent = questionTokens.some((token) =>
    ["desktop", "finder", "apps", "app"].includes(token),
  );
  const hasSecretIntent = questionTokens.some((token) =>
    ["easter", "egg", "eggs", "secret", "secrets", "hidden"].includes(token),
  );
  const hasProjectIntent = questionTokens.some((token) =>
    ["project", "projects"].includes(token),
  );
  const isSimplexQuery = normalizedQuestion.includes("simplex");
  const isFirebaseProjectQuery =
    normalizedQuestion.includes("firebase") && hasProjectIntent;
  const entityHits = isSimplexQuery
    ? scoredHits.filter(
        (hit) =>
          normalize(hit.id).includes("simplex") ||
          normalize(hit.title).includes("simplex"),
      )
    : isFirebaseProjectQuery
      ? scoredHits.filter((hit) => hit.kind === "project")
      : hasSecretIntent
        ? scoredHits.filter((hit) => hit.kind === "secret")
        : hasDesktopIntent
          ? scoredHits.filter((hit) => hit.kind === "app")
          : [];
  const hits = entityHits.length ? entityHits : scoredHits;

  return {
    language,
    text: composeLocalAnswer(cleanQuestion, hits),
    hits,
    suggestedQuestions: SUGGESTIONS,
  };
};

const formatHitList = (hits: PortfolioSearchHit[]) =>
  hits
    .slice(0, 4)
    .map((hit) => {
      const detail = hit.details[0] ? ` ${hit.details[0]}` : "";
      const summary = hit.summary.replace(/[.\s]+$/, "");

      return `${hit.title}: ${summary}.${detail}`;
    })
    .join("\n");

const composeLocalAnswer = (question: string, hits: PortfolioSearchHit[]) => {
  if (!hits.length) {
    return "I did not find a close match in the portfolio data. Try asking about Vue, Nuxt, Firebase, Simplex, this desktop, or easter eggs.";
  }

  const normalizedQuestion = normalize(question);
  const topHits = formatHitList(hits);
  const hasFirebase = normalizedQuestion.includes("firebase");
  const hasSimplex = normalizedQuestion.includes("simplex");
  const hasDesktop =
    normalizedQuestion.includes("desktop") ||
    normalizedQuestion.includes("finder") ||
    hits.some((hit) => hit.kind === "app");
  const hasSecret =
    normalizedQuestion.includes("easter") ||
    normalizedQuestion.includes("secret") ||
    hits.some((hit) => hit.kind === "secret");
  const hasCommercial =
    normalizedQuestion.includes("commercial") ||
    normalizedQuestion.includes("vue") ||
    normalizedQuestion.includes("nuxt");

  if (hasSimplex) {
    return `For Simplex, this was a commercial production Nuxt 4, Vue 3, and TypeScript dental clinic website. The work included service and doctor pages, Swiper cases, symptom maps, shared media components, forms, and page-load work.\n${topHits}`;
  }

  if (hasFirebase) {
    return `Firebase appears in the legacy React projects: Realtime Chat App and Kanban. They cover realtime data and auth flows, Redux Toolkit, and responsive app UI.\n${topHits}`;
  }

  if (hasSecret) {
    return `There are hidden easter eggs on this Macintosh desktop, including HyperCard Stack, Time Machine HD, Special, LAST_DISK.img, Trash Bomb, and Terminal Matrix. Progress is saved locally.\n${topHits}`;
  }

  if (hasDesktop) {
    return `This desktop includes Finder-style apps such as Icon Painter, Dither Studio, Dither Camera, Model Viewer, Badge Generator, Audio Player, Video Player, Space Invaders, Assistant, and Terminal.\n${topHits}`;
  }

  if (hasCommercial) {
    return `Current commercial work is at 3D Outlet as Lead Frontend developer on the Nuxt ecommerce storefront. Earlier Vue and Nuxt studio work includes GROKHOTOV STUDIO projects such as Simplex Clinic and Silkworm. The focus is Nuxt and Vue pages, reusable UI kits, animation, ecommerce UI, and performance.\n${topHits}`;
  }

  return `I found these relevant portfolio entries:\n${topHits}`;
};

export const localAssistantProvider: AssistantProvider = {
  async generateAnswer({ question }) {
    return searchPortfolio(question);
  },
};

export const getInitialAssistantLanguage = (): AssistantLanguage => "en";

export const getSuggestedQuestions = () => SUGGESTIONS;
