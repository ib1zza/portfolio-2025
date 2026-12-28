import { studioApps } from "./studioApps";
import { portfolio } from "../../data/portfolio";
import { scaleUiSize } from "../../utils/uiScale";
import {
  readSavedIcons,
  type SavedDesktopIcon,
} from "../../components/IconPainter/iconPainterDesktop";
import type { FileSystemItem } from "./types";
import type { Position } from "./types";
import {
  ROOT_LAYOUT_ITEM_IDS,
  ROOT_FOLDER_ITEM_IDS,
  APPLICATION_ITEM_IDS,
  ROOT_ALIAS_ITEM_IDS,
  ROOT_FILE_ITEM_IDS,
  ROOT_SYSTEM_ITEM_IDS,
  getCleanWindowPosition,
  getTrashPosition,
  recalculateRootPositions,
} from "./layout";
import {
  isGeneratedMediaItemId,
  readGeneratedFiles,
  type GeneratedFileRecord,
} from "./generatedFiles";
import {
  readCustomAliases,
  readDeletedDefaultAliases,
} from "./customAliases";
import {
  aboutContent,
  educationContent,
  contactsContent,
  creditsContent,
  timeMachineScreenshotContent,
  futureProjectsContent,
  readmeFrom2035Content,
  lastDiskContent,
  formatProject,
  formatExtension,
  formatWorkDiskReadme,
  formatWorkDiskRole,
} from "./content";
import { cvContent } from "./cvContent";
import {
  WORK_DISKS,
  getExperience,
  workDiskAliasId,
  workDiskReadmeId,
  workDiskRoleId,
} from "./career";
import {
  extensionFileName,
  extensionItemId,
} from "./skills";

// ─── ID helpers ───────────────────────────────────────────────────────────────

export const GENERATED_FILE_ID_PREFIX = "saved-icon-";

export const savedIconItemId = (iconId: string) =>
  `${GENERATED_FILE_ID_PREFIX}${iconId}`;

export const isGeneratedFileItemId = (id: string) =>
  id.startsWith(GENERATED_FILE_ID_PREFIX);

/**
 * IDs in root that are neither auto-layout nor saved icons — e.g. timeMachineHd.
 */
export const getExtraRootItemIds = (children: string[]) =>
  children.filter(
    (childId) =>
      !ROOT_LAYOUT_ITEM_IDS.has(childId) &&
      !isGeneratedFileItemId(childId) &&
      !isGeneratedMediaItemId(childId),
  );

export const getRootChildren = (
  generatedFileIds: string[] = [],
  extraItemIds: string[] = [],
  generatedMediaIds: string[] = [],
) => [
  ...ROOT_FOLDER_ITEM_IDS,
  ...ROOT_ALIAS_ITEM_IDS,
  ...ROOT_FILE_ITEM_IDS,
  ...ROOT_SYSTEM_ITEM_IDS,
  ...extraItemIds,
  ...generatedFileIds,
  ...generatedMediaIds,
  "trash",
];

const toGeneratedFileItem = (record: GeneratedFileRecord): FileSystemItem => ({
  id: record.id,
  name: record.name,
  type: "file",
  parentId: record.parentId,
  content: "",
  fileUrl: record.fileUrl,
  openWithApp: record.openWithApp,
});

// ─── Portfolio-derived items ───────────────────────────────────────────────────

const projectIdToSectionMap = new Map(
  portfolio.projectSections.flatMap((section) =>
    section.projectIds.map((projectId) => [projectId, section] as const),
  ),
);

const sectionItems = portfolio.projectSections.reduce<
  Record<string, FileSystemItem>
>((items, section) => {
  const sectionId = `project-section-${section.id}`;

  items[sectionId] = {
    id: sectionId,
    name: section.title,
    type: "folder",
    parentId: "projects",
    children: section.projectIds.map((projectId) => `project-${projectId}`),
  };

  return items;
}, {});

const projectItems = portfolio.projects.reduce<Record<string, FileSystemItem>>(
  (items, project) => {
    const folderId = `project-${project.id}`;
    const readmeId = `file-${project.id}-readme`;
    const section = projectIdToSectionMap.get(project.id);

    items[folderId] = {
      id: folderId,
      name: project.title,
      type: "folder",
      parentId: section ? `project-section-${section.id}` : "projects",
      children: [readmeId],
    };

    items[readmeId] = {
      id: readmeId,
      name: "Readme",
      type: "file",
      parentId: folderId,
      content: formatProject(project),
    };

    return items;
  },
  {},
);

