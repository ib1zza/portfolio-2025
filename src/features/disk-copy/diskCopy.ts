import { portfolio } from "../../data/portfolio";
import { getCvBlocks } from "../../store/fileSystem/cvContent";
import type { DocumentBlock } from "../../store/fileSystem/types";
import { getAssetPath } from "../../utils/assets";
import { createStoredZip } from "../../utils/storedZip";

const encoder = new TextEncoder();

const blockToPlain = (block: DocumentBlock): string[] => {
  switch (block.type) {
    case "title":
      return [block.text, ""];
    case "heading":
      return ["", block.text.toUpperCase()];
    case "paragraph":
      return [block.text];
    case "meta":
      return [`${block.label}: ${block.value}`];
    case "list":
      return block.items.map((item) => `- ${item}`);
    case "links":
      return block.items.map((item) => `${item.label}: ${item.href}`);
    default:
      return [];
  }
};

export const getMikhailTxt = () =>
  getCvBlocks("en").flatMap(blockToPlain).join("\n").trim() + "\n";

export const getReadMeFirstTxt = () =>
  [
    "Read Me First",
    "",
    "This is a Disk Copy of Mikhail's Macintosh portfolio.",
    "It is a snapshot, not the live desktop.",
    "",
    `${portfolio.profile.name} — ${portfolio.profile.role}`,
    portfolio.profile.location,
    "",
    "Open Mikhail.txt for the one-page resume.",
    "Preview images are local case snapshots only — no 3D models or video.",
    "",
    "Live machine: https://ib1zza.com",
    ...portfolio.contacts.map((contact) => `${contact.label}: ${contact.href}`),
    "",
  ].join("\n");

export const getDiskPreviewEntries = () =>
  portfolio.projects.flatMap((project) =>
    (project.images ?? []).map((image, index) => ({
      name: `Previews/${project.id}${index === 0 ? "" : `-${index + 1}`}${extensionOf(image.src)}`,
      src: image.src,
    })),
  );

const extensionOf = (src: string) => {
  const match = src.match(/\.(webp|png|jpe?g|gif)$/i);
  return match ? match[0].toLowerCase() : ".webp";
};

const fetchPreview = async (src: string) => {
  const response = await fetch(getAssetPath(src));
  if (!response.ok) return null;
  return new Uint8Array(await response.arrayBuffer());
};

export const buildMikhailDiskZip = async () => {
  const files = [
    { name: "Mikhail.txt", data: encoder.encode(getMikhailTxt()) },
    { name: "Read Me First.txt", data: encoder.encode(getReadMeFirstTxt()) },
  ];

  for (const entry of getDiskPreviewEntries()) {
    try {
      const data = await fetchPreview(entry.src);
      if (data) files.push({ name: entry.name, data });
    } catch {
      // Skip missing previews so the resume still ships.
    }
  }

  return createStoredZip(files);
};

export const downloadMikhailDisk = async () => {
  const zip = await buildMikhailDiskZip();
  const blob = new Blob([zip], { type: "application/zip" });
  const href = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = href;
  link.download = "mikhail-disk.zip";
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(href);
};
