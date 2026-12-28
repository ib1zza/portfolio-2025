import { act, render, renderHook, waitFor } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { STORAGE } from "../../features/scrapbook/selection";
import { usePictureDisk } from "../../features/scrapbook/usePictureDisk";
import { useScrapbook } from "../../features/scrapbook/useScrapbook";
import { useWindowManager } from "../../store/useWindowManager";
import FinderHeights from "../FinderHeights/FinderHeights";
import { useStudioInvite } from "./useStudioInvite";

vi.mock("../FinderHeights/WorldCanvas", () => ({ default: () => null }));

const origin = "https://work.example";
const recipes = "print=one%2B1+%26%2F";
const fragment = "#studio-v1?" + recipes;
const picture = {
  name: "Print.png",
  dataUrl:
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAADElEQVQImWP4//8/AAX+Av5Y8msOAAAAAElFTkSuQmCC",
};
const disk = JSON.stringify({ format: "macdisk", version: 1, pictures: [picture] });
const post = vi.fn();
const decode = vi.fn();

function renderer(host = origin) {
  const frames = document.querySelectorAll("iframe");
  expect(frames).toHaveLength(1);
  const frame = frames[0];
  const invite = new URL(frame.src).hash.slice("#studio-render=".length);
  expect(invite).toMatch(/^[a-f0-9]{32}$/);
  expect(frame.src).toBe(host + "/studio/plates/#studio-render=" + invite);
  expect(frame.hidden).toBe(true);
  expect(frame.referrerPolicy).toBe("no-referrer");
  expect(frame.getAttribute("sandbox")).toBe("allow-scripts allow-same-origin");
  expect(frame.hasAttribute("credentialless")).toBe(true);
  const source = frame.contentWindow!;
  vi.spyOn(source, "postMessage").mockImplementation(post);
  const deliver = (type: string, options: Partial<MessageEventInit> = {}) => {
    window.dispatchEvent(
      new MessageEvent("message", {
        source,
        origin: host,
        data: { type, invite, disk },
        ...options,
      }),
    );
  };
  return { frame, invite, deliver };
}

async function start() {
  const hook = renderHook(useStudioInvite, { wrapper: StrictMode });
  await act(async () => {});
  return hook;
}