const workDiskItems = WORK_DISKS.reduce<Record<string, FileSystemItem>>(
  (items, disk) => {
    const experience = getExperience(disk.experienceId);
    const readmeId = workDiskReadmeId(disk.id);
    const roleId = workDiskRoleId(disk.id);
    const aliasIds = disk.projectIds.map((projectId) =>
      workDiskAliasId(disk.id, projectId),
    );

    items[disk.id] = {
      id: disk.id,
      name: disk.name,
      type: "folder",
      parentId: "about",
      children: [
        readmeId,
        ...aliasIds,
        ...(disk.projectIds.length === 0 ? [roleId] : []),
      ],
    };

    items[readmeId] = {
      id: readmeId,
      name: "Read Me",
      type: "file",
      parentId: disk.id,
      content: formatWorkDiskReadme(
        disk.name,
        experience?.period ?? "",
        experience?.role ?? "",
        disk.id,
      ),
    };

    if (disk.projectIds.length === 0 && experience) {
      items[roleId] = {
        id: roleId,
        name: "Role.txt",
        type: "file",
        parentId: disk.id,
        content: formatWorkDiskRole(
          experience.company,
          experience.role,
          experience.period,
          experience.highlights,
        ),
      };
    }

    for (const projectId of disk.projectIds) {
      const project = portfolio.projects.find((item) => item.id === projectId);
      const aliasId = workDiskAliasId(disk.id, projectId);

      items[aliasId] = {
        id: aliasId,
        name: project?.title ?? projectId,
        type: "alias",
        parentId: disk.id,
        targetId: `project-${projectId}`,
      };
    }

    return items;
  },
  {},
);

const extensionItems = portfolio.skills.reduce<Record<string, FileSystemItem>>(
  (items, skill) => {
    const id = extensionItemId(skill);

    items[id] = {
      id,
      name: extensionFileName(skill),
      type: "file",
      parentId: "extensions",
      content: formatExtension(skill),
    };

    return items;
  },
  {},
);

// ─── Saved icon items ─────────────────────────────────────────────────────────

const buildSavedIconItem = (icon: SavedDesktopIcon): FileSystemItem => ({
  id: savedIconItemId(icon.id),
  name: icon.name,
  type: "app",
  parentId: "root",
  position: { x: 0, y: 0 },
  app: "icon-painter",
  savedIconId: icon.id,
});

// ─── createInitialItems ───────────────────────────────────────────────────────

export const applyTrashedItemIds = (
  items: Record<string, FileSystemItem>,
  trashedItemIds: string[],
): Record<string, FileSystemItem> => {
  const trash = items.trash;
  if (trash?.type !== "folder" || trashedItemIds.length === 0) {
    return items;
  }

  const next: Record<string, FileSystemItem> = { ...items };
  const trashChildren = new Set(trash.children);

  for (const id of trashedItemIds) {
    const item = next[id];
    if (!item || item.id === "trash") continue;

    const parent = item.parentId ? next[item.parentId] : undefined;
    if (
      parent &&
      parent.id !== "trash" &&
      (parent.type === "folder" || parent.type === "system")
    ) {
      next[parent.id] = {
        ...parent,
        children: parent.children.filter((childId) => childId !== id),
      };
    }

    const cleanItem = { ...item, parentId: "trash" as const };
    delete (cleanItem as { position?: unknown }).position;
    next[id] = cleanItem;
    trashChildren.add(id);
  }

  const nextTrash = next.trash;
  if (nextTrash?.type === "folder") {
    next.trash = {
      ...nextTrash,
      children: [...trashChildren],
    };
  }

  return next;
};

