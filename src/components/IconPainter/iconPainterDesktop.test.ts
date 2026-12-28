import { afterEach, expect, test } from "vitest";
import { savedIconItemId } from "../../store/fileSystem/initialItems";
import { useFileSystem } from "../../store/useFileSystem";
import { clearPendingStorageWrites } from "../../utils/storage";
import { draftKey, readDraft, storeDraft } from "./flipbookDraft";
import { createBlankPixels } from "./helpers";
import { readSavedIcon, saveIconToDesktop } from "./iconPainterDesktop";

const initial = useFileSystem.getState();
const frames = [createBlankPixels(), createBlankPixels()];

afterEach(() => {
  useFileSystem.setState(initial);
  clearPendingStorageWrites();
  window.localStorage.clear();
});

function save(name: string) {
  const icon = saveIconToDesktop({ name, pixels: frames[0] });
  useFileSystem.getState().upsertSavedIconItem(icon);
  storeDraft(draftKey(icon.id), frames);
  return icon.id;
}

test("Trash and Restore preserve the draft, Empty Trash forgets only the deleted icon", () => {
  const id = save("First");
  const other = save("Second");
  storeDraft(draftKey(), frames);
  const item = savedIconItemId(id);
  const { moveToTrash, restoreFromTrash, emptyTrash } = useFileSystem.getState();
  moveToTrash(item);
  expect(readDraft(draftKey(id))).toEqual(frames);
  restoreFromTrash(item, { x: 8, y: 8 });
  expect(useFileSystem.getState().items[item]?.parentId).toBe("root");
  expect(readDraft(draftKey(id))).toEqual(frames);
  moveToTrash(item);
  emptyTrash();
  expect(readSavedIcon(id)).toBeUndefined();
  expect(readDraft(draftKey(id))).toBeNull();
  expect(readDraft(draftKey(other))).toEqual(frames);
  expect(readDraft(draftKey())).toEqual(frames);
});

test("permanent removal from a folder clears the same icon's draft", () => {
  const id = save("In folder");
  const item = savedIconItemId(id);
  const { items, deleteSavedIconItem } = useFileSystem.getState();
  const { applications, root } = items;
  if (applications.type !== "folder" || root.type !== "folder") throw new Error("Missing folders");
  useFileSystem.setState({ items: {
    ...items,
    root: { ...root, children: root.children.filter((child) => child !== item) },
    applications: { ...applications, children: [...applications.children, item] },
    [item]: { ...items[item], parentId: applications.id },
  } });
  deleteSavedIconItem(item);
  expect(useFileSystem.getState().getChildren(applications.id).some((child) => child.id === item)).toBe(false);
  expect(readSavedIcon(id)).toBeUndefined();
  expect(readDraft(draftKey(id))).toBeNull();
});
