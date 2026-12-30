import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Maximize, Minus, Plus } from "lucide-react";
import type { GenealogyIndex } from "../domain/genealogy";
import { familyCard, familyConnector, layoutFamilyForest } from "./family-layout";

type Camera = { scale?: number; anchor?: string; x: number; y: number };
const overviewCamera = { x: .5, y: .5 };
const padding = 18;

export function FamilyCanvas({ index, selected, highlighted, pathClaims, locate, onChoose }: {
  index: GenealogyIndex; selected: readonly string[]; highlighted: ReadonlySet<string>; pathClaims: ReadonlySet<string>;
  locate?: { id: string }; onChoose: (id: string) => void;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [camera, setCamera] = useState<Camera>(overviewCamera);
  const [located, setLocated] = useState<typeof locate>();

  useLayoutEffect(() => {
    const element = viewport.current!;
    function measure() {
      const { clientWidth: width, clientHeight: height } = element;
      setSize(previous => previous.width === width && previous.height === height ? previous : { width, height });
    }
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    measure();
    return () => observer.disconnect();
  }, []);

  const aspect = size.height ? Math.max(.25, Math.round(size.width / size.height * 4) / 4) : 1;
  const forest = useMemo(() => layoutFamilyForest(index, aspect), [index, aspect]);
  const { width, height } = forest;
  const fit = Math.min(1, Math.max(1, size.width - padding * 2) / (width || 1), Math.max(1, size.height - padding * 2) / (height || 1));
  const scale = Math.max(fit, camera.scale ?? fit);
  const fitted = scale === fit;
  const sceneWidth = width * scale;
  const sceneHeight = height * scale;
  const extentWidth = Math.max(size.width, sceneWidth + padding * 2);
  const extentHeight = Math.max(size.height, sceneHeight + padding * 2);
  const xOffset = (extentWidth - sceneWidth) / 2;
  const yOffset = (extentHeight - sceneHeight) / 2;
  const anchor = camera.anchor ? forest.positions.get(camera.anchor) : undefined;
  const centerX = anchor ? (anchor.x + familyCard.width / 2) / width : camera.x;
  const centerY = anchor ? (anchor.y + familyCard.height / 2) / height : camera.y;

  // A search result opens at a readable scale. Fitting always restores the complete forest.
  if (locate !== located) {
    setLocated(locate);
    if (locate) setCamera({ scale: 1, anchor: locate.id, x: .5, y: .5 });
  }

  useLayoutEffect(() => {
    const element = viewport.current!;
    element.scrollTo({ left: xOffset + centerX * sceneWidth - size.width / 2,
      top: yOffset + centerY * sceneHeight - size.height / 2, behavior: "instant" });
  }, [centerX, centerY, sceneWidth, sceneHeight, size, xOffset, yOffset]);

  useLayoutEffect(() => {
    if (located) viewport.current?.querySelector<HTMLElement>(`[data-person-id="${CSS.escape(located.id)}"]`)?.focus({ preventScroll: true });
  }, [located]);

  function changeZoom(multiplier: number) {
    const element = viewport.current!;
    const nextScale = Math.min(3, scale * multiplier);
    setCamera(nextScale <= fit ? overviewCamera : { scale: nextScale,
      x: (element.scrollLeft + size.width / 2 - xOffset) / (sceneWidth || 1),
      y: (element.scrollTop + size.height / 2 - yOffset) / (sceneHeight || 1) });
  }

  return <section className="family-canvas" aria-label="رسم شجرة القرابة">
    <header className="family-canvas-header">
      <h3>{forest.nodes.length.toLocaleString("ar-EG")} شخصية</h3>
      <div className="family-canvas-actions" role="group" aria-label="تحكم في عرض الشجرة">
        <button type="button" className="map-action" onClick={() => setCamera(overviewCamera)}><Maximize aria-hidden="true" />ملاءمة العرض</button>
        <button type="button" className="map-action" aria-label="تكبير الشجرة" onClick={() => changeZoom(1.45)}><Plus aria-hidden="true" /></button>
        <button type="button" className="map-action" aria-label="تصغير الشجرة" disabled={fitted}
          onClick={() => changeZoom(1 / 1.45)}><Minus aria-hidden="true" /></button>
      </div>
    </header>
    <div ref={viewport} dir="ltr" className="family-viewport" tabIndex={0} role="region" aria-label="الشجرة الكاملة"
      data-family-fit={fitted}>
      <div className="family-canvas-extent" style={{ width: fitted ? "100%" : extentWidth, height: fitted ? "100%" : extentHeight }}>
        <div className="family-scene" data-family-scale={scale} style={{ width, height, left: xOffset, top: yOffset, transform: `scale(${scale})` }}>
          <svg className="family-connectors" width={width} height={height} aria-hidden="true">
            {forest.edges.map(edges => {
              const { id, kind, fromPersonId, toPersonId } = edges[0];
              const emphasis = edges.some(edge => pathClaims.has(edge.id));
              return <path key={id} d={familyConnector(forest.positions.get(fromPersonId)!, forest.positions.get(toPersonId)!, kind)}
                data-kind={kind} data-path={emphasis} vectorEffect="non-scaling-stroke" />;
            })}
          </svg>
          {forest.nodes.map(person => {
            const record = index.people.get(person.id)!;
            const point = forest.positions.get(person.id)!;
            const active = selected.includes(person.id);
            return <button className="family-canvas-person" key={person.id} type="button" dir="rtl" data-person-id={person.id}
              data-family-dimmed={selected.length > 0 && !highlighted.has(person.id)} data-family-path={highlighted.has(person.id)}
              aria-pressed={active} aria-disabled={selected.length === 2 && !active || undefined} title={record.name.ar}
              style={{ left: point.x, top: point.y, width: familyCard.width, height: familyCard.height }} onClick={() => onChoose(person.id)}>
              <span className="family-canvas-medallion" aria-hidden="true">{[...record.name.ar.trim()][0]}</span>
              <bdi>{record.name.ar}</bdi>
            </button>;
          })}
        </div>
      </div>
    </div>
    <footer className="family-canvas-legend"><span>خط متصل · نسب موثّق</span><span>خط متقطع · زواج موثّق</span></footer>
  </section>;
}