describe("Work Index invitations", () => {
  beforeEach(() => {
    vi.stubEnv("VITE_WORK_INDEX_URL", origin);
    vi.stubEnv("BASE_URL", "/");
    history.replaceState(null, "", "/" + fragment);
    vi.stubGlobal(
      "Image",
      class {
        naturalWidth = 1;
        naturalHeight = 1;
        decode = decode;
      },
    );
  });

  afterEach(() => {
    history.replaceState(null, "", "/");
    useWindowManager.setState(useWindowManager.getInitialState(), true);
    usePictureDisk.getState().eject();
    localStorage.removeItem(STORAGE);
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("sends the original pack once and shows the returned disk without saving it", async () => {
    const saved = localStorage.getItem("portfolio-2025-scrapbook");
    const clips = useScrapbook.getState().clips;
    localStorage.setItem(STORAGE, "[]");
    const hook = await start();
    expect(hook.result.current.invited).toBe(true);
    expect(location.hash).toBe("");
    const { frame, invite, deliver } = renderer();
    deliver("studio-ready", { source: window });
    deliver("studio-ready", { origin: origin + ".other" });
    deliver("studio-ready", { data: { type: "studio-ready", invite: "wrong" } });
    deliver("studio-disk");
    expect(post).not.toHaveBeenCalled();
    deliver("studio-ready");
    deliver("studio-ready");
    expect(post).toHaveBeenCalledExactlyOnceWith(
      { type: "studio-render", invite, recipes },
      origin,
    );
    const invalid = { type: "studio-disk", invite, disk: "{}" };
    deliver("studio-disk", { source: window, data: invalid });
    deliver("studio-disk", { origin: origin + ".other", data: invalid });
    deliver("studio-disk", { data: { ...invalid, invite: "wrong" } });
    deliver("studio-disk", { data: { ...invalid, type: "other" } });
    deliver("studio-disk");
    expect(frame.isConnected).toBe(false);
    deliver("studio-disk");
    await waitFor(() =>
      expect(useWindowManager.getState().focusedWindowId).toBe("finderHeights"),
    );
    expect(decode).toHaveBeenCalledOnce();
    expect(post).toHaveBeenCalledOnce();
    expect(usePictureDisk.getState().pictures).toEqual([picture]);
    const route = vi.fn();
    render(
      <FinderHeights
        active
        windowId="finderHeights"
        onOpen={vi.fn()}
        onClose={vi.fn()}
        onRouteChange={route}
      />,
    );
    expect(route).toHaveBeenLastCalledWith("?ride=Walk&stop=print-lab");
    expect(post).toHaveBeenCalledOnce();
    expect(hook.result.current.failed).toBe(false);
    expect(usePictureDisk.getState().exhibition?.[0]).toMatchObject(picture);
    expect(useScrapbook.getState().clips).toBe(clips);
    expect(localStorage.getItem("portfolio-2025-scrapbook")).toBe(saved);
    expect(localStorage.getItem(STORAGE)).toBe("[]");
  });

  it("only starts on the Mac root with a different configured origin and exclusively print rows", async () => {
    for (const value of [
      "",
      location.origin,
      "http://work.example",
      "https://*.example",
      "https://a@work.example",
      origin + "/path",
      "file:///test",
      "*",
    ]) {
      vi.stubEnv("VITE_WORK_INDEX_URL", value);
      expect((await start()).result.current.invited).toBe(false);
    }
    vi.stubEnv("VITE_WORK_INDEX_URL", origin);
    for (const path of [
      "/about" + fragment,
      "/" + fragment + "&x",
      "/" + fragment + "&url=https://other.invalid",
      "/#studio-v1?tag=1&print=test",
      "/#studio-v1",
      "/" + fragment.toUpperCase(),
    ]) {
      history.replaceState(null, "", path);
      expect((await start()).result.current.invited).toBe(false);
      expect(location.pathname + location.hash).toBe(path);
    }
    expect(document.querySelector("iframe")).toBeNull();
    expect(post).not.toHaveBeenCalled();
  });

  it("allows explicit loopback development and preserves the Mac base and query", async () => {
    vi.stubEnv("BASE_URL", "/mac/");
    vi.stubEnv("VITE_WORK_INDEX_URL", "http://127.0.0.1:8080/");
    history.replaceState(null, "", "/mac/?test=1" + fragment);
    const hook = await start();
    const { frame, deliver, invite } = renderer("http://127.0.0.1:8080");
    deliver("studio-ready");
    expect(post).toHaveBeenCalledExactlyOnceWith(
      { type: "studio-render", invite, recipes },
      "http://127.0.0.1:8080",
    );
    expect(location.pathname + location.search + location.hash).toBe("/mac/?test=1");
    hook.unmount();
    expect(frame.isConnected).toBe(false);
    expect(post).toHaveBeenCalledOnce();
  });

  it.each([null, "{}", disk.replace(picture.dataUrl, "https://other.invalid/image")])(
    "rejects malformed disks and consumes the invitation",
    async (bad) => {
      const hook = await start();
      const { frame, invite, deliver } = renderer();
      deliver("studio-ready");
      deliver("studio-disk", { data: { type: "studio-disk", invite, disk: bad } });
      deliver("studio-disk");
      await waitFor(() => expect(hook.result.current.failed).toBe(true));
      expect(decode).not.toHaveBeenCalled();
      expect(usePictureDisk.getState().pictures).toEqual([]);
      expect(frame.isConnected).toBe(false);
    },
  );

  it("cancels a slow decode if the user goes back", async () => {
    let resume!: () => void;
    decode.mockReturnValueOnce(
      new Promise<void>((ready) => {
        resume = ready;
      }),
    );
    const hook = await start();
    const { deliver } = renderer();
    deliver("studio-ready");
    deliver("studio-disk");
    await waitFor(() => expect(decode).toHaveBeenCalledOnce());
    window.dispatchEvent(new PopStateEvent("popstate"));
    await act(async () => {
      resume();
    });
    expect(hook.result.current.failed).toBe(false);
    expect(usePictureDisk.getState().pictures).toEqual([]);
    expect(useWindowManager.getState().focusedWindowId).toBeUndefined();
  });

  it("expires without admitting a late response", async () => {
    vi.useFakeTimers();
    const hook = await start();
    const { frame, deliver } = renderer();
    deliver("studio-ready");
    act(() => vi.advanceTimersByTime(15_000));
    deliver("studio-disk");
    expect(hook.result.current.failed).toBe(true);
    expect(frame.isConnected).toBe(false);
    expect(usePictureDisk.getState().pictures).toEqual([]);
  });

  it("discards a partial exhibition when the number of pictures is wrong", async () => {
    history.replaceState(null, "", "/#studio-v1?print=one&print=two");
    const hook = await start();
    const { deliver } = renderer();
    deliver("studio-ready");
    deliver("studio-disk");
    await waitFor(() => expect(hook.result.current.failed).toBe(true));
    expect(usePictureDisk.getState().exhibition).toBeNull();
    expect(useWindowManager.getState().focusedWindowId).toBeUndefined();
  });

  it.each(["pointerdown", "keydown", "pagehide", "hashchange", "drop"])(
    "removes the frame silently on %s and ignores responses after cancellation",
    async (event) => {
      vi.useFakeTimers();
      const hook = await start();
      const { frame, deliver } = renderer();
      window.dispatchEvent(new Event(event));
      expect(frame.isConnected).toBe(false);
      deliver("studio-ready");
      deliver("studio-error");
      act(() => vi.advanceTimersByTime(15_000));
      expect(post).not.toHaveBeenCalled();
      expect(hook.result.current.failed).toBe(false);
    },
  );

  it("reports invalid print packs without loading the other origin", async () => {
    for (const pack of [
      "print=",
      "print=" + "a".repeat(4091),
      Array(7).fill(recipes).join("&"),
    ]) {
      history.replaceState(null, "", "/#studio-v1?" + pack);
      const hook = await start();
      expect(location.hash).toBe("");
      expect(hook.result.current.failed).toBe(true);
      expect(document.querySelector("iframe")).toBeNull();
      hook.unmount();
    }
  });

  it("forwards six rows up to 4096 characters and surfaces a renderer error", async () => {
    const rows = Array(6).fill(recipes).join("&").padEnd(4096, "a");
    history.replaceState(null, "", "/#studio-v1?" + rows);
    const hook = await start();
    const { frame, deliver, invite } = renderer();
    deliver("studio-ready");
    expect(post).toHaveBeenCalledExactlyOnceWith(
      { type: "studio-render", invite, recipes: rows },
      origin,
    );
    act(() => deliver("studio-error"));
    expect(hook.result.current.failed).toBe(true);
    expect(frame.isConnected).toBe(false);
  });
});
