import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ScrapbookClip } from "../../../features/scrapbook/useScrapbook";
import { saveFile } from "../saveFile";
import { MacButton } from "../../UIKit/MacButton";
import { MacSlider } from "../../UIKit/MacSlider";
import { MacSelect } from "../../UIKit/PopupSelect";
import { ModelStage, defaultAngle } from "./ModelStage";
import { makeScreen } from "./makeScreen";
import { usePaperIcons } from "./usePaperIcons";
import s from "./PaperModel.module.scss";

type Props = {
  active: boolean;
  pictures: readonly ScrapbookClip[];
  initialPicture?: ScrapbookClip;
  initialNight: boolean;
  onClose: () => void;
};

function clamp(value: number) {
  return Math.max(0, Math.min(100, value));
}

export default function PaperModel({ active, pictures, initialPicture, initialNight, onClose }: Props) {
  const [progress, show] = useState(100);
  const [angle, turn] = useState(defaultAngle);
  const [night, setNight] = useState(initialNight);
  const [choice, setChoice] = useState(initialPicture);
  const icons = usePaperIcons();
  const [badge, setBadge] = useState("");
  const [image, setImage] = useState<{ clip: ScrapbookClip; url?: string }>();
  const [exporting, setExporting] = useState<"PDF" | "SVG">();
  const [feedback, report] = useState("");
  const controls = useRef<HTMLDivElement>(null);
  const animation = useRef<number | null>(null);
  const [goal, setGoal] = useState<number | null>(null);
  const job = useRef(0);
  const selected = choice && pictures.includes(choice) ? choice : undefined;
  const needsImage = selected && selected !== image?.clip;
  const error = selected && !needsImage && !image?.url;
  const screen = selected && selected === image?.clip ? image.url : undefined;
  const icon = icons.find(item => badge === "icon:" + item.id);
  const symbol = badge === "tram" ? "tram" as const : icon?.pixels;
  const appearance = useMemo(() => ({ night, screen, symbol }), [night, screen, symbol]);

  function stop() {
    if (animation.current !== null) cancelAnimationFrame(animation.current);
    animation.current = null;
  }
  function position(n: number) {
    stop();
    setGoal(null);
    show(clamp(n));
  }
  function toggle() {
    const target = (goal ?? progress) >= 50 ? 0 : 100;
    stop();
    setGoal(target);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      show(target);
      return;
    }
    const began = performance.now();
    const duration = Math.max(220, Math.abs(progress - target) * 17);
    function animate(now: number) {
      const t = Math.max(0, Math.min(1, (now - began) / duration));
      show(progress + (target - progress) * t);
      if (t < 1) animation.current = requestAnimationFrame(animate);
      else stop();
    }
    animation.current = requestAnimationFrame(animate);
  }
  function cancelExport() {
    job.current++;
  }
  useLayoutEffect(() => cancelExport, []);
  useLayoutEffect(() => {
    if (!active) return;
    controls.current?.querySelector("button")?.focus({ preventScroll: true });
    const onHide = () => {
      if (document.hidden && animation.current !== null) {
        stop();
        setGoal(null);
      }
    };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      if (animation.current !== null) {
        stop();
        setGoal(null);
      }
    };
  }, [active]);
  useEffect(() => {
    if (!selected) return;
    let cancelled = false;
    makeScreen(selected).then(
      url => { if (!cancelled) setImage({ clip: selected, url }); },
      () => { if (!cancelled) setImage({ clip: selected }); },
    );
    return () => { cancelled = true; };
  }, [selected]);

  async function save(format: "PDF" | "SVG") {
    if (needsImage || error || exporting) return;
    const serial = ++job.current;
    setExporting(format);
    report("");
    try {
      const { paperSVG, paperPDF } = await import("./sheet");
      if (serial !== job.current) return;
      const file = format === "PDF" ? await paperPDF(appearance)
        : new Blob([paperSVG(appearance)], { type: "image/svg+xml;charset=utf-8" });
      if (serial === job.current) saveFile(file, "Finder Heights - Paper Model." + format.toLowerCase());
    } catch {
      if (serial === job.current) report("Cannot save this sheet. Try the other format.");
    } finally { setExporting(undefined); }
  }
  const saving = !!exporting;
  const locked = Boolean(saving || needsImage || error);
  return (
    <div role="dialog" aria-label="Paper Model" className={s.sheet} inert={!active}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Escape" && !e.defaultPrevented) { e.preventDefault(); onClose(); }
      }}>
      <div className={s.board}>
        <header><h2>Paper Model</h2><MacButton onClick={onClose}>Done</MacButton></header>
        <div className={s.studio}>
          <div className={s.preview}>
            <ModelStage progress={progress} yaw={angle} appearance={appearance}
              setProgress={position} setYaw={turn} toggle={toggle} />
            <div ref={controls} className={s.controls}>
              <MacButton onClick={toggle}>{(goal ?? progress) >= 50 ? "Unfold" : "Fold"}</MacButton>
              <MacSlider aria-label="Fold" value={Math.round(progress)} onChange={position}
                aria-valuetext={Math.round(progress) + "% folded"} />
              <MacButton onClick={() => { turn(defaultAngle); position(100); }}>Reset</MacButton>
            </div>
          </div>
          <div className={s.details}>
            <h3>About Me</h3>
            <p className={s.hint}>Drag sideways to turn. Pull down to unfold.</p>
            <div className={s.options}>
              <label>Screen
                <MacSelect value={selected ? String(pictures.indexOf(selected)) : symbol ? badge : ""} disabled={saving}
                  title={selected?.name ?? icon?.name}
                  onChange={event => {
                    report("");
                    const value = event.target.value;
                    const drawing = value === "tram" || value.startsWith("icon:");
                    setBadge(drawing ? value : "");
                    setChoice(!drawing && value ? pictures[Number(value)] : undefined);
                  }}>
                  <option value="">Smile</option>
                  <option value="tram">Tram No. 9</option>
                  {icons.length > 0 && <optgroup label="Icon Painter">{icons.map(item =>
                    <option key={item.id} value={"icon:" + item.id}>{item.name}</option>)}</optgroup>}
                  {pictures.map((entry, i) => <option key={i} value={i}>{i + 1}. {entry.name}</option>)}
                </MacSelect>
              </label>
              <MacButton isPressed={night} aria-pressed={night} disabled={saving}
                onClick={() => { setNight(!night); report(""); }}>Night</MacButton>
            </div>
            {!pictures.length && <p>Add your own from Icon Painter or Scrapbook’s play tray.</p>}
            <div className={s.print}>
              <p>Print on A4 at 100%. Cut, fold and glue.</p>
              <div>
                <MacButton variant="default" disabled={locked} onClick={() => save("PDF")}>Save PDF</MacButton>
                <MacButton disabled={locked} onClick={() => save("SVG")}>Save SVG</MacButton>
              </div>
              <span role="status">{needsImage ? "Setting picture…" : error ? "Cannot open this picture." : saving ? "Preparing " + exporting + "…" : feedback}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