export const createInitialItems = (
  itemPositions: Record<string, Position> = {},
  trashedItemIds: string[] = [],
): Record<string, FileSystemItem> => {
  const savedIcons = readSavedIcons();
  const savedIconIds = savedIcons.map((icon) => savedIconItemId(icon.id));
  const savedIconItems = Object.fromEntries(
    savedIcons.map((icon) => [savedIconItemId(icon.id), buildSavedIconItem(icon)]),
  );

  const generatedMedia = readGeneratedFiles();
  const generatedMediaItems = Object.fromEntries(
    generatedMedia.map((record) => [record.id, toGeneratedFileItem(record)]),
  );
  const rootGeneratedMediaIds = generatedMedia
    .filter((record) => record.parentId === "root")
    .map((record) => record.id);

  const customAliases = readCustomAliases();
  const customAliasIds = customAliases.map((a) => a.id);
  const customAliasItems = Object.fromEntries(
    customAliases.map((alias) => [
      alias.id,
      {
        id: alias.id,
        name: alias.name,
        type: "alias" as const,
        parentId: "root",
        position: { x: 0, y: 0 },
        targetId: alias.targetId,
      },
    ]),
  );

  const items: Record<string, FileSystemItem> = {
    root: {
      id: "root",
      name: "Desktop",
      type: "folder",
      parentId: null,
      children: getRootChildren(
        savedIconIds,
        customAliasIds,
        rootGeneratedMediaIds,
      ),
    },
    projects: {
      id: "projects",
      name: "Projects",
      type: "folder",
      parentId: "root",
      position: { x: 0, y: 0 },
      children: portfolio.projectSections.map(
        (section) => `project-section-${section.id}`,
      ),
    },
    about: {
      id: "about",
      name: "About Me",
      type: "folder",
      parentId: "root",
      position: { x: 0, y: 0 },
      children: [
        "aboutReadme",
        "mikhailCv",
        ...WORK_DISKS.map((disk) => disk.id),
      ],
    },
    aboutReadme: {
      id: "aboutReadme",
      name: "Profile",
      type: "file",
      parentId: "about",
      content: aboutContent,
    },
    mikhailCv: {
      id: "mikhailCv",
      name: "Mikhail.cv",
      type: "file",
      parentId: "about",
      content: cvContent,
    },
    education: {
      id: "education",
      name: "Education",
      type: "folder",
      parentId: "root",
      position: { x: 0, y: 0 },
      children: ["educationReadme"],
    },
    educationReadme: {
      id: "educationReadme",
      name: "Schools",
      type: "file",
      parentId: "education",
      content: educationContent,
    },
    contact: {
      id: "contact",
      name: "Contact",
      type: "folder",
      parentId: "root",
      position: { x: 0, y: 0 },
      children: ["chooser", "contactReadme"],
    },
    contactReadme: {
      id: "contactReadme",
      name: "Links",
      type: "file",
      parentId: "contact",
      content: contactsContent,
    },
    applications: {
      id: "applications",
      name: "Applications",
      type: "folder",
      parentId: "root",
      position: { x: 0, y: 0 },
      children: [...APPLICATION_ITEM_IDS],
    },
    systemFolder: {
      id: "systemFolder",
      name: "System Folder",
      type: "folder",
      parentId: "root",
      position: { x: 0, y: 0 },
      children: ["extensions"],
    },
    extensions: {
      id: "extensions",
      name: "Extensions",
      type: "folder",
      parentId: "systemFolder",
      children: portfolio.skills.map((skill) => extensionItemId(skill)),
    },
    iconPainter: {
      id: "iconPainter",
      name: "Icon Painter",
      type: "app",
      parentId: "applications",
      app: "icon-painter",
    },
    badgeShare: { id: "badgeShare", name: "Badge", app: "badge", type: "app" },
    hapticsTester: { id: "hapticsTester", name: "WebHaptics", app: "haptics-tester", type: "app" },
    finderHeights: {
      id: "finderHeights",
      name: "Finder Heights",
      type: "app",
      parentId: "applications",
      app: "finder-heights",
    },
    ditherStudio: {
      id: "ditherStudio",
      name: "Dither Studio",
      type: "app",
      parentId: "applications",
      app: "dither-studio",
    },
    modelViewer: {
      id: "modelViewer",
      name: "Model Viewer",
      type: "app",
      parentId: "applications",
      app: "model-viewer",
    },
    badgeGenerator: {
      id: "badgeGenerator",
      name: "Badge Generator",
      type: "app",
      parentId: "applications",
      app: "badge-generator",
    },
    audioPlayer: {
      id: "audioPlayer",
      name: "Audio Player",
      type: "app",
      parentId: "applications",
      app: "audio-player",
    },
    videoPlayer: {
      id: "videoPlayer",
      name: "Video Player",
      type: "app",
      parentId: "applications",
      app: "video-player",
    },
    spaceInvaders: {
      id: "spaceInvaders",
      name: "Space Invaders",
      type: "app",
      parentId: "applications",
      app: "space-invaders",
    },
    portfolioAssistant: {
      id: "portfolioAssistant",
      name: "Assistant",
      type: "app",
      parentId: "applications",
      app: "portfolio-assistant",
    },
    terminal: {
      id: "terminal",
      name: "Terminal",
      type: "app",
      parentId: "applications",
      app: "terminal",
    },
    ditherCamera: {
      id: "ditherCamera",
      name: "Dither Camera",
      type: "app",
      parentId: "applications",
      app: "dither-camera",
    },
    macWeb: {
      id: "macWeb",
      name: "MacWeb",
      type: "app",
      parentId: "applications",
      app: "macweb",
    },
    resEdit: {
      id: "resEdit",
      name: "ResEdit",
      type: "app",
      parentId: "applications",
      app: "resedit",
    },
    "alias-ditherStudio": {
      id: "alias-ditherStudio",
      name: "Dither Studio",
      type: "alias",
      parentId: "root",
      position: { x: 0, y: 0 },
      targetId: "ditherStudio",
    },
    "alias-assistant": {
      id: "alias-assistant",
      name: "Assistant",
      type: "alias",
      parentId: "root",
      position: { x: 0, y: 0 },
      targetId: "portfolioAssistant",
    },
    "alias-cv": {
      id: "alias-cv",
      name: "Mikhail.cv",
      type: "alias",
      parentId: "root",
      position: { x: 0, y: 0 },
      targetId: "mikhailCv",
    },
    credits: {
      id: "credits",
      name: "Credits",
      type: "file",
      parentId: "root",
      position: { x: 0, y: 0 },
      content: creditsContent,
    },
    easterEggLog: {
      id: "easterEggLog",
      name: "Easter Eggs",
      type: "file",
      parentId: "root",
      position: { x: 0, y: 0 },
      content: "",
      documentStyle: "easter-eggs-log",
    },
    aboutThisMacintosh: {
      id: "aboutThisMacintosh",
      name: "About This Macintosh",
      type: "file",
      parentId: "systemFolder",
      position: { x: 0, y: 0 },
      content: "",
      documentStyle: "about-macintosh",
    },
    welcome: {
      id: "welcome",
      name: "Welcome to This Macintosh",
      type: "file",
      parentId: "systemFolder",
      position: { x: 0, y: 0 },
      content: "",
      documentStyle: "welcome",
    },
    timeMachineHd: {
      id: "timeMachineHd",
      name: "Time Machine HD",
      type: "system",
      parentId: "root",
      position: { x: 0, y: 0 },
      systemType: "disk",
      children: ["tmScreenshot1988", "tmFutureProjects", "tmReadme2035"],
    },
    tmScreenshot1988: {
      id: "tmScreenshot1988",
      name: "screenshot_1988.png",
      type: "file",
      parentId: "timeMachineHd",
      content: timeMachineScreenshotContent,
    },
    tmFutureProjects: {
      id: "tmFutureProjects",
      name: "future_projects.txt",
      type: "file",
      parentId: "timeMachineHd",
      content: futureProjectsContent,
    },
    tmReadme2035: {
      id: "tmReadme2035",
      name: "README_FROM_2035.txt",
      type: "file",
      parentId: "timeMachineHd",
      content: readmeFrom2035Content,
    },
    tmLastDisk: {
      id: "tmLastDisk",
      name: "LAST_DISK.img",
      type: "file",
      parentId: "timeMachineHd",
      content: lastDiskContent,
      documentStyle: "centered-note",
    },
    mediaHd: {
      id: "mediaHd",
      name: "Media HD",
      type: "system",
      parentId: "root",
      position: { x: 0, y: 0 },
      systemType: "disk",
      children: ["mediaPhoto", "mediaVideo", "mediaMusic"],
    },
    mediaPhoto: {
      id: "mediaPhoto",
      name: "Photo",
      type: "folder",
      parentId: "mediaHd",
      children: ["mediaPhoto8", "mediaPhotoPaul", "mediaPhotoTorretto"],
    },
    mediaPhoto8: {
      id: "mediaPhoto8",
      name: "8.png",
      type: "file",
      parentId: "mediaPhoto",
      content: "",
      openWithApp: "image-viewer",
      fileUrl: "media/photo/8.png",
    },
    mediaPhotoPaul: {
      id: "mediaPhotoPaul",
      name: "paul.jpg",
      type: "file",
      parentId: "mediaPhoto",
      content: "",
      openWithApp: "image-viewer",
      fileUrl: "media/photo/paul.jpg",
    },
    mediaPhotoTorretto: {
      id: "mediaPhotoTorretto",
      name: "torretto.jpg",
      type: "file",
      parentId: "mediaPhoto",
      content: "",
      openWithApp: "image-viewer",
      fileUrl: "media/photo/torretto.jpg",
    },
    mediaVideo: {
      id: "mediaVideo",
      name: "Video",
      type: "folder",
      parentId: "mediaHd",
      children: ["mediaVideoCliff"],
    },
    mediaVideoCliff: {
      id: "mediaVideoCliff",
      name: "cliff.mp4",
      type: "file",
      parentId: "mediaVideo",
      content: "",
      openWithApp: "video-viewer",
      fileUrl: "media/video/cliff.mp4",
    },
    mediaMusic: {
      id: "mediaMusic",
      name: "Music",
      type: "folder",
      parentId: "mediaHd",
      children: ["mediaMusicHellrunner"],
    },
    mediaMusicHellrunner: {
      id: "mediaMusicHellrunner",
      name: "hellrunner.mp3",
      type: "file",
      parentId: "mediaMusic",
      content: "",
      openWithApp: "audio-player",
      fileUrl: "media/music/hellrunner.mp3",
    },
    hypercardStack: {
      id: "hypercardStack",
      name: "HyperCard Stack",
      type: "app",
      parentId: "root",
      position: { x: 0, y: 0 },
      app: "hypercard-stack",
    },
    chooser: {
      id: "chooser",
      name: "Chooser",
      type: "app",
      parentId: "contact",
      app: "chooser",
    },
    puzzle: {
      id: "puzzle",
      name: "Puzzle",
      type: "app",
      parentId: "applications",
      app: "puzzle",
    },
    scrapbook: {
      id: "scrapbook",
      name: "Scrapbook",
      type: "app",
      parentId: "applications",
      app: "scrapbook",
    },
    sound: {
      id: "sound",
      name: "Sound",
      type: "app",
      parentId: "applications",
      app: "sound",
    },
    trash: {
      id: "trash",
      name: "Trash",
      type: "folder",
      parentId: "root",
      position: getTrashPosition(),
      children: [],
    },
    ...savedIconItems,
    ...generatedMediaItems,
    ...customAliasItems,
    ...sectionItems,
    ...projectItems,
    ...workDiskItems,
    ...extensionItems,
  };

  for (const app of studioApps) {
    items[app.id] = { ...app, type: "app", parentId: "applications" };
  }

  const savedAppPositions = APPLICATION_ITEM_IDS
    .map((id) => itemPositions[id])
    .filter((position): position is Position => Boolean(position));
  if (savedAppPositions.length) {
    const occupied = [...savedAppPositions];
    // Finder icons have an 82px minimum width, a 32px image and a 12px label.
    const icon = scaleUiSize({ width: 82, height: 44 });
    APPLICATION_ITEM_IDS.forEach((id, index) => {
      if (itemPositions[id]) {
        items[id].position = itemPositions[id];
        return;
      }

      let slot = index;
      let position = getCleanWindowPosition(slot);
      while (occupied.some(({ x, y }) =>
        Math.abs(x - position.x) < icon.width && Math.abs(y - position.y) < icon.height
      )) {
        position = getCleanWindowPosition(++slot);
      }
      items[id].position = position;
      occupied.push(position);
    });
  }

  const deletedDefaultAliases = readDeletedDefaultAliases();
  for (const id of deletedDefaultAliases) {
    delete items[id];
  }

  const root = items.root;
  if (root?.type === "folder") {
    items.root = {
      ...root,
      children: root.children.filter(
        (childId) => items[childId] && items[childId].parentId === "root",
      ),
    };
  }

  for (const record of generatedMedia) {
    if (record.parentId === "root") continue;

    const parent = items[record.parentId];
    if (parent?.type !== "folder" && parent?.type !== "system") continue;
    if (parent.children.includes(record.id)) continue;

    items[record.parentId] = {
      ...parent,
      children: [...parent.children, record.id],
    };
  }

  return recalculateRootPositions(
    applyTrashedItemIds(items, trashedItemIds),
    itemPositions,
  );
};
