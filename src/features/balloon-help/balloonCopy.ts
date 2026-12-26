export const BALLOON_COPY: Record<string, string> = {
  about:
    "Profile, resume, and this Macintosh. Insiders whisper that holding Option while greeting the smiling Mac reveals its inner pirate.",
  aboutThisMacintosh:
    "System Software 7.5.3 memory map. Holding Option while greeting the smiling Mac reveals its inner pirate.",
  projects: "Commercial work and case studies.",
  education: "School and extra courses.",
  contact: "Telegram, GitHub, and email.",
  applications: "Working tools you can actually use.",
  "alias-ditherStudio": "1-bit image workshop.",
  "alias-assistant": "Ask about the portfolio.",
  "alias-cv": "One-page resume. File -> Print.",
  credits: "Fonts, sounds, thanks, and Macintosh history.",
  mediaHd: "Photos, music, and video.",
  outletHd: "Current job folder. Alias to 3D Outlet.",
  grokhotovHd: "Studio folder. Aliases, not copies.",
  apexHd: "Earlier React work. Role.txt, no cases.",
  systemFolder: "Extensions installed on this Macintosh.",
  extensions: "Each skill as a System 7 INIT.",
  trash:
    "Drop saved icons and generated files here. Double-click to open. Handle gently — rattling the can repeatedly in rapid succession might provoke a critical system fault.",
  iconPainter: "32x32 pixel paint.",
  ditherStudio: "Dither photos into 1-bit art.",
  ditherCamera: "Snapshot the room in 1-bit.",
  modelViewer: "Rotate a tiny 3D model.",
  badgeGenerator: "Print a visitor badge.",
  audioPlayer: "Play a track from Media HD.",
  videoPlayer: "Play a clip from Media HD.",
  spaceInvaders:
    "A tiny arcade on the desktop. Classic gamers know the legendary ten-step sequence that summons it from anywhere without touching the mouse.",
  portfolioAssistant: "Local search over this disk.",
  terminal: "Type ls if you miss UNIX.",
  mikhailCv: "One-page resume. File -> Print.",
  scrapbook: "Arrange clippings, play a slide show or print a contact sheet.",
  printLab: "Lift the bridge, turn a knot or bend type. Save a frame in one bit.",
  clockwork: "Draw rails for marbles. Turn gravity or rewind the machine.",
  finderHeights: "Walk to nine apps, ride the tram or ferry, and save a postcard.",
  sound: "Volume, chime, and system clicks.",
  macWeb: "1-bit snapshots of live sites. Not an iframe.",
  resEdit: "Get Info on CURS, FONT, DITL, CODE, ICN# — look, don't edit.",
  puzzle: "The 15-puzzle. Shuffle, or let Autosolve walk it home.",
};

export const getBalloonCopy = (id: string, fallbackName: string) =>
  BALLOON_COPY[id] ?? fallbackName;
