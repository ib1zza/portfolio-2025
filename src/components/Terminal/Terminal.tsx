import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useFocusedAppMenu } from "../../hooks/useFocusedAppMenu";

import { useFileSystem, type DocumentBlock } from "../../store/useFileSystem";
import { openFinderLink } from "../../store/fileSystem/studioApps";
import {
  getItemWindowOpenConfig,
  resolveFileSystemItem,
} from "../../store/fileSystem/resolveItem";
import { useWindowManager } from "../../store/useWindowManager";
import { useHaptics } from "../../hooks/useHaptics";
import { useEasterEggs } from "../../features/easter-eggs/EasterEggContext";
import { useEasterEggProgress } from "../../features/easter-eggs/useEasterEggProgress";
import s from "./Terminal.module.scss";

import type { TerminalProps, TerminalLine } from "./types";
import { SYSTEM_WELCOME } from "./constants";
import { useMatrixAnimation } from "./useMatrixAnimation";
import { getPathString, resolveFolderId } from "./fileSystemHelpers";
import { soundManager } from "../../utils/soundManager";

export const Terminal = memo(function Terminal({ windowId }: TerminalProps) {
  const fileSystemItems = useFileSystem((state) => state.items);
  const openWindow = useWindowManager((state) => state.openWindow);
  const haptics = useHaptics();
  const markFound = useEasterEggProgress((state) => state.markFound);
  const { requestExitExperience } = useEasterEggs();

  const [currentFolderId, setCurrentFolderId] = useState<string>("root");
  const [inputValue, setInputValue] = useState<string>("");
  const [selectionStart, setSelectionStart] = useState(0);
  const [isFocused, setIsFocused] = useState(true);

  const changeInputValue = useCallback((newValue: string) => {
    setInputValue(newValue);
    setSelectionStart(newValue.length);
  }, []);

  const [lines, setLines] = useState<TerminalLine[]>(SYSTEM_WELCOME);
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  const [isAnimating, setIsAnimating] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Matrix canvas animation loop
  useMatrixAnimation(canvasRef, containerRef, isAnimating);

  useEffect(() => {
    if (isAnimating) {
      inputRef.current?.focus();
    }
  }, [isAnimating]);

  // Touching windowId to avoid unused warnings/errors
  useEffect(() => {
    if (windowId) {
      // debug or identifier check placeholder
    }
  }, [windowId]);

  // Scroll to bottom on lines change
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [lines]);

  // Focus input automatically on click anywhere in terminal
  const handleTerminalClick = useCallback(() => {
    inputRef.current?.focus();
  }, []);

  // Command handler
  const executeCommand = useCallback((rawInput: string) => {
    const cmdText = rawInput.trim();
    if (!cmdText) return;

    // Add command to log
    const promptPath = getPathString(currentFolderId, fileSystemItems);
    setLines((prev) => [...prev, { text: `macintosh:${promptPath} > ${cmdText}`, type: "input" }]);

    // Update history
    setHistory((prev) => {
      const next = [...prev, cmdText];
      setHistoryIndex(next.length);
      return next;
    });

    // Parse tokens
    const tokens = cmdText.split(/\s+/);
    const command = tokens[0].toLowerCase();
    const args = tokens.slice(1);

    const printOutput = (text: string, type: TerminalLine["type"] = "output") => {
      setLines((prev) => [...prev, { text, type }]);
    };

    switch (command) {
      case "help":
      case "?":
        printOutput("Available commands:", "system");
        printOutput("  help, ?             - Show this help message");
        printOutput("  about               - Display system information");
        printOutput("  pwd                 - Print working directory");
        printOutput("  ls                  - List directory contents");
        printOutput("  cd <dir>            - Change working directory");
        printOutput("  cat <file>          - Display contents of a text file");
        printOutput("  open <item>         - Open file, folder, or application in GUI");
        printOutput("  echo <text>         - Print text to console");
        printOutput("  clear, cls          - Clear screen");
        printOutput("  exit, logout        - Disconnect session and step away from desktop");
        break;

      case "about":
        printOutput("--- System Info ---", "system");
        printOutput("OS: Macintosh System 7.5.3");
        printOutput("Processor: Motorola MC68040 @ 33 MHz");
        printOutput("RAM: 8,192 KB (7,640 KB Free)");
        printOutput("Display: 640x480, 1-bit Monochrome");
        printOutput("Storage: Macintosh HD (80 MB SCSI)");
        printOutput("-------------------", "system");
        printOutput("Built with React 19, Zustand, Framer Motion.");
        break;

      case "pwd":
        printOutput(getPathString(currentFolderId, fileSystemItems));
        break;

      case "ls": {
        const folder = fileSystemItems[currentFolderId];
        if (!folder || (folder.type !== "folder" && folder.type !== "system")) {
          printOutput("ls: current directory not readable", "error");
          break;
        }

        if (folder.children.length === 0) {
          printOutput("(empty directory)", "system");
          break;
        }

        const children = folder.children
          .map((childId) => fileSystemItems[childId])
          .filter(Boolean);

        const maxNameLen = Math.max(...children.map((item) => item.name.length));
        const padLen = Math.max(maxNameLen + 2, 20);

        children.forEach((item) => {
          let typeLabel = "[UNK]";
          if (item.type === "folder" || item.type === "system") typeLabel = "[DIR]";
          else if (item.type === "file") typeLabel = "[TXT]";
          else if (item.type === "app") typeLabel = "[APP]";
          else if (item.type === "alias") typeLabel = "[ALS]";
          else if (item.type === "link") typeLabel = "[LNK]";

          printOutput(`${item.name.padEnd(padLen, " ")}${typeLabel}`);
        });
        break;
      }

      case "cd": {
        if (args.length === 0) {
          setCurrentFolderId("root");
          break;
        }

        const dirName = args.join(" ");
        const resolvedId = resolveFolderId(dirName, currentFolderId, fileSystemItems);
        if (resolvedId) {
          setCurrentFolderId(resolvedId);
        } else {
          printOutput(`cd: no such directory: ${dirName}`, "error");
        }
        break;
      }

      case "cat": {
        if (args.length === 0) {
          printOutput("cat: missing filename", "error");
          break;
        }

        const fileName = args.join(" ");
        const folder = fileSystemItems[currentFolderId];
        if (!folder || (folder.type !== "folder" && folder.type !== "system")) {
          printOutput("cat: read error", "error");
          break;
        }

        const childFile = folder.children
          .map((childId) => fileSystemItems[childId])
          .find((item) => item && item.type === "file" && item.name.toLowerCase() === fileName.toLowerCase());

        if (!childFile || childFile.type !== "file") {
          printOutput(`cat: file not found: ${fileName}`, "error");
          break;
        }

        // Print content
        if (typeof childFile.content === "string") {
          if (!childFile.content) {
            printOutput("(empty file)", "system");
          } else {
            childFile.content.split("\n").forEach((line) => printOutput(line));
          }
        } else if (Array.isArray(childFile.content)) {
          // Render DocumentBlock[] structures nicely
          childFile.content.forEach((block: DocumentBlock) => {
            switch (block.type) {
              case "title":
                printOutput(`*** ${block.text.toUpperCase()} ***`, "system");
                break;
              case "heading":
                printOutput(`\n--- ${block.text} ---`, "system");
                break;
              case "paragraph":
                printOutput(block.text);
                break;
              case "meta":
                printOutput(`${block.label}: ${block.value}`);
                break;
              case "list":
                block.items.forEach((li) => printOutput(` * ${li}`));
                break;
              case "links":
                block.items.forEach((link) => printOutput(` [Link] ${link.label}: ${link.href}`, "success"));
                break;
              case "projectModel":
                printOutput(` [3D Model Reference: ${block.model.label} (${block.model.kind})]`, "system");
                break;
              case "image":
                printOutput(` [Image Reference: ${block.alt}]`, "system");
                break;
              default:
                break;
            }
          });
        }
        break;
      }

      case "open": {
        if (args.length === 0) {
          printOutput("open: missing item name", "error");
          break;
        }

        const itemName = args.join(" ");
        const folder = fileSystemItems[currentFolderId];
        if (!folder || (folder.type !== "folder" && folder.type !== "system")) {
          printOutput("open: read error", "error");
          break;
        }

        const child = folder.children
          .map((childId) => fileSystemItems[childId])
          .find((item) => item && item.name.toLowerCase() === itemName.toLowerCase());

        if (!child) {
          printOutput(`open: item not found: ${itemName}`, "error");
          break;
        }

        const resolved = resolveFileSystemItem(fileSystemItems, child);
        if (resolved.type === "link") {
          openFinderLink(resolved);
          break;
        }
        const { preferredSize, windowOptions } = getItemWindowOpenConfig(resolved);

        openWindow(
          resolved.id,
          resolved.name,
          resolved.parentId,
          undefined,
          preferredSize,
          undefined,
          windowOptions,
        );
        printOutput(`Opening ${resolved.name}...`, "success");
        break;
      }

      case "matrix": {
        markFound("terminal-matrix");
        haptics.easterEgg("bootSequence");
        setIsAnimating(true);
        break;
      }

      case "echo":
        printOutput(args.join(" "));
        break;

      case "clear":
      case "cls":
        setLines([]);
        break;

      case "exit":
      case "logout": {
        const activated = requestExitExperience((message) => {
          printOutput(message, "system");
        });

        if (!activated) {
          printOutput("logout: 3D session is available on desktop only", "system");
        }
        break;
      }

      default:
        printOutput(`shell: command not found: ${command}`, "error");
        break;
    }
  }, [
    currentFolderId,
    fileSystemItems,
    openWindow,
    haptics,
    markFound,
    requestExitExperience,
  ]);

  const commandsMenu = useMemo(
    () => [
      {
        title: "Commands",
        submenu: [
          { title: "Clear", action: () => executeCommand("clear") },
        ],
      },
    ],
    [executeCommand],
  );

  useFocusedAppMenu(windowId, commandsMenu);

  // Key handlers
  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Tab") {
      e.preventDefault();

      const val = inputValue.trimStart();
      if (!val) return;

      const lastSpaceIndex = val.lastIndexOf(" ");
      if (lastSpaceIndex === -1) {
        // Autocomplete command
        const partialCmd = val.toLowerCase();
        const candidates = ["help", "about", "pwd", "ls", "cd", "cat", "open", "matrix", "echo", "clear", "cls", "exit", "logout"];
        const matches = candidates.filter((c) => c.startsWith(partialCmd));

        if (matches.length > 0) {
          changeInputValue(matches[0] + " ");
        }
      } else {
        // Autocomplete file/folder/app name in the current directory
        const commandPart = val.substring(0, lastSpaceIndex + 1);
        const partialName = val.substring(lastSpaceIndex + 1).toLowerCase();

        const folder = fileSystemItems[currentFolderId];
        if (folder && (folder.type === "folder" || folder.type === "system")) {
          const childNames = folder.children
            .map((id) => fileSystemItems[id]?.name)
            .filter((name): name is string => Boolean(name));

          const matches = childNames.filter((name) =>
            name.toLowerCase().startsWith(partialName)
          );

          if (matches.length > 0) {
            changeInputValue(commandPart + matches[0]);
          }
        }
      }
    } else if (e.key === "Enter") {
      executeCommand(inputValue);
      changeInputValue("");
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (history.length === 0) return;

      const prevIndex = historyIndex - 1;
      if (prevIndex >= 0) {
        setHistoryIndex(prevIndex);
        changeInputValue(history[prevIndex]);
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      const nextIndex = historyIndex + 1;
      if (nextIndex < history.length) {
        setHistoryIndex(nextIndex);
        changeInputValue(history[nextIndex]);
      } else {
        setHistoryIndex(history.length);
        changeInputValue("");
      }
    }
  }, [executeCommand, history, historyIndex, inputValue, currentFolderId, fileSystemItems, changeInputValue]);

  // Initial focus
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  if (isAnimating) {
    return (
      <div
        ref={containerRef}
        className={`${s.terminalContainer} ${s.animationActive}`}
        onClick={handleTerminalClick}
        data-scroll-container="true"
      >
        <canvas ref={canvasRef} className={s.animationCanvas} />
        <input
          ref={inputRef}
          type="text"
          className={s.promptInputHidden}
          value=""
          onChange={() => { }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              setIsAnimating(false);
              setLines((prev) => [...prev, { text: "Wake up, Neo... You have escaped the Matrix.", type: "system" }]);
            }
          }}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          style={{ position: "absolute", opacity: 0, pointerEvents: "none" }}
        />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={s.terminalContainer}
      onClick={handleTerminalClick}
      data-scroll-container="true"
    >
      <div className={s.outputContent}>
        {lines.map((line, idx) => (
          <div
            key={idx}
            className={`${s.line} ${line.type === "input"
              ? s.lineInput
              : line.type === "error"
                ? s.lineError
                : line.type === "success"
                  ? s.lineSuccess
                  : line.type === "system"
                    ? s.lineSystem
                    : s.lineOutput
              }`}
          >
            {line.text}
          </div>
        ))}
        <div className={s.promptRow}>
          <span className={s.promptLabel}>macintosh:{getPathString(currentFolderId, fileSystemItems)} &gt;</span>
          <div className={s.promptInputWrapper}>
            <div className={s.promptRepresentation}>
              <span>{inputValue.slice(0, selectionStart)}</span>
              <span className={`${s.cursorBlock} ${isFocused ? s.focused : ""}`}>
                {inputValue[selectionStart] || "\u00A0"}
              </span>
              <span>{inputValue.slice(selectionStart + 1)}</span>
            </div>
            <input
              ref={inputRef}
              type="text"
              className={s.promptInput}
              value={inputValue}
              onChange={(e) => {
                const val = e.target.value.replace(/[^\x20-\x7E]/g, "");
                if (val.length > inputValue.length) {
                  soundManager.playKeyboardClick();
                }
                setInputValue(val);
                setSelectionStart(e.target.selectionStart ?? 0);
              }}
              onKeyDown={handleKeyDown}
              onSelect={(e) => setSelectionStart(e.currentTarget.selectionStart ?? 0)}
              onKeyUp={(e) => setSelectionStart(e.currentTarget.selectionStart ?? 0)}
              onClick={(e) => setSelectionStart(e.currentTarget.selectionStart ?? 0)}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
            />
          </div>
        </div>
      </div>
    </div>
  );
});
