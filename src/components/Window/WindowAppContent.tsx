import { lazy, memo, Suspense, useState } from "react";

import { useWindowOpenAnimation } from "../WindowOpenAnimation";
import { getFileSystemItemIdFromPath } from "../../utils/routing";
import type { AppItem } from "../../store/useFileSystem";
import s from "./Window.module.scss";
import { lazyWithPreload } from "../../utils/lazyWithPreload";

// eslint-disable-next-line react-refresh/only-export-components
export const preloadedApps = {
  IconPainter: lazyWithPreload(() =>
    import("../IconPainter").then((module) => ({
      default: module.IconPainter,
    })),
  ),
  DitherStudio: lazyWithPreload(() =>
    import("../DitherStudio").then((module) => ({
      default: module.DitherStudio,
    })),
  ),
  ModelViewerApp: lazyWithPreload(() =>
    import("../ModelViewerApp").then((module) => ({
      default: module.ModelViewerApp,
    })),
  ),
  BadgeGenerator: lazyWithPreload(() =>
    import("../BadgeGenerator").then((module) => ({
      default: module.BadgeGenerator,
    })),
  ),
  AudioPlayer: lazyWithPreload(() =>
    import("../AudioPlayer").then((module) => ({
      default: module.AudioPlayer,
    })),
  ),
  VideoPlayer: lazyWithPreload(() =>
    import("../VideoPlayer").then((module) => ({
      default: module.VideoPlayer,
    })),
  ),
  SpaceInvaders: lazyWithPreload(() =>
    import("../SpaceInvaders").then((module) => ({
      default: module.SpaceInvaders,
    })),
  ),
  PortfolioAssistant: lazyWithPreload(() =>
    import("../PortfolioAssistant").then((module) => ({
      default: module.PortfolioAssistant,
    })),
  ),
  HyperCardStack: lazyWithPreload(() =>
    import("../../features/easter-eggs/components/HyperCardStack").then(
      (module) => ({
        default: module.HyperCardStack,
      }),
    ),
  ),
  ImageViewer: lazyWithPreload(() =>
    import("../ImageViewer").then((module) => ({
      default: module.ImageViewer,
    })),
  ),
  SimpleVideoPlayer: lazyWithPreload(() =>
    import("../SimpleVideoPlayer").then((module) => ({
      default: module.SimpleVideoPlayer,
    })),
  ),
  Terminal: lazyWithPreload(() =>
    import("../Terminal").then((module) => ({
      default: module.Terminal,
    })),
  ),
  DitherCamera: lazyWithPreload(() =>
    import("../DitherCamera").then((module) => ({
      default: module.DitherCamera,
    })),
  ),
  Chooser: lazyWithPreload(() =>
    import("../Chooser").then((module) => ({
      default: module.Chooser,
    })),
  ),
  Puzzle: lazyWithPreload(() =>
    import("../Puzzle").then((module) => ({
      default: module.Puzzle,
    })),
  ),
  Scrapbook: lazyWithPreload(() =>
    import("../Scrapbook").then((module) => ({
      default: module.Scrapbook,
    })),
  ),
  SoundControlPanel: lazyWithPreload(() =>
    import("../SoundControlPanel").then((module) => ({
      default: module.SoundControlPanel,
    })),
  ),
  MacWeb: lazyWithPreload(() =>
    import("../MacWeb").then((module) => ({
      default: module.MacWeb,
    })),
  ),
  ResEdit: lazyWithPreload(() =>
    import("../ResEdit").then((module) => ({
      default: module.ResEdit,
    })),
  ),
};

function AppUnavailable() {
  return (
    <div role="alert" className={s.contentText}>
      <p>This application could not load. Check your connection before reloading the desktop.</p>
      <button type="button" onClick={() => location.reload()}>Reload desktop</button>
    </div>
  );
}

const FinderHeights = lazy(() =>
  import("../FinderHeights/FinderHeightsWindow").catch(() => ({ default: AppUnavailable })),
);

const PrintLab = lazy(() =>
  import("../PrintLab/PrintLab").catch(() => ({ default: AppUnavailable })),
);
const Clockwork = lazy(() =>
  import("../Clockwork/Clockwork").catch(() => ({ default: AppUnavailable })),
);

const BadgeSharePage = lazy(() =>
  import("../BadgeSharePage").then(({ BadgeSharePage }) => ({ default: BadgeSharePage }))
    .catch(() => ({ default: AppUnavailable })),
);
const HapticsTester = lazy(() =>
  import("../HapticsTester/HapticsTester").then(({ HapticsTester }) => ({ default: HapticsTester }))
    .catch(() => ({ default: AppUnavailable })),
);

const routedApps = {
  "print-lab": PrintLab,
  clockwork: Clockwork,
  badge: BadgeSharePage,
  "haptics-tester": HapticsTester,
};

function RoutedWindow({ app, windowId, isActive }: Pick<WindowAppContentProps, "windowId" | "isActive"> & { app: keyof typeof routedApps }) {
  const { closeWindowAnimated } = useWindowOpenAnimation();
  const [initialSearch] = useState(() =>
    isActive && getFileSystemItemIdFromPath(location.pathname) === windowId ? location.search : "",
  );
  const Content = routedApps[app];
  return (
    <Suspense fallback={<div className={s.contentText}>Loading...</div>}>
      <Content initialSearch={initialSearch} windowId={windowId} isActive={isActive}
        onClose={() => closeWindowAnimated(windowId)} />
    </Suspense>
  );
}

