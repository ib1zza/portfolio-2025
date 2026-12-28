import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { canUseMediaKey } from "../../utils/mediaKeys";
import { useFocusedAppMenu } from "../../hooks/useFocusedAppMenu";
import { useThreeDither } from "../../hooks/useThreeDither";
import { copyToScrapbook } from "../../features/scrapbook/useScrapbook";
import {
  createGeneratedFileId,
  useFileSystem,
} from "../../store/useFileSystem";
import { MacButton, PopupSelect } from "../UIKit";
import s from "./DitherCamera.module.scss";

type DitherMode = "bayer" | "floyd" | "dots" | "ascii";

const MODE_OPTIONS = [
  { value: "bayer", label: "Bayer" },
  { value: "floyd", label: "Floyd" },
  { value: "dots", label: "Halftone" },
  { value: "ascii", label: "ASCII" },
];

const RESOLUTION_OPTIONS = [
  { value: "256", label: "256" },
  { value: "320", label: "320" },
  { value: "480", label: "480" },
  { value: "640", label: "640" },
  { value: "720", label: "720" },
  { value: "1080", label: "1080" },
];

const MATRIX_OPTIONS = [
  { value: "2", label: "2x2" },
  { value: "4", label: "4x4" },
  { value: "8", label: "8x8" },
];

const STRIP_FRAMES = 4;
const STRIP_COUNTDOWN = 3;

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

const playShutterSound = () => {
  try {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(600, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(120, ctx.currentTime + 0.06);
    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.06);
  } catch {
    // Ignore audio errors if blocked or not supported
  }
};

const stitchStrip = async (frames: string[]) => {
  const images = await Promise.all(
    frames.map(
      (src) =>
        new Promise<HTMLImageElement>((resolve, reject) => {
          const image = new Image();
          image.onload = () => resolve(image);
          image.onerror = () => reject(new Error("Could not load strip frame"));
          image.src = src;
        }),
    ),
  );

  const width = images[0]?.naturalWidth || images[0]?.width || 480;
  const height =
    images[0]?.naturalHeight ||
    images[0]?.height ||
    Math.round((width * 3) / 4);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height * images.length;
  const ctx = canvas.getContext("2d");
  if (!ctx) return frames[0];

  ctx.imageSmoothingEnabled = false;
  images.forEach((image, index) => {
    ctx.drawImage(image, 0, index * height, width, height);
  });

  return canvas.toDataURL("image/png");
};

const nextVisitorName = () => {
  const year = new Date().getFullYear();
  const items = useFileSystem.getState().items;
  const existing = Object.values(items).filter(
    (item) => item.parentId === "contact" && item.name.startsWith(`visitor-${year}`),
  ).length;
  return existing === 0 ? `visitor-${year}.png` : `visitor-${year}-${existing + 1}.png`;
};

