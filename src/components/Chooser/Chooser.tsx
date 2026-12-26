import { memo, useMemo, useState } from "react";

import { MacButton } from "../UIKit";
import { FinderIcon, type FinderIconType } from "../Folder/FinderIcon";
import { portfolio } from "../../data/portfolio";
import s from "./Chooser.module.scss";

const DEVICE_KIND: Record<string, string> = {
  Telegram: "LaserWriter",
  GitHub: "File Server",
  Email: "Fax",
  VK: "AppleShare",
};

const DEVICE_ICON: Record<string, FinderIconType> = {
  Telegram: "telegram",
  GitHub: "github",
  Email: "email",
  VK: "vk",
};

const openHref = (href: string) => {
  window.open(href, "_blank", "noopener,noreferrer");
};

export const Chooser = memo(function Chooser() {
  const devices = useMemo(
    () =>
      portfolio.contacts.map((contact) => ({
        id: contact.label.toLowerCase(),
        name: `${contact.label} ${DEVICE_KIND[contact.label] ?? "AppleTalk"}`,
        href: contact.href,
        icon: DEVICE_ICON[contact.label] ?? "folder",
      })),
    [],
  );
  const [selectedId, setSelectedId] = useState(devices[0]?.id ?? "");
  const selected = devices.find((device) => device.id === selectedId);

  return (
    <div className={s.chooser}>
      <p className={s.caption}>AppleTalk</p>
      <ul className={s.list} role="list">
        {devices.map((device) => (
          <li key={device.id}>
            <button
              type="button"
              aria-pressed={device.id === selectedId}
              className={device.id === selectedId ? s.selected : undefined}
              onClick={() => setSelectedId(device.id)}
              onDoubleClick={() => openHref(device.href)}
            >
              <FinderIcon id={device.id} type={device.icon} />
              <span>{device.name}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className={s.footer}>
        <MacButton
          variant="default"
          type="button"
          disabled={!selected}
          onClick={() => selected && openHref(selected.href)}
        >
          Create
        </MacButton>
      </div>
    </div>
  );
});