interface WindowAppContentProps {
  app: AppItem["app"];
  isActive: boolean;
  savedIconId?: string;
  title: string;
  windowId: string;
  fileUrl?: string;
  fileId?: string;
}

export const WindowAppContent = memo(function WindowAppContent({
  app,
  isActive,
  savedIconId,
  title,
  windowId,
  fileUrl,
  fileId,
}: WindowAppContentProps) {
  const IconPainter = preloadedApps.IconPainter.getLoaded() || preloadedApps.IconPainter.Component;
  const DitherStudio = preloadedApps.DitherStudio.getLoaded() || preloadedApps.DitherStudio.Component;
  const ModelViewerApp = preloadedApps.ModelViewerApp.getLoaded() || preloadedApps.ModelViewerApp.Component;
  const BadgeGenerator = preloadedApps.BadgeGenerator.getLoaded() || preloadedApps.BadgeGenerator.Component;
  const AudioPlayer = preloadedApps.AudioPlayer.getLoaded() || preloadedApps.AudioPlayer.Component;
  const VideoPlayer = preloadedApps.VideoPlayer.getLoaded() || preloadedApps.VideoPlayer.Component;
  const SpaceInvaders = preloadedApps.SpaceInvaders.getLoaded() || preloadedApps.SpaceInvaders.Component;
  const PortfolioAssistant = preloadedApps.PortfolioAssistant.getLoaded() || preloadedApps.PortfolioAssistant.Component;
  const HyperCardStack = preloadedApps.HyperCardStack.getLoaded() || preloadedApps.HyperCardStack.Component;
  const ImageViewer = preloadedApps.ImageViewer.getLoaded() || preloadedApps.ImageViewer.Component;
  const SimpleVideoPlayer = preloadedApps.SimpleVideoPlayer.getLoaded() || preloadedApps.SimpleVideoPlayer.Component;
  const Terminal = preloadedApps.Terminal.getLoaded() || preloadedApps.Terminal.Component;
  const DitherCamera = preloadedApps.DitherCamera.getLoaded() || preloadedApps.DitherCamera.Component;
  const Chooser = preloadedApps.Chooser.getLoaded() || preloadedApps.Chooser.Component;
  const Puzzle = preloadedApps.Puzzle.getLoaded() || preloadedApps.Puzzle.Component;
  const Scrapbook = preloadedApps.Scrapbook.getLoaded() || preloadedApps.Scrapbook.Component;
  const SoundControlPanel = preloadedApps.SoundControlPanel.getLoaded() || preloadedApps.SoundControlPanel.Component;
  const MacWeb = preloadedApps.MacWeb.getLoaded() || preloadedApps.MacWeb.Component;
  const ResEdit = preloadedApps.ResEdit.getLoaded() || preloadedApps.ResEdit.Component;

  return (
    <Suspense fallback={<div className={s.contentText}>Loading...</div>}>
      {app === "icon-painter" && (
        <IconPainter
          savedIconId={savedIconId}
          savedIconName={title}
          windowId={windowId}
        />
      )}
      {app in routedApps && (
        <RoutedWindow app={app as keyof typeof routedApps} windowId={windowId} isActive={isActive} />
      )}
      {app === "finder-heights" && (
        <FinderHeights windowId={windowId} isActive={isActive} />
      )}
      {app === "dither-studio" && <DitherStudio windowId={windowId} />}
      {app === "model-viewer" && (
        <ModelViewerApp isActive={isActive} windowId={windowId} />
      )}
      {app === "badge-generator" && <BadgeGenerator windowId={windowId} />}
      {app === "audio-player" && (
        <AudioPlayer windowId={windowId} fileUrl={fileUrl} />
      )}
      {app === "video-player" && (
        <VideoPlayer
          windowId={windowId}
          fileUrl={fileUrl}
          isActive={isActive}
        />
      )}
      {app === "space-invaders" && (
        <SpaceInvaders windowId={windowId} isActive={isActive} />
      )}
      {app === "portfolio-assistant" && (
        <PortfolioAssistant windowId={windowId} />
      )}
      {app === "hypercard-stack" && <HyperCardStack windowId={windowId} />}
      {app === "image-viewer" && (
        <ImageViewer windowId={windowId} fileUrl={fileUrl} fileId={fileId} />
      )}
      {app === "video-viewer" && (
        <SimpleVideoPlayer
          windowId={windowId}
          fileUrl={fileUrl}
          isActive={isActive}
        />
      )}
      {app === "terminal" && <Terminal windowId={windowId} />}
      {app === "dither-camera" && (
        <DitherCamera windowId={windowId} isActive={isActive} />
      )}
      {app === "chooser" && <Chooser />}
      {app === "puzzle" && <Puzzle />}
      {app === "scrapbook" && <Scrapbook windowId={windowId} />}
      {app === "sound" && <SoundControlPanel />}
      {app === "macweb" && <MacWeb isActive={isActive} />}
      {app === "resedit" && <ResEdit />}
    </Suspense>
  );
});
