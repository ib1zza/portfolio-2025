import { lazy, memo, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";

import { portfolio } from "../../data/portfolio";
import { MacAlertDialog, MacButton, MacSlider, PopupSelect } from "../UIKit";
import { useModelPlate } from "./useModelPlate";
import { landscapes } from "./terrain";
import { ProjectModelViewer } from "../ProjectModelViewer";
import { useFileSystem } from "../../store/useFileSystem";
import { useWindowOpenAnimation } from "../WindowOpenAnimation";
import { getProjectModelWindowSize } from "../../constants/windowLayout";
import { useMenuStore } from "../../store/useMenuStore";
import { useWindowManager } from "../../store/useWindowManager";
import s from "./ModelViewerApp.module.scss";

const ReliefViewer = lazy(() => import("../ProjectModelViewer/ReliefViewer"));
type ModelPresetId = string;

const MODEL_PRESETS = portfolio.projects
  .filter((project) => project.model)
  .map((project) => ({
    label: project.title,
    model: project.model!,
    project,
    value: project.id,
  }));

interface ModelViewerAppProps {
  isActive: boolean;
  windowId: string;
}

export const ModelViewerApp = memo(function ModelViewerApp({
  isActive,
  windowId,
}: ModelViewerAppProps) {
  const { openWindowAnimated } = useWindowOpenAnimation();
  const setActive = useFileSystem((state) => state.setActive);
  const isFocused = useWindowManager(
    (state) => state.focusedWindowId === windowId,
  );
  const setAppMenu = useMenuStore((state) => state.setAppMenu);
  const clearAppMenu = useMenuStore((state) => state.clearAppMenu);

  const { plate, localStl, starting, cancelOpen, tools, setTools, busy, operation, message, setMessage, open, close, clear, take, stage,
    light, setLight, replace, setReplace, show } = useModelPlate(windowId, isActive);
  const picker = useRef<HTMLInputElement>(null);
  const filming = operation === "loop";
  const captureDisabled = !tools || !isActive || busy;
  const [selectedPresetId, setSelectedPresetId] = useState<ModelPresetId>(
    MODEL_PRESETS[0]?.value ?? "",
  );
  const [wireframe, setWireframe] = useState<boolean>(false);
  const openReadmeSourceRef = useRef<HTMLDivElement | null>(null);
  const resetCameraRef = useRef<() => void>(() => {});

  const selectedPreset = useMemo(
    () =>
      MODEL_PRESETS.find((preset) => preset.value === selectedPresetId) ??
      MODEL_PRESETS[0],
    [selectedPresetId],
  );

  const openSelectedReadme = useCallback(() => {
    if (!selectedPreset) return;

    const readmeId = `file-${selectedPreset.project.id}-readme`;

    setActive(readmeId);
    openWindowAnimated({
      id: readmeId,
      title: selectedPreset.project.title,
      parentId: readmeId,
      sourceRect: openReadmeSourceRef.current?.getBoundingClientRect(),
      preferredSize: getProjectModelWindowSize(),
      openerWindowId: windowId,
    });
  }, [openWindowAnimated, selectedPreset, setActive, windowId]);

  const pick = useCallback(() => picker.current?.click(), []);
  const reset = useCallback(() => {
    if (plate) {
      if (filming) clear();
      tools?.reset();
      setLight(315);
      setMessage("");
    } else resetCameraRef.current();
  }, [plate, tools, setLight, setMessage, filming, clear]);

  useEffect(() => {
    if (!isFocused) return;
    const sourceCommands = [
      { title: "Open STL…", action: pick },
      ...(plate ? [
        { title: "Save PNG…", action: () => void take("png"), disabled: captureDisabled },
        { title: "Save Light GIF…", action: () => void take("loop"), disabled: captureDisabled },
        { title: "Copy to Scrapbook", action: () => void take("book"), disabled: captureDisabled },
        { title: "Show in City", action: () => void take("city"), disabled: captureDisabled },
        null,
        { title: "Close Model", action: () => close() },
      ] : []),
    ];
    const view = plate ? [
      { title: "Light from Left", action: () => setLight(270), disabled: filming, checked: light === 270 },
      { title: "Light from Right", action: () => setLight(90), disabled: filming, checked: light === 90 },
    ] : [
      { title: "Wireframe", action: () => setWireframe((w) => !w), checked: wireframe },
    ];
    setAppMenu([{
      title: "View",
      submenu: [...view, { title: "Reset Camera", action: reset }],
    }], sourceCommands);

    return () => clearAppMenu();
  }, [isFocused, wireframe, setAppMenu, clearAppMenu, plate, pick, close, reset, take,
    captureDisabled, setLight, light, filming]);

  if (!selectedPreset) {
    return <div className={s.modelViewerApp}>No models</div>;
  }

  function select(id: string) {
    if (id === plate?.id) return;
    const land = landscapes.find((item) => item.id === id);
    if (land) {
      void open({ id: land.id, width: 100, lift: land.lift });
      return;
    }
    if (id === "import") {
      if (localStl) void open(localStl);
      return;
    }
    close(false);
    setSelectedPresetId(id);
  }

  return (
    <div className={s.modelViewerApp}
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes("Files")) return;
        event.preventDefault();
        event.stopPropagation();
      }}
      onDrop={(event) => {
        event.preventDefault();
        event.stopPropagation();
        const files = event.dataTransfer.files;
        if (files.length === 1) void open(files[0]);
        else setMessage("Drop one binary STL file at a time.");
      }}>
      <input type="file" ref={picker} accept=".stl,model/stl" hidden onChange={(event) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (file) void open(file);
      }} />
      <section className={s.viewerPanel} ref={stage} aria-label="Model preview" aria-busy={busy} inert={filming}>
        {!plate && starting ? <div className={s.viewer}>Reading model…</div> : plate ? <>
          <Suspense fallback={<div className={s.viewer}>Drawing model…</div>}>
            <ReliefViewer mesh={plate.mesh} light={light} isActive={isActive}
              className={s.viewer} onReady={setTools} />
          </Suspense>
          <div className={s.previewTools}>
            <MacButton onClick={reset}>Reset</MacButton>
            <MacButton onClick={pick}>Open STL…</MacButton>
          </div>
        </> : <>
          <ProjectModelViewer
            key={selectedPreset.value}
            className={s.viewer}
            isActive={isActive}
            model={selectedPreset.model}
            wireframe={wireframe}
            size="large"
            onResetCamera={(reset) => { resetCameraRef.current = reset; }}
          />
          <div ref={openReadmeSourceRef}>
            <MacButton variant="default" onClick={openSelectedReadme}>
              open readme
            </MacButton>
          </div>
        </>}
      </section>

      <section className={s.controlsPanel}>
        <PopupSelect
          label={plate ? "Model:" : "Project:"}
          value={plate?.id ?? selectedPresetId}
          options={[
            ...MODEL_PRESETS,
            ...landscapes.map(({ id, title }) => ({ label: title, value: id })),
            ...(localStl ? [{ label: "My STL", value: "import" }] : []),
          ]}
          onChange={select}
          stacked
        />
        {plate ? <>
          <div className={s.meta}>
            {plate.id === "import" && <span title={plate.title}>{plate.title}</span>}
            <span>{plate.mesh.triangles.toLocaleString("en-US")} triangles</span>
            <span>{plate.mesh.max.map((n, i) => Number((n - plate.mesh.min[i]).toFixed(2))).join(" × ")} units</span>
          </div>
          <div className={s.lamp} inert={filming}>
            <span>Light</span>
            <output>{light}°</output>
            <MacSlider aria-label="Light direction" min={0} max={359} step={1} value={light}
              pointerChangeThrottleMs={22} onChange={setLight} />
          </div>
          <div className={s.modelActions}>
            <div className={s.outputs}>
              <MacButton variant="default" disabled={captureDisabled} onClick={() => void take("png")}>Save PNG…</MacButton>
              {filming ? <MacButton onClick={clear}>Cancel</MacButton> :
                <MacButton disabled={captureDisabled} onClick={() => void take("loop")}>Light GIF…</MacButton>}
            </div>
            <MacButton disabled={captureDisabled} onClick={() => void take("book")}>Copy to Scrapbook</MacButton>
            <MacButton disabled={captureDisabled} onClick={() => void take("city")}>Show in City</MacButton>
          </div>
        </> : <>
          <div className={s.meta}>
            <span>{selectedPreset.project.status}</span>
            <span>{selectedPreset.model.label}</span>
            <span>{selectedPreset.project.stack.join(", ")}</span>
          </div>
          <div className={s.modelActions}>
            <MacButton onClick={pick}>Open STL…</MacButton>
            <MacButton onClick={() => select(landscapes[0].id)}>Try a relief</MacButton>
          </div>
        </>}
        <div className={s.feedback} role="status">
          {message || (plate ? "Drag the model or use arrow keys." : "Drop a binary STL here. Up to 250,000 triangles.")}
          {operation === "opening" && <MacButton onClick={cancelOpen}>Cancel</MacButton>}
        </div>
      </section>
      {isFocused && replace && <MacAlertDialog title="Replace the picture disk?"
        confirmLabel="Replace" onConfirm={() => show(replace)} onCancel={() => setReplace(null)}>
        The current exhibition will close. Save the disk first if you want to keep it.
      </MacAlertDialog>}
    </div>
  );
});