export const DitherCamera = memo(function DitherCamera({
  windowId,
  isActive = true,
}: {
  windowId?: string;
  isActive?: boolean;
}) {

  // Camera settings
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>("");
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [aspectRatio, setAspectRatio] = useState<number>(4 / 3);

  // Dither options
  const [ditherMode, setDitherMode] = useState<DitherMode>("bayer");
  const [resolution, setResolution] = useState("320");
  const [matrixSize, setMatrixSize] = useState<"2" | "4" | "8">("4");
  const [invert, setInvert] = useState(false);
  const [lastCapture, setLastCapture] = useState<{
    dataUrl: string;
    name: string;
  } | null>(null);
  const [countdown, setCountdown] = useState<{ frame: number; tick: number } | null>(null);
  const [isFlashing, setIsFlashing] = useState(false);
  const capturingStripRef = useRef(false);
  const addGeneratedFile = useFileSystem((state) => state.addGeneratedFile);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Palette handling
  const palette = invert ? ["#ffffff", "#000000"] : ["#000000", "#ffffff"];

  const [visible, setVisible] = useState(() => !document.hidden);
  const [actualDeviceId, setActualDeviceId] = useState("");
  const activating = useRef(false);
  const session = useRef(0);
  const active = isActive && visible;
  const canCapture = active && hasPermission === true && countdown === null;

  useEffect(() => {
    const syncVisibility = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", syncVisibility);
    syncVisibility();
    return () => document.removeEventListener("visibilitychange", syncVisibility);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    setHasPermission(null);
    setActualDeviceId("");
    setCountdown(null);
    setIsFlashing(false);
    capturingStripRef.current = false;
    if (!active || !video || document.hidden) return;

    const id = session.current;
    const valid = () => id === session.current && !document.hidden;
    let stream: MediaStream | null = null;
    const stop = () => {
      stream?.getTracks().forEach((track) => track.stop());
      stream = null;
      video.srcObject = null;
    };
    const dimensions = () => {
      if (valid() && video.videoHeight) setAspectRatio(video.videoWidth / video.videoHeight);
    };
    video.addEventListener("resize", dimensions);
    async function startCamera(source: HTMLVideoElement) {
      try {
        const feed = await navigator.mediaDevices.getUserMedia({
          video: selectedDeviceId ? { deviceId: { exact: selectedDeviceId } } : true,
        });
        if (!valid()) {
          feed.getTracks().forEach((track) => track.stop());
          return;
        }
        stream = feed;
        source.srcObject = feed;
        await source.play();
        if (!valid()) return;
        dimensions();
        setHasPermission(true);
        setActualDeviceId(feed.getVideoTracks()[0]?.getSettings().deviceId ?? "");
        const all = await navigator.mediaDevices.enumerateDevices().catch(() => []);
        if (valid()) setDevices(all.filter((device) => device.kind === "videoinput"));
      } catch (error) {
        if (!valid()) return;
        stop();
        setHasPermission(false);
        setErrorMsg(error instanceof Error ? error.message : "Could not access camera feed");
      }
    }
    queueMicrotask(() => {
      if (valid()) void startCamera(video);
    });
    return () => {
      session.current = id + 1;
      video.removeEventListener("resize", dimensions);
      stop();
    };
  }, [active, selectedDeviceId]);

  const isPaused = !active || hasPermission !== true;
  useThreeDither(
    canvasRef,
    videoRef,
    {
      mode: ditherMode,
      resolution: Number(resolution),
      palette,
      matrixSize: Number(matrixSize) as 2 | 4 | 8,
      preserveDrawingBuffer: true,
    },
    isPaused,
  );

  const handleDeviceChange = useCallback((val: string) => {
    setSelectedDeviceId(val);
  }, []);

  const handleInvertToggle = useCallback(() => {
    setInvert((prev) => !prev);
  }, []);

  const takeSnapshot = useCallback((): void => {
    const canvas = canvasRef.current;
    if (!canvas || !canCapture || document.hidden || capturingStripRef.current) return;

    playShutterSound();
    setIsFlashing(true);
    setTimeout(() => setIsFlashing(false), 200);

    const dataUrl = canvas.toDataURL("image/png");
    const name = `dither-capture-${Date.now()}.png`;
    setLastCapture({ dataUrl, name });
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = name;
    link.click();
  }, [canCapture]);

  const takeStrip = useCallback(async () => {
    if (capturingStripRef.current || !canCapture || document.hidden) return;
    const id = session.current;
    const cancelled = () => session.current !== id || document.hidden;
    capturingStripRef.current = true;
    const frames: string[] = [];

    try {
      for (let frame = 0; frame < STRIP_FRAMES; frame += 1) {
        for (let tick = STRIP_COUNTDOWN; tick >= 1; tick -= 1) {
          setCountdown({ frame, tick });
          await wait(1000);
          if (cancelled()) return;
        }
        setCountdown({ frame, tick: 0 });
        playShutterSound();
        setIsFlashing(true);

        // Ensure the latest webcam video frame is drawn onto the WebGL canvas before reading
        await new Promise((resolve) => {
          if (typeof requestAnimationFrame === "function") {
            requestAnimationFrame(resolve);
          } else {
            setTimeout(resolve, 16);
          }
        });

        if (cancelled()) return;
        const canvas = canvasRef.current;
        if (canvas) frames.push(canvas.toDataURL("image/png"));

        await wait(200);
        if (cancelled()) return;
        setIsFlashing(false);

        if (frame < STRIP_FRAMES - 1) {
          // Pause between shots so user sees the flash and has time to strike a new pose
          await wait(600);
          if (cancelled()) return;
        }
      }

      if (frames.length > 0) {
        const dataUrl = await stitchStrip(frames);
        if (cancelled()) return;
        const name = `photobooth-${Date.now()}.png`;
        setLastCapture({
          dataUrl,
          name,
        });
        const link = document.createElement("a");
        link.href = dataUrl;
        link.download = name;
        link.click();
      }
    } catch (err) {
      console.error("Error taking strip:", err);
    } finally {
      if (id === session.current) {
        capturingStripRef.current = false;
        setCountdown(null);
        setIsFlashing(false);
      }
    }
  }, [canCapture]);

  const saveToContact = useCallback(() => {
    if (!lastCapture) return;

    addGeneratedFile({
      id: createGeneratedFileId(),
      name: nextVisitorName(),
      parentId: "contact",
      fileUrl: lastCapture.dataUrl,
      openWithApp: "image-viewer",
      createdAt: Date.now(),
    });
  }, [addGeneratedFile, lastCapture]);

  const copyCaptureToScrapbook = useCallback(() => {
    if (!lastCapture) return;
    void copyToScrapbook(lastCapture.dataUrl, lastCapture.name);
  }, [lastCapture]);

  const cameraMenu = useMemo(
    () => [
      {
        title: "Camera",
        submenu: [
          { title: "Take Snapshot", action: takeSnapshot, disabled: !canCapture },
          {
            title: "Take Strip",
            action: (): void => {
              void takeStrip();
            },
            disabled: !canCapture,
          },
          {
            title: "Invert",
            action: handleInvertToggle,
            checked: invert,
          },
        ],
      },
    ],
    [canCapture, handleInvertToggle, invert, takeSnapshot, takeStrip],
  );

  const fileMenu = useMemo(
    () => [
      {
        title: "Save to Contact",
        action: saveToContact,
        disabled: !lastCapture,
      },
      {
        title: "Copy to Scrapbook",
        action: copyCaptureToScrapbook,
        disabled: !lastCapture,
      },
    ],
    [copyCaptureToScrapbook, lastCapture, saveToContact],
  );

  useFocusedAppMenu(windowId, cameraMenu, fileMenu);

  // Listen for volume buttons keydown on mobile (best-effort browser interception)
  useEffect(() => {
    if (!canCapture) return;
    const handleVolumeKey = (e: KeyboardEvent) => {
      if (e.repeat || !canUseMediaKey(e)) return;
      if (
        e.key === "VolumeUp" ||
        e.key === "VolumeDown" ||
        e.keyCode === 24 ||
        e.keyCode === 25 ||
        e.key === "AudioVolumeUp" ||
        e.key === "AudioVolumeDown"
      ) {
        e.preventDefault();
        takeSnapshot();
      }
    };

    window.addEventListener("keydown", handleVolumeKey);
    return () => {
      window.removeEventListener("keydown", handleVolumeKey);
    };
  }, [canCapture, takeSnapshot]);

  // Format device options for the dropdown selector
  const deviceOptions = devices.map((d, index) => ({
    value: d.deviceId,
    label: d.label || `Camera ${index + 1}`,
  }));

  return (
    <div
      className={s.ditherCamera}
      data-inactive={isActive ? undefined : ""}
      onPointerDownCapture={() => { activating.current = !isActive; }}
      onClickCapture={(event) => {
        if (event.detail > 0 && activating.current) {
          event.preventDefault();
          event.stopPropagation();
        }
        activating.current = false;
      }}
    >
      {/* Column 1: Video Preview Panel */}
      <div className={s.previewPanel}>
        <div className={s.previewContainer} style={{ aspectRatio: String(aspectRatio) }}>
          <canvas
            ref={canvasRef}
            className={`${s.canvas} ${hasPermission !== true ? s.hidden : ""}`}
          />
          {hasPermission !== true && (
            <div className={s.placeholder}>
              {!active ? (
                <span>Camera paused</span>
              ) : hasPermission === false ? (
                <>
                  <span>Camera Access Denied</span>
                  <span style={{ fontSize: "10px", opacity: 0.7 }}>{errorMsg}</span>
                </>
              ) : (
                <span>Requesting Camera Stream...</span>
              )}
            </div>
          )}
          {countdown !== null && (
            <div className={s.countdown} aria-live="assertive">
              <span className={s.countdownBadge}>
                {`Shot ${countdown.frame + 1} of ${STRIP_FRAMES}`}
              </span>
              <span className={s.countdownNumber}>
                {countdown.tick === 0 ? "•" : countdown.tick}
              </span>
            </div>
          )}
          {isFlashing && <div className={s.flash} />}
        </div>
        <div className={s.mobileAction}>
          <MacButton
            variant="default"
            onClick={takeSnapshot}
            disabled={!canCapture}
            style={{ width: "100%" }}
          >
            Take Photo
          </MacButton>
          <MacButton
            onClick={() => void takeStrip()}
            disabled={!canCapture}
            style={{ width: "100%", marginTop: "8px" }}
          >
            Take Strip
          </MacButton>
        </div>
      </div>

      {/* Column 2: Controls Panel */}
      <div className={s.controlPanel}>
        <div className={s.selects}>
          {deviceOptions.length > 1 && (
            <div className={s.row}>
              <PopupSelect
                label="Camera:"
                value={actualDeviceId || selectedDeviceId}
                options={deviceOptions}
                onChange={handleDeviceChange}
              />
            </div>
          )}

          <div className={s.row}>
            <PopupSelect
              label="Mode:"
              value={ditherMode}
              options={MODE_OPTIONS}
              onChange={(val) => setDitherMode(val as DitherMode)}
            />
          </div>

          <div className={s.row}>
            <PopupSelect
              label="Res:"
              value={resolution}
              options={RESOLUTION_OPTIONS}
              onChange={setResolution}
            />
          </div>

          {ditherMode === "bayer" && (
            <div className={s.row}>
              <PopupSelect
                label="Matrix:"
                value={matrixSize}
                options={MATRIX_OPTIONS}
                onChange={(val) => setMatrixSize(val as "2" | "4" | "8")}
              />
            </div>
          )}

          <div className={s.row} style={{ marginTop: "10px" }}>
            <MacButton
              variant="default"
              onClick={handleInvertToggle}
              style={{ width: "fit-content" }}
            >
              Invert Colors
            </MacButton>
          </div>
        </div>

        <div className={s.separator} />

        <div className={s.actions}>
          <MacButton
            variant="default"
            onClick={takeSnapshot}
            disabled={!canCapture}
          >
            Take Photo
          </MacButton>
          <MacButton
            onClick={() => void takeStrip()}
            disabled={!canCapture}
          >
            Take Strip
          </MacButton>
        </div>
      </div>

      {/* Hidden source stream video element */}
      <video ref={videoRef} className={s.videoHidden} autoPlay playsInline muted />
    </div>
  );
});
