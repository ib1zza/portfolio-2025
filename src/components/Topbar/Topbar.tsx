import clsx from "clsx";
import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from "react";

import { openFinderView } from "../../utils/routing";
import { portfolio } from "../../data/portfolio";
import { isMobilePointerMode } from "../../constants/responsive";
import { useFileSystem } from "../../store/useFileSystem";
import { studioApps } from "../../store/fileSystem/studioApps";
import {
  getItemWindowOpenConfig,
  resolveFileSystemItem,
} from "../../store/fileSystem/resolveItem";
import { useWindowManager } from "../../store/useWindowManager";
import { useWindowOpenAnimation } from "../WindowOpenAnimation";
import { useEasterEggs } from "../../features/easter-eggs/EasterEggContext";
import { useEasterEggProgress } from "../../features/easter-eggs/useEasterEggProgress";
import { useMenuStore } from "../../store/useMenuStore";
import { useSystemDialogs } from "../../store/useSystemDialogs";
import { useBalloonHelp } from "../../features/balloon-help/useBalloonHelp";
import { useSoundManagerState } from "../../hooks/useSoundManagerState";
import { useFullscreen } from "../../hooks/useFullscreen";
import { soundManager } from "../../utils/soundManager";
import SpeakerSvg from "../../assets/icons/speaker.svg?react";
import SpeakerMutedSvg from "../../assets/icons/speaker-muted.svg?react";
import HelpSvg from "../../assets/icons/help.svg?react";
import s from "./Topbar.module.scss";

import type { TabData } from "./types";
import { Submenu } from "./TopbarSubmenu";

// WebKit can blur the menu title on mousedown before the command receives pointerup.
function keepMenuFocus(event: ReactMouseEvent<HTMLDivElement>) {
  if (event.button === 0) event.preventDefault();
}

const clockFormatter = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
});

const formatClock = () => clockFormatter.format(new Date());

const formatDate = () => {
  const now = new Date();
  const day = now.getDate();
  const month = now.getMonth() + 1;
  const year = String(now.getFullYear() % 100).padStart(2, "0");
  return `${day}/${month}/${year}`;
};

const SpeakerIcon = ({ enabled }: { enabled: boolean }) =>
  enabled ? <SpeakerSvg /> : <SpeakerMutedSvg />;

