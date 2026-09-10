/**
 * Configuration file for the 3D Exit Scene credits & presentation slides.
 * 
 * You can freely edit titles, subtitles, items, footers, or add/remove slides here.
 * Changes to this file will immediately reflect on the projector screen in the 3D room.
 */

export interface CreditSlide {
  title: string;
  subtitle?: string;
  items: string[];
  footer?: string;
  showVerificationCode?: boolean;
}

export const CREDITS_SLIDES: CreditSlide[] = [
  {
    title: "PORTFOLIO 2025",
    subtitle: "Interactive Macintosh System 7 Experience",
    items: [
      "Created by Mikhail — Frontend Architect & Creative Developer",
      "Built with React 19, TypeScript, Zustand & Three.js",
      "Faithful System 7 Window Manager, Sound FX & CRT Physics",
    ],
    footer: "Use ← / → Arrow Keys to Browse Slides • ESC to Return",
    showVerificationCode: true,
  },
  {
    title: "CONGRATULATIONS!",
    subtitle: "All System Anomalies Unlocked",
    items: [
      "You uncovered every secret hidden within this machine:",
      "HyperCard Stack 1987 • Time Machine HD • Special Menu",
      "LAST_DISK Archive • Trash Bomb • Terminal Matrix",
      "Konami Arcade Summon • Pirate Macintosh 1983 Flag",
    ],
    footer: "You truly freed your mind.",
  },
  {
    title: "HISTORICAL TRIBUTES",
    subtitle: "To the Pioneers of Computing",
    items: [
      "Susan Kare — Iconography & Typography that shaped GUI history",
      "Bill Atkinson — QuickDraw & HyperCard interactive canvas",
      "Kazuhisa Hashimoto — Creator of the legendary 1986 Konami Code",
      "The Original 1984 Macintosh Software & Hardware Teams",
    ],
    footer: "Here's to the crazy ones.",
  },
  {
    title: "STAY IN TOUCH",
    subtitle: "Available for Hire & Creative Collaboration",
    items: [
      "Open to ambitious product engineering & interactive web roles",
      "GitHub: github.com/ib1zza",
      "Telegram: @ib1zza",
      "Curriculum Vitae: Check Mikhail.cv on the desktop",
    ],
    footer: "Thank you for exploring!",
  },
];
