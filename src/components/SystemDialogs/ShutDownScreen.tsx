import { memo } from "react";

import { MacButton } from "../UIKit";
import { portfolio } from "../../data/portfolio";
import { getAssetPath } from "../../utils/assets";
import { Z_INDEX } from "../../constants/zIndex";
import s from "./ShutDownScreen.module.scss";

interface ShutDownScreenProps {
  onRestart: () => void;
}

export const ShutDownScreen = memo(function ShutDownScreen({
  onRestart,
}: ShutDownScreenProps) {
  const contacts = portfolio.contacts.filter((contact) =>
    ["Telegram", "GitHub", "Email"].includes(contact.label),
  );

  return (
    <div
      className={s.screen}
      role="dialog"
      aria-modal="true"
      aria-label="It is now safe to contact Mikhail"
      style={{ zIndex: Z_INDEX.shutDownScreen }}
    >
      <div className={s.card}>
        <img
          className={s.happyMac}
          src={getAssetPath("icons/happy_mac.svg")}
          alt=""
          width={32}
          height={32}
        />
        <p className={s.safe}>It is now safe to contact Mikhail</p>
        <p className={s.role}>
          {portfolio.profile.role}
          <br />
          {portfolio.profile.location}
        </p>
        <ul className={s.links}>
          {contacts.map((contact) => (
            <li key={contact.label}>
              <a href={contact.href} target="_blank" rel="noopener noreferrer">
                {contact.label}
              </a>
            </li>
          ))}
        </ul>
        <MacButton variant="default" type="button" onClick={onRestart}>
          Restart
        </MacButton>
      </div>
    </div>
  );
});
