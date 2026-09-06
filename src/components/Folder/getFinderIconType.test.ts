import { describe, expect, it } from "vitest";

import type { FileSystemItem } from "../../store/useFileSystem";
import { getFinderIconType } from "./getFinderIconType";

const emptyTrash: FileSystemItem = {
  id: "trash",
  name: "Trash",
  type: "folder",
  parentId: "root",
  children: [],
};

describe("getFinderIconType", () => {
  it("uses the empty trash icon when trash has no children", () => {
    expect(
      getFinderIconType(emptyTrash, { trash: emptyTrash }),
    ).toBe("trash-empty");
  });

  it("uses the full trash icon when trash has children", () => {
    const trash: FileSystemItem = {
      ...emptyTrash,
      children: ["saved-icon-1"],
    };

    expect(getFinderIconType(trash, { trash })).toBe("trash");
  });
});