export function Topbar({ onInsertDisk }: { onInsertDisk?: (source?: "photos") => void }) {
  const [activeMenuIndex, setActiveMenuIndex] = useState<
    number | "help" | null
  >(null);
  const [isMousePressed, setIsMousePressed] = useState(false);
  const [isAppleSpecialMenuActive, setIsAppleSpecialMenuActive] =
    useState(false);
  const [clock, setClock] = useState(formatClock);
  const [showDate, setShowDate] = useState(false);
  const dateTimeoutRef = useRef<number | null>(null);

  const handleClockClick = useCallback(() => {
    setShowDate(true);
    if (dateTimeoutRef.current !== null) {
      window.clearTimeout(dateTimeoutRef.current);
    }
    dateTimeoutRef.current = window.setTimeout(() => {
      setShowDate(false);
      dateTimeoutRef.current = null;
    }, 3000);
  }, []);

  useEffect(() => {
    return () => {
      if (dateTimeoutRef.current !== null) {
        window.clearTimeout(dateTimeoutRef.current);
      }
    };
  }, []);
  const soundEnabled = useSoundManagerState().enabled;
  const isFullscreen = useFullscreen((state) => state.isFullscreen);
  const toggleFullscreen = useFullscreen((state) => state.toggleFullscreen);

  const toggleSound = useCallback(() => {
    soundManager.setSoundEnabled(!soundManager.isSoundEnabled());
  }, []);
  const barRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLDivElement | null)[]>([]);
  const helpTabRef = useRef<HTMLDivElement | null>(null);
  const submenuRef = useRef<HTMLDivElement | null>(null);
  const focusOnOpen = useRef<"first" | "last" | null>(null);
  const focusedWindowId = useWindowManager((state) => state.focusedWindowId);
  const focusedFileId = useWindowManager((state) =>
    state.focusedWindowId
      ? state.windows[state.focusedWindowId]?.fileId
      : undefined,
  );
  const hasWindows = useWindowManager((state) => state.windowIds.length > 0);
  const openWindow = useWindowManager((state) => state.openWindow);
  const closeAllWindows = useWindowManager((state) => state.closeAllWindows);
  const resetWindows = useWindowManager((state) => state.resetWindows);
  const windows = useWindowManager((state) => state.windows);
  const windowIds = useWindowManager((state) => state.windowIds);
  const focusWindow = useWindowManager((state) => state.focusWindow);
  const { closeWindowAnimated, cancelPendingOpens } = useWindowOpenAnimation();
  const setActive = useFileSystem((state) => state.setActive);
  const activeItemId = useFileSystem((state) => state.activeItemId);
  const items = useFileSystem((state) => state.items);
  const createApplicationAlias = useFileSystem(
    (state) => state.createApplicationAlias,
  );
  const focusedItem = useFileSystem((state) =>
    focusedFileId ? state.items[focusedFileId] : undefined,
  );
  const cleanUpChildren = useFileSystem((state) => state.cleanUpChildren);
  const resetLayout = useFileSystem((state) => state.resetLayout);
  const emptyTrash = useFileSystem((state) => state.emptyTrash);
  const trashCount = useFileSystem((state) => {
    const trash = state.items.trash;
    return trash?.type === "folder" ? trash.children.length : 0;
  });

  const activeItem = activeItemId ? items[activeItemId] : undefined;
  const targetApp =
    activeItem && activeItem.type === "app"
      ? activeItem
      : focusedItem && focusedItem.type === "app"
        ? focusedItem
        : undefined;

  const hasDesktopAlias = Boolean(
    targetApp &&
      Object.values(items).some(
        (item) =>
          item.type === "alias" &&
          item.targetId === targetApp.id &&
          item.parentId === "root",
      ),
  );
  const canMakeAlias = Boolean(targetApp && !hasDesktopAlias);

  const handleMakeAlias = useCallback(() => {
    if (canMakeAlias && targetApp) {
      createApplicationAlias(targetApp.id);
    }
  }, [canMakeAlias, targetApp, createApplicationAlias]);
  const {
    canRevealLastDisk,
    isShiftHeld,
    revealLastDiskFromSpecial,
    runSpecialAction,
  } = useEasterEggs();
  const cleanUpTarget =
    focusedItem?.type === "folder"
      ? focusedItem.id
      : (focusedItem?.parentId ?? "root");
  const markFound = useEasterEggProgress((state) => state.markFound);

  const customTabs = useMenuStore((state) => state.customTabs);
  const fileMenuOverrides = useMenuStore((state) => state.fileMenuOverrides);
  const editMenuOverrides = useMenuStore((state) => state.editMenuOverrides);
  const openDialog = useSystemDialogs((state) => state.openDialog);
  const balloonsEnabled = useBalloonHelp((state) => state.enabled);
  const toggleBalloons = useBalloonHelp((state) => state.toggle);

  useEffect(() => {
    let timeoutId: number | undefined;

    const syncClock = () => {
      setClock(formatClock());
      const now = new Date();
      // 💡 What: Calculates exact milliseconds until the next minute starts
      const msUntilNextMinute =
        60000 - (now.getSeconds() * 1000 + now.getMilliseconds());

      // 💡 What: Use recursive setTimeout instead of setInterval to recalculate drift on every tick.
      // 🎯 Why: The clock only displays minutes. Updating every second wakes the main thread and triggers state updates unnecessarily 60 times a minute. Browsers throttle timers in background tabs or sleep, causing desyncs, which is fixed by recursive setTimeout recalculating the drift.
      // 📊 Impact: Reduces timer callbacks and potential re-renders by 98.3% (from 60/min to 1/min) safely.
      timeoutId = window.setTimeout(syncClock, msUntilNextMinute);
    };

    syncClock();

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        if (timeoutId) clearTimeout(timeoutId);
        syncClock();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  const openPortfolioWindow = useCallback(
    (id: string, title?: string) => {
      const items = useFileSystem.getState().items;
      const source = items[id];
      const resolved = source
        ? resolveFileSystemItem(items, source)
        : undefined;
      const target =
        resolved && resolved.type !== "alias" ? resolved : source;

      if (!target) {
        openWindow(id, title ?? id, id);
        setActive(id);
        return;
      }

      const { preferredSize, windowOptions } = getItemWindowOpenConfig(target);
      openWindow(
        target.id,
        title ?? target.name,
        target.id,
        undefined,
        preferredSize,
        undefined,
        windowOptions,
      );
      setActive(id);
    },
    [openWindow, setActive],
  );

  const closeFocusedWindowAnimated = useCallback(() => {
    if (focusedWindowId) closeWindowAnimated(focusedWindowId);
  }, [closeWindowAnimated, focusedWindowId]);

  const isDesktopMode = !focusedWindowId;
  const isCvFocused = focusedFileId === "mikhailCv";
  const diskCommands = useMemo(
    () => onInsertDisk ? [
      { title: "Insert Disk…", action: () => onInsertDisk() },
      { title: "Import Photos…", action: () => onInsertDisk("photos") },
    ] : [],
    [onInsertDisk],
  );

  const tabs: TabData[] = useMemo(
    () => [
      {
        title: "¤",
        submenu: isAppleSpecialMenuActive
          ? [
              {
                title: "Defragment Reality",
                action: () => runSpecialAction("defragment-reality"),
              },
              {
                title: "Increase Creativity",
                action: () => runSpecialAction("increase-creativity"),
              },
              {
                title: "Reboot Universe",
                action: () => runSpecialAction("reboot-universe"),
              },
              {
                title: "Calibrate Inspiration",
                action: () => runSpecialAction("calibrate-inspiration"),
              },
            ]
          : [
              {
                title: "About This Macintosh...",
                action: () =>
                  openPortfolioWindow(
                    "aboutThisMacintosh",
                    "About This Macintosh",
                  ),
              },
            
          
              null,
              {
                title: "Chooser",
                action: () => openPortfolioWindow("chooser"),
              },
              {
                title: "Puzzle",
                action: () => openPortfolioWindow("puzzle"),
              },
              {
                title: "Scrapbook",
                action: () => openPortfolioWindow("scrapbook"),
              },
              null,
              ...studioApps.map((app) => ({
                title: app.name,
                action: () => openPortfolioWindow(app.id),
              })),
              {
                title: "Finder Heights",
                action: () => openPortfolioWindow("finderHeights"),
              },
              null,
              {
                title: "Icon Painter",
                action: () => openPortfolioWindow("iconPainter"),
              },
              {
                title: "Dither Studio",
                action: () => openPortfolioWindow("ditherStudio"),
              },
              {
                title: "Dither Camera",
                action: () => openPortfolioWindow("ditherCamera"),
              },
              {
                title: "Model Viewer",
                action: () => openPortfolioWindow("modelViewer"),
              },
              {
                title: "Badge Generator",
                action: () => openPortfolioWindow("badgeGenerator"),
              },
              {
                title: "Audio Player",
                action: () => openPortfolioWindow("audioPlayer"),
              },
              {
                title: "Video Player",
                action: () => openPortfolioWindow("videoPlayer"),
              },
              {
                title: "Space Invaders",
                action: () => openPortfolioWindow("spaceInvaders"),
              },
              {
                title: "Assistant",
                action: () => openPortfolioWindow("portfolioAssistant"),
              },
              {
                title: "Terminal",
                action: () => openPortfolioWindow("terminal"),
              },
              {
                title: "MacWeb",
                action: () => openPortfolioWindow("macWeb"),
              },
              {
                title: "ResEdit",
                action: () => openPortfolioWindow("resEdit"),
              },
              null,
              {
                title: "Fullscreen",
                action: () => void toggleFullscreen(),
                checked: isFullscreen,
              },
              {
                title: "Sound",
                action: () => openPortfolioWindow("sound"),
              },
              null,
              {
                title: "Shut Down...",
                action: () => openDialog("shut-down"),
              },
            ],
      },
      {
        title: "File",
        mobileHidden: !onInsertDisk && !fileMenuOverrides && !isCvFocused,
        submenu: fileMenuOverrides
          ? [
              ...(onInsertDisk ? [...diskCommands, null] : []),
              ...fileMenuOverrides,
            ]
          : [
              ...(onInsertDisk ? [...diskCommands, null] : []),
              ...(isCvFocused
                ? [
                    {
                      title: "Print...",
                      action: () => openDialog("print"),
                    },
                    null,
                  ]
                : []),
              {
                title: "Make Alias",
                action: handleMakeAlias,
                disabled: !canMakeAlias,
              },
              null,
              {
                title: "Open About",
                action: () => openPortfolioWindow("about", "About Me"),
              },
              {
                title: "Open Projects",
                action: () => openPortfolioWindow("projects", "Projects"),
              },
              {
                title: "Project Cinema",
                action: () => openFinderView("/finder-heights?show=" + portfolio.projects[0].id),
              },
              {
                title: "Open Education",
                action: () => openPortfolioWindow("education", "Education"),
              },
              {
                title: "Open Contact",
                action: () => openPortfolioWindow("contact", "Contact"),
              },
            ],
      },
      {
        title: "Edit",
        mobileHidden: true,
        submenu: editMenuOverrides || undefined,
      },
      ...customTabs.map((tab, index) => ({
        ...tab,
        mobileHidden: index > 0,
      })),
      {
        title: "Window",
        mobileHidden: true,
        submenu: [
          {
            title: "Close Window",
            action: closeFocusedWindowAnimated,
            disabled: !focusedWindowId,
          },
          {
            title: "Close All",
            action: () => {
              cancelPendingOpens();
              closeAllWindows();
            },
            disabled: !hasWindows,
          },
          ...(windowIds.length > 0
            ? [
                null,
                ...windowIds.map((id) => ({
                  title: windows[id]?.title || "Window",
                  action: () => focusWindow(id),
                  checked: focusedWindowId === id,
                })),
              ]
            : []),
        ],
      },
      {
        title: "Special",
        mobileHidden: true,
        submenu: [
          {
            title: "Empty Trash",
            disabled: trashCount === 0,
            action: () => {
              emptyTrash();
              soundManager.playTrashEmptySound();
            },
          },
          {
            title: "Sound Enabled",
            action: toggleSound,
            checked: soundEnabled,
          },
          null,
          ...(isDesktopMode
            ? [
                {
                  title: "Restart Finder",
                  action: () => {
                    cancelPendingOpens();
                    resetLayout();
                    resetWindows();
                  },
                },
                {
                  title: "Clean Up Icons",
                  action: () => cleanUpChildren(cleanUpTarget),
                },
              ]
            : []),
          ...(canRevealLastDisk
            ? [
                {
                  title: "Reveal Last Disk",
                  action: revealLastDiskFromSpecial,
                },
              ]
            : []),
        ],
      },
    ],
    [
      canRevealLastDisk,
      cleanUpChildren,
      cleanUpTarget,
      closeAllWindows,
      cancelPendingOpens,
      closeFocusedWindowAnimated,
      focusedWindowId,
      hasWindows,
      isAppleSpecialMenuActive,
      isDesktopMode,
      openPortfolioWindow,
      revealLastDiskFromSpecial,
      resetLayout,
      resetWindows,
      runSpecialAction,
      fileMenuOverrides,
      onInsertDisk,
      diskCommands,
      editMenuOverrides,
      customTabs,
      windowIds,
      windows,
      focusWindow,
      soundEnabled,
      toggleSound,
      openDialog,
      isCvFocused,
      emptyTrash,
      trashCount,
      isFullscreen,
      toggleFullscreen,
      canMakeAlias,
      handleMakeAlias,
    ],
  );

  const handleSubmenuItemClick = useCallback((action: () => void) => {
    action();
    setActiveMenuIndex(null);
    setIsMousePressed(false);
    setIsAppleSpecialMenuActive(false);
  }, []);

  const handleMouseOver = useCallback(
    (event: MouseEvent | PointerEvent) => {
      if (!isMousePressed || event.buttons !== 1) return;

      const target = event.target as Node;
      const hoveredTabIndex = tabRefs.current.findIndex(
        (tab) => tab && tab.contains(target),
      );

      if (
        hoveredTabIndex !== -1 &&
        hoveredTabIndex !== activeMenuIndex &&
        tabs[hoveredTabIndex]?.submenu && !tabs[hoveredTabIndex].isTitleTab
      ) {
        tabRefs.current[hoveredTabIndex]?.querySelector("button")?.focus({ preventScroll: true });
        setIsAppleSpecialMenuActive(hoveredTabIndex === 0 && isShiftHeld);
        setActiveMenuIndex(hoveredTabIndex);
      }
    },
    [isMousePressed, activeMenuIndex, isShiftHeld, tabs],
  );

  const handleGlobalPointerUp = useCallback(
    (event: MouseEvent | PointerEvent) => {
      const target = event.target as Node;
      const clickedOnSubmenu = submenuRef.current?.contains(target);
      const clickedOnTabTitle = tabRefs.current.some((tab) => {
        if (!tab) return false;
        return tab.firstElementChild?.contains(target);
      });
      const clickedOnHelpTitle =
        helpTabRef.current?.firstElementChild?.contains(target) ?? false;

      setIsMousePressed(false);
      if (clickedOnSubmenu || clickedOnTabTitle || clickedOnHelpTitle) return;
      setActiveMenuIndex(null);
      setIsAppleSpecialMenuActive(false);
    },
    [],
  );

  useEffect(() => {
    document.addEventListener("mouseover", handleMouseOver);
    document.addEventListener("pointermove", handleMouseOver);
    document.addEventListener("mouseup", handleGlobalPointerUp);
    document.addEventListener("pointerup", handleGlobalPointerUp);

    return () => {
      document.removeEventListener("mouseover", handleMouseOver);
      document.removeEventListener("pointermove", handleMouseOver);
      document.removeEventListener("mouseup", handleGlobalPointerUp);
      document.removeEventListener("pointerup", handleGlobalPointerUp);
    };
  }, [handleMouseOver, handleGlobalPointerUp]);

  useEffect(() => {
    if (activeMenuIndex !== 0) return;

    setIsAppleSpecialMenuActive(isShiftHeld);
  }, [activeMenuIndex, isShiftHeld]);

  useEffect(() => {
    if (isAppleSpecialMenuActive) {
      markFound("special-menu");
    }
  }, [isAppleSpecialMenuActive, markFound]);

  const handlePointerDownOnTab = (
    event: ReactPointerEvent<HTMLButtonElement>,
    index: number | "help",
  ) => {
    if (event.button !== 0 || !event.isPrimary) return;
    event.preventDefault();
    event.currentTarget.focus({ preventScroll: true });
    const opening = activeMenuIndex !== index;
    setIsAppleSpecialMenuActive(opening && index === 0 && isShiftHeld);
    setIsMousePressed(opening && event.pointerType === "mouse" && !isMobilePointerMode());
    setActiveMenuIndex(opening ? index : null);
  };

  const setTabRef = useCallback(
    (index: number) => (el: HTMLDivElement | null) => {
      tabRefs.current[index] = el;
    },
    [],
  );

  const setSubmenuRef = useCallback((el: HTMLDivElement | null) => {
    submenuRef.current = el;
    if (!el || !barRef.current) return;
    const bar = barRef.current.getBoundingClientRect();
    const menu = el.getBoundingClientRect();
    const left = Math.max(bar.left, Math.min(menu.left, bar.right - menu.width));
    if (left !== menu.left) el.style.translate = (left - menu.left) + "px";
    if (!focusOnOpen.current) return;
    const commands = el.querySelectorAll<HTMLButtonElement>("button:enabled");
    commands[focusOnOpen.current === "last" ? commands.length - 1 : 0]?.focus();
    focusOnOpen.current = null;
  }, []);

  const onMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>, index: number | "help") => {
    const trigger = event.currentTarget.firstElementChild as HTMLButtonElement;
    const expanded = activeMenuIndex === index;
    if (expanded && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
      event.stopPropagation();
      return;
    }
    if (event.key === "Escape" && expanded) {
      event.preventDefault();
      event.stopPropagation();
      setActiveMenuIndex(null);
      trigger.focus();
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.stopPropagation();
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    event.stopPropagation();
    const down = event.key === "ArrowDown";
    if (!expanded) {
      focusOnOpen.current = down ? "first" : "last";
      setActiveMenuIndex(index);
      return;
    }
    const commands = Array.from(
      submenuRef.current?.querySelectorAll<HTMLButtonElement>("button:enabled") ?? [],
    );
    if (!commands.length) return;
    const current = commands.indexOf(event.target as HTMLButtonElement);
    const next = current === -1
      ? (down ? 0 : commands.length - 1)
      : (current + (down ? 1 : -1) + commands.length) % commands.length;
    commands[next]?.focus();
  };

  const toggleFromKeyboard = (index: number | "help") => {
    const closing = activeMenuIndex === index;
    focusOnOpen.current = closing ? null : "first";
    setActiveMenuIndex(closing ? null : index);
  };

  return (
    <div ref={barRef} className={s.topbar}>
      {activeMenuIndex !== null && (
        <div
          aria-hidden
          className={s.menuBackdrop}
          onPointerDown={(event) => {
            event.preventDefault();
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
        />
      )}
      {tabs.map((tab, index) => {
        const submenu = tab.submenu;
        if (!submenu) return null;
        const hasSubmenu = submenu.length > 0;
        if (!hasSubmenu) return null;

        return (
          <div
            key={index}
            className={clsx(s.tab, { [s.mobileHidden]: tab.mobileHidden })}
            ref={setTabRef(index)}
            onMouseDown={keepMenuFocus}
            onKeyDown={(event) => onMenuKeyDown(event, index)}
            onBlur={(event) => {
              if (activeMenuIndex === index && !event.currentTarget.contains(event.relatedTarget)) {
                setActiveMenuIndex(null);
              }
            }}
          >
            <button
              type="button"
              disabled={tab.isTitleTab}
              aria-label={index === 0 ? "Apple menu" : undefined}
              aria-expanded={activeMenuIndex === index}
              onClick={(event) => {
                if (event.detail === 0) toggleFromKeyboard(index);
              }}
              className={clsx(s.tabTitle, {
                [s.active]: activeMenuIndex === index && !tab.isTitleTab,
                [s.titleTab]: tab.isTitleTab,
              })}
              onPointerDown={(event) => {
                if (tab.isTitleTab) return;
                handlePointerDownOnTab(event, index);
              }}
            >
              {tab.title}
            </button>
            {hasSubmenu && activeMenuIndex === index && (
              <Submenu
                items={submenu}
                onItemClick={handleSubmenuItemClick}
                setRef={setSubmenuRef}
              />
            )}
          </div>
        );
      })}
      <div className={s.status}>
        <div className={s.mobileHidden}>
          <button
            className={s.soundToggle}
            onClick={toggleSound}
            title={soundEnabled ? "Mute Sound" : "Unmute Sound"}
            aria-label={soundEnabled ? "Mute Sound" : "Unmute Sound"}
          >
            <SpeakerIcon enabled={soundEnabled} />
          </button>
        </div>
        <div
          className={clsx(s.tab, s.mobileHidden)}
          ref={helpTabRef}
          onMouseDown={keepMenuFocus}
          onKeyDown={(event) => onMenuKeyDown(event, "help")}
          onBlur={(event) => {
            if (activeMenuIndex === "help" && !event.currentTarget.contains(event.relatedTarget)) {
              setActiveMenuIndex(null);
            }
          }}
        >
          <button
            type="button"
            className={clsx(s.helpToggle, {
              [s.active]: activeMenuIndex === "help",
            })}
            onPointerDown={(event) => handlePointerDownOnTab(event, "help")}
            onClick={(event) => {
              if (event.detail === 0) toggleFromKeyboard("help");
            }}
            title="Help"
            aria-label="Help"
            aria-expanded={activeMenuIndex === "help"}
            aria-haspopup="menu"
          >
            <HelpSvg />
          </button>
          {activeMenuIndex === "help" && (
            <Submenu
              items={[
                {
                  title: "Welcome…",
                  action: () => openPortfolioWindow("welcome"),
                },
                {
                  title: "Show Balloons",
                  action: toggleBalloons,
                  checked: balloonsEnabled,
                },
              ]}
              onItemClick={handleSubmenuItemClick}
              setRef={setSubmenuRef}
              align="end"
            />
          )}
        </div>
        <button
          type="button"
          className={s.clock}
          onClick={handleClockClick}
          aria-label={showDate ? "Current date" : "Current time"}
        >
          {showDate ? formatDate() : clock}
        </button>
      </div>
    </div>
  );
}
