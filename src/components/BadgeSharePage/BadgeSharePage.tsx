import { useCallback, useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";

import { portfolio } from "../../data/portfolio";
import { appPath } from "../../utils/appPath";
import { MacButton, MacAlertDialog } from "../UIKit";
import { useStudioWindow, type StudioWindowProps } from "../../hooks/useStudioWindow";
import { createBlankIconPixels } from "../IconPainter/iconPainterDesktop";
import {
  BADGE_QR_SIZE,
  createBadgeSvg,
  readBadgeInputFromSearch,
  type BadgeInput,
  type BadgeContact,
} from "../BadgeGenerator/badgeCard";
import s from "./BadgeSharePage.module.scss";
import { ShareDialog } from "../BadgeGenerator/ShareDialog";

const FALLBACK_BADGE: BadgeInput = {
  name: portfolio.profile.name,
  role: portfolio.profile.role,
  company: portfolio.experience[0]?.company ?? "GROKHOTOV STUDIO",
  about: "I build UI kits, animation, and production websites.",
  contacts: portfolio.contacts,
  pixels: createBlankIconPixels(),
};

export function BadgeSharePage({ windowId, initialSearch = location.search, isActive = true, onClose }: StudioWindowProps) {
  const [search, setSearch] = useState(initialSearch);
  useStudioWindow("/badge", windowId, isActive, search, setSearch, (e) => {
    if (e.key === "Escape") onClose?.();
  });
  const [popup, setPopup] = useState<"share" | "contacts" | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState("");
  const input = useMemo(() => readBadgeInputFromSearch(search, FALLBACK_BADGE), [search]);
  const badgeSvg = useMemo(() => createBadgeSvg(input), [input]);
  const pageUrl = location.origin + appPath("badge") + search;

  useEffect(() => {
    let isActive = true;

    QRCode.toDataURL(pageUrl, {
      color: {
        dark: "#000000",
        light: "#ffffff",
      },
      errorCorrectionLevel: "M",
      margin: 1,
      width: BADGE_QR_SIZE,
    }).then((dataUrl) => {
      if (isActive) setQrDataUrl(dataUrl);
    });

    return () => {
      isActive = false;
    };
  }, [pageUrl]);

  const copyLink = useCallback(async () => {
    await navigator.clipboard?.writeText(pageUrl);
  }, [pageUrl]);

  const openPage = useCallback(() => {
    window.open(pageUrl, "_blank", "noopener,noreferrer");
  }, [pageUrl]);

  return (
    <section className={s.badgePage} aria-label="Badge">
      <div
        className={s.badgeFrame}
        dangerouslySetInnerHTML={{ __html: badgeSvg }}
      />
      <div className={s.actions}>
        <MacButton onClick={() => setPopup("share")}>share</MacButton>
        <MacButton onClick={() => setPopup("contacts")}>contact</MacButton>
      </div>

      {popup === "share" && (
        <ShareDialog
          onClose={() => setPopup(null)}
          onCopy={copyLink}
          onOpen={openPage}
          qrDataUrl={qrDataUrl}
        />
      )}

      {popup === "contacts" && (
        <ContactsDialog
          contacts={input.contacts}
          onClose={() => setPopup(null)}
        />
      )}
    </section>
  );
}



const ContactsDialog = ({
  contacts,
  onClose,
}: {
  contacts: BadgeContact[];
  onClose: () => void;
}) => {
  const visibleContacts = contacts.filter((contact) => contact.href.trim());

  return (
    <MacAlertDialog title="Contacts" hideCancel onConfirm={onClose} onCancel={onClose}>
        <div className={s.contactList}>
          {visibleContacts.length ? (
            visibleContacts.map((contact, index) => (
              <a
                href={contact.href}
                key={`${contact.href}-${index}`}
                rel="noreferrer"
                target="_blank"
              >
                {contact.label || contact.href}
              </a>
            ))
          ) : (
            <div className={s.emptyState}>No contacts</div>
          )}
        </div>
    </MacAlertDialog>
  );
};
