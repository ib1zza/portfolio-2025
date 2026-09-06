import { memo } from "react";

import { WelcomeDialog } from "../../features/onboarding/WelcomeDialog";
import { useSystemDialogs } from "../../store/useSystemDialogs";
import { useWindowManager } from "../../store/useWindowManager";
import { AboutThisMacintosh } from "./AboutThisMacintosh";
import { PrintDialog } from "./PrintDialog";
import { ShutDownDialog } from "./ShutDownDialog";
import { ShutDownScreen } from "./ShutDownScreen";

export const SystemDialogHost = memo(function SystemDialogHost() {
  const dialog = useSystemDialogs((state) => state.dialog);
  const isShutDown = useSystemDialogs((state) => state.isShutDown);
  const closeDialog = useSystemDialogs((state) => state.closeDialog);
  const confirmShutDown = useSystemDialogs((state) => state.confirmShutDown);
  const restart = useSystemDialogs((state) => state.restart);
  const openWindow = useWindowManager((state) => state.openWindow);

  if (isShutDown) {
    return <ShutDownScreen onRestart={restart} />;
  }

  if (dialog === "about-mac") {
    return (
      <AboutThisMacintosh
        onClose={closeDialog}
        onHire={() => {
          closeDialog();
          openWindow("contact", "Contact", "contact");
        }}
      />
    );
  }

  if (dialog === "shut-down") {
    return (
      <ShutDownDialog onCancel={closeDialog} onConfirm={confirmShutDown} />
    );
  }

  if (dialog === "print") {
    return <PrintDialog onCancel={closeDialog} />;
  }

  if (dialog === "welcome") {
    return (
      <WelcomeDialog
        onExplore={closeDialog}
        onOpenCv={() => {
          closeDialog();
          openWindow("mikhailCv", "Mikhail.cv", "mikhailCv");
        }}
      />
    );
  }

  return null;
});
