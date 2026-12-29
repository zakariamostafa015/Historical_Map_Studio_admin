import { paternalLine } from "../domain/genealogy";
import type { StudioDataset } from "../domain/studio-data";
import { HistoricalEvidence } from "./historical-evidence";

const roles = ["الشخصية المختارة", "الأب", "الجدّ", "الجدّ الأكبر"];

export function MiniGenealogy({ dataset, personId, onFamily }: {
  dataset: StudioDataset; personId: string; onFamily?: () => void;
}) {
  const line = paternalLine(dataset, personId);
  return <details className="mini-genealogy" data-mini-genealogy={personId}>
    <summary>لمحة عن النسب</summary>
    {line.length > 1 ? <ol>
      {line.map(({ person, generation, citationIds }) => <li key={person.id}>
        <strong><bdi>{person.name.ar}</bdi></strong> <small>{roles[generation]}</small>
        {citationIds.length > 0 && <HistoricalEvidence ids={citationIds} dataset={dataset} compact />}
      </li>)}
    </ol> : <p>لا تتوفر سلسلة نسب أبوي موثّقة في هذه النسخة.</p>}
    {onFamily && <button type="button" className="map-action" data-family-opener="" onClick={onFamily}>
      افتح شجرة الأنساب الكاملة
    </button>}
  </details>;
}
