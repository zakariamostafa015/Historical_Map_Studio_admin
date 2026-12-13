import { useState } from "react";
import { relatedPerson, type RelationshipClaim } from "../domain/genealogy";
import { confidenceNames } from "../domain/history-presentation";
import type { StudioDataset } from "../domain/studio-data";
import { ProfileEvidence } from "../shared/character-profile";
import { EditorSection } from "./editor-section";
import { newRecordMetadata, unknownDate } from "./location-draft";
import { ClaimChoices, ReferenceField, SourceDate, TextField } from "./workbench-fields";

const directionNames = { parent: "الطرف الآخر والد لهذه الشخصية", child: "الطرف الآخر ابن أو ابنة لهذه الشخصية", spouse: "الطرفان زوجان" };
const confidenceOptions = ["documented", "approximate", "disputed", "unknown"] as const;

export function FamilyClaimFields({ personId, claims, dataset, onChange, onUpgrade }: {
  personId: string; claims: RelationshipClaim[]; dataset: StudioDataset;
  onChange: (claims: RelationshipClaim[]) => void; onUpgrade: () => void;
}) {
  const [newClaim, setNewClaim] = useState("");
  const people = dataset.collections.characters.filter(person => person.id !== personId);
  const options = people.map(person => ({ id: person.id, label: person.name.ar,
    search: [person.name.en, ...person.aliases.flatMap(alias => [alias.ar, alias.en])].filter(Boolean).join(" ") }));
  const otherClaims = (dataset.collections["relationship-claims"] ?? []).filter(row =>
    row.fromPersonId !== personId && row.toPersonId !== personId);
  return <EditorSection title="ادعاءات القرابة" fields="fromPersonId toPersonId parentRole disputeId originalText"
    optional={claims.length ? undefined : "لا توجد ادعاءات مسجّلة"}>
    {dataset.schemaVersion < 4 ? <>
      <p className="admin-note">رقِّ المسودة إلى الإصدار 4 لتحرير ادعاءات القرابة.</p>
      <button type="button" className="admin-button" onClick={onUpgrade}>فتح استيراد القرابة والترقية</button>
    </> : <>
      {claims.map(claim => {
        const otherId = relatedPerson(claim, personId);
        const other = people.find(person => person.id === otherId);
        const direction = claim.kind === "spouse" ? "spouse" : claim.toPersonId === personId ? "parent" : "child";
        const update = (record: RelationshipClaim) => onChange(claims.map(row => row.id === claim.id ? record : row));
        const alternatives = claim.disputeId ? [...claims, ...otherClaims]
          .filter(row => row.disputeId === claim.disputeId && row.id !== claim.id) : [];
        return <details key={claim.id} className="admin-change admin-detail-group" data-studio-record={claim.id}
          data-studio-related={"relationship-claims:" + claim.id} open={newClaim === claim.id || undefined}>
          <summary><bdi>{other?.name.ar ?? "ادعاء قرابة جديد"}</bdi> · {directionNames[direction]} · {confidenceNames[claim.confidence]}</summary>
          <div className="admin-stack">
            <label className="admin-field">اتجاه القرابة
              <select value={direction} data-studio-field="kind" onChange={event => {
                const value = event.target.value;
                const base = { ...claim };
                delete base.disputeId;
                if (value === "spouse") {
                  if (base.kind === "parentage") delete base.parentRole;
                  update({ ...base, kind: "spouse", fromPersonId: personId, toPersonId: otherId });
                } else update({ ...base, kind: "parentage", fromPersonId: value === "parent" ? otherId : personId,
                  toPersonId: value === "parent" ? personId : otherId });
              }}>
                {Object.entries(directionNames).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
              </select>
            </label>
            <div data-studio-field="fromPersonId toPersonId">
              <ReferenceField collection="characters" label="الطرف الآخر" options={options} value={otherId}
                onChange={id => update({ ...claim, ...(claim.toPersonId === personId ? { fromPersonId: id } : { toPersonId: id }) })} />
            </div>
            {claim.kind === "parentage" && <label className="admin-field">صفة الوالد
              <select value={claim.parentRole ?? ""} data-studio-field="parentRole" onChange={event => {
                const value = event.target.value;
                update({ ...claim, parentRole: value === "father" || value === "mother" ? value : undefined });
              }}>
                <option value="">الصفة غير محددة</option><option value="father">الأب</option><option value="mother">الأم</option>
              </select>
            </label>}
            <label className="admin-field">درجة توثيق القرابة
              <select value={claim.confidence} data-studio-field="confidence" onChange={event => {
                const confidence = confidenceOptions.find(value => value === event.target.value);
                if (confidence) update({ ...claim, confidence, disputeId: confidence === "disputed" ? claim.disputeId : undefined });
              }}>
                {confidenceOptions.map(id => <option key={id} value={id}>{confidenceNames[id]}</option>)}
              </select>
            </label>
            {claim.kind === "parentage" && claim.confidence === "disputed" && <div data-studio-field="disputeId" className="admin-stack">
              <TextField label="معرّف مجموعة الأقوال المتعارضة" ltr value={claim.disputeId}
                onChange={id => update({ ...claim, disputeId: id.trim() || undefined })} />
              <button className="admin-button" type="button" onClick={() => update({ ...claim, disputeId: "dispute-" + crypto.randomUUID() })}>
                إنشاء مجموعة أقوال
              </button>
              {!!alternatives.length && <ul>{alternatives.map(row => <li key={row.id}>
                <bdi>{dataset.collections.characters.find(person => person.id === row.fromPersonId)?.name.ar ?? row.fromPersonId}</bdi>
                <ProfileEvidence dataset={dataset} label="أدلة القول الآخر" ids={row.citationIds} />
              </li>)}</ul>}
            </div>}
            <div data-studio-field="originalText">
              <TextField label="لفظ المصدر" area value={claim.originalText}
                onChange={value => update({ ...claim, originalText: value.trim() ? value : undefined })} />
            </div>
            <div data-studio-field="validDuring" className="admin-stack">
              <label className="admin-checkbox"><input type="checkbox" checked={!!claim.validDuring}
                onChange={event => update({ ...claim, validDuring: event.target.checked ? unknownDate : undefined })} />
                تحديد فترة العلاقة</label>
              {claim.validDuring && <SourceDate draftKey={claim.id} label="الفترة المذكورة في المصدر" value={claim.validDuring}
                onChange={validDuring => update({ ...claim, validDuring })} />}
            </div>
            <div data-studio-field="citationIds"><ClaimChoices dataset={dataset} label="استشهادات القرابة" ids={claim.citationIds}
              onChange={citationIds => update({ ...claim, citationIds })} /></div>
            <p className="admin-note">معرّف الادعاء <bdi dir="ltr">{claim.id}</bdi></p>
            <button type="button" className="admin-button" onClick={() => onChange(claims.filter(row => row.id !== claim.id))}>
              إزالة ادعاء القرابة
            </button>
          </div>
        </details>;
      })}
      <button type="button" className="admin-button" disabled={!people.length} onClick={() => {
        const metadata = newRecordMetadata("family-" + crypto.randomUUID());
        setNewClaim(metadata.id);
        onChange([...claims, { ...metadata, kind: "parentage", confidence: "unknown",
          fromPersonId: "", toPersonId: personId, citationIds: [] }]);
      }}>إضافة ادعاء قرابة</button>
    </>}
  </EditorSection>;
}
