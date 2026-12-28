import { memo } from "react";

import FinderHeightsSvg from "../../assets/icons/finder-heights.svg?react";
import WatchSvg from "../../assets/cursors/watch.svg?react";
import IconPainterSvg from "../../assets/icons/icon-painter.svg?react";
import DitherStudioSvg from "../../assets/icons/dither-studio.svg?react";
import ModelViewerSvg from "../../assets/icons/model-viewer.svg?react";
import BadgeGeneratorSvg from "../../assets/icons/badge-generator.svg?react";
import AudioPlayerSvg from "../../assets/icons/audio-player.svg?react";
import VideoPlayerSvg from "../../assets/icons/video-player.svg?react";
import SpaceInvadersSvg from "../../assets/icons/space-invaders.svg?react";
import PortfolioAssistantSvg from "../../assets/icons/portfolio-assistant.svg?react";
import TerminalSvg from "../../assets/icons/terminal.svg?react";
import DitherCameraSvg from "../../assets/icons/dither-camera.svg?react";
import MacWebSvg from "../../assets/icons/macweb.svg?react";
import ResEditSvg from "../../assets/icons/resedit.svg?react";
import PuzzleSvg from "../../assets/icons/puzzle.svg?react";
import ScrapbookSvg from "../../assets/icons/scrapbook.svg?react";
import ChooserSvg from "../../assets/icons/chooser.svg?react";
import { EmptyTrashIcon } from "./FinderIcons/EmptyTrashIcon";
import { TrashIcon } from "./FinderIcons/TrashIcon";
import { DiskIcon } from "./FinderIcons/DiskIcon";
import { FloppyDiskIcon } from "./FinderIcons/FloppyDiskIcon";
import { ClockworkIcon } from "./FinderIcons/ClockworkIcon";
import { PrintLabIcon } from "./FinderIcons/PrintLabIcon";
import { FileAudioIcon } from "./FinderIcons/FileAudioIcon";
import { FileVideoIcon } from "./FinderIcons/FileVideoIcon";
import { FileImageIcon } from "./FinderIcons/FileImageIcon";
import { FileIcon } from "./FinderIcons/FileIcon";
import { VkIcon } from "./FinderIcons/VkIcon";
import { TelegramIcon } from "./FinderIcons/TelegramIcon";
import { EmailIcon } from "./FinderIcons/EmailIcon";
import { GithubIcon } from "./FinderIcons/GithubIcon";
import { FolderIcon } from "./FinderIcons/FolderIcon";
import { SavedIcon } from "./FinderIcons/SavedIcon";

export type FinderIconType =
  | "folder"
  | "disk"
  | "disk-time-machine"
  | "file"
  | "file-audio"
  | "file-video"
  | "file-image"
  | "watch"
  | "app-printLab"
  | "app-clockwork"
  | "app-finderHeights"
  | "saved-icon"
  | "trash"
  | "trash-empty"
  | "vk"
  | "telegram"
  | "email"
  | "github"
  | "app"
  | "app-iconPainter"
  | "app-modelViewer"
  | "app-badgeGenerator"
  | "app-ditherStudio"
  | "app-audioPlayer"
  | "app-videoPlayer"
  | "app-spaceInvaders"
  | "app-portfolioAssistant"
  | "app-terminal"
  | "app-ditherCamera"
  | "app-macWeb"
  | "app-resEdit"
  | "app-puzzle"
  | "app-scrapbook"
  | "app-chooser";

interface FinderIconProps {
  id: string;
  savedIconId?: string;
  type: FinderIconType;
}

export const FinderIcon = memo(function FinderIcon({
  id,
  savedIconId,
  type,
}: FinderIconProps) {
  const folderClipId = `folder-clip-${id}`;

  if (type === "app-iconPainter") {
    return <IconPainterSvg />;
  }

  if (type === "app-ditherStudio") return <DitherStudioSvg />;

  if (type === "app-modelViewer") return <ModelViewerSvg />;

  if (type === "app-badgeGenerator") return <BadgeGeneratorSvg />;

  if (type === "app-audioPlayer") return <AudioPlayerSvg />;

  if (type === "app-videoPlayer") return <VideoPlayerSvg />;

  if (type === "app-spaceInvaders") return <SpaceInvadersSvg />;

  if (type === "app-portfolioAssistant") return <PortfolioAssistantSvg />;

  if (type === "app-terminal") return <TerminalSvg />;

  if (type === "app-ditherCamera") return <DitherCameraSvg />;

  if (type === "app-macWeb") return <MacWebSvg />;

  if (type === "app-resEdit") return <ResEditSvg />;

  if (type === "app-puzzle") return <PuzzleSvg />;

  if (type === "app-scrapbook") return <ScrapbookSvg />;

  if (type === "app-chooser") return <ChooserSvg />;

  if (type === "saved-icon") {
    return <SavedIcon savedIconId={savedIconId} />;
  }

  if (type === "trash") {
    return <TrashIcon />;
  }

  if (type === "trash-empty") {
    return <EmptyTrashIcon />;
  }

  if (type === "disk-time-machine") {
    return <FloppyDiskIcon shutterColor="#3f3f3f" />;
  }

  if (type === "disk") {
    return <DiskIcon />;
  }

  if (type === "file-audio") {
    return <FileAudioIcon />;
  }

  if (type === "file-video") {
    return <FileVideoIcon />;
  }

  if (type === "watch") return <WatchSvg />;

  if (type === "app-clockwork") return <ClockworkIcon />;

  if (type === "app-printLab") return <PrintLabIcon />;

  if (type === "app-finderHeights") return <FinderHeightsSvg />;

  if (type === "file-image") {
    return <FileImageIcon />;
  }

  if (type === "file") {
    return <FileIcon />;
  }

  if (type === "vk") {
    return <VkIcon />;
  }

  if (type === "telegram") {
    return <TelegramIcon />;
  }

  if (type === "email") {
    return <EmailIcon />;
  }

  if (type === "github") {
    return <GithubIcon />;
  }

  return (
    <FolderIcon
      folderClipId={folderClipId}
    />
  );
});


