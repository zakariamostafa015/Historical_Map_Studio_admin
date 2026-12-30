import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { projectHome, homeRecord, homeMediaRights, type FeaturedHomeItem } from "../domain/home-curation";
import { homeCurationCollection, homeCurationId, homeCurationLimit, homeCurationSchema, homeIcons, homeTargetCollections,
  type HomeCuration, type HomeIcon, type HomePlacement, type HomeStep, type HomeTarget, type HomeVisual } from "../domain/home-curation-schema";
import { canonicalJson } from "../domain/data-transfer";
import type { DataIssue } from "../domain/data-validation";
import type { StudioDataset } from "../domain/studio-data";
import { HomeFeatures, HomeVisual as PreviewArtwork } from "../shared/home-features";
import { HistoricalEvidence } from "../shared/historical-evidence";
import { collectionLabels } from "./record-discovery";
import { ClaimChoices } from "./workbench-fields";
import type { AdminDraft } from "./use-admin-draft";
import type { StudioSnapshot } from "../services/studio/protocol";

type FieldPath = (string | number)[];
type Translation = { ar: string; en?: string };
const labels: Record<HomeIcon, string> = {
  book: "كتاب", calendar: "تقويم", compass: "بوصلة", flag: "راية", mountain: "جبل",
  pin: "موضع", route: "مسار", user: "شخصية", users: "قرابة",
};
const previewScopes = { working: "نسخة العمل", saved: "المسودة المحفوظة", review: "قيد المراجعة", published: "النسخة المنشورة" };
const issueLabels: Record<string, string> = {
  target_unpublished: "اختر سجلًا مؤهّلًا للظهور في النسخة المنشورة.",
  citation_missing: "أضف مصدرًا ظاهرًا وموضعًا محددًا للاستشهاد.",
  dependency_invalid: "أكمل دليل السجل أو اختر خطوتين مؤهّلتين على الأقل.",
  media_embed_denied: "اختر رمزًا أو صورة ذات إذن للتضمين مع استشهاد بالترخيص.",
};

function Copy({ label, value, onChange, limit, required }: {
  label: string; value?: Translation; onChange: (value?: Translation) => void; limit: number; required?: boolean;
}) {
  const translation = value ?? { ar: "" };
  const Arabic = limit > 180 ? "textarea" : "input";
  return <div className="admin-curation-copy">
    <label className="admin-field">{label} <span>({translation.ar.length}/{limit})</span>
      <Arabic required={required} maxLength={limit} value={translation.ar}
        onChange={event => onChange(event.target.value || translation.en ? { ...translation, ar: event.target.value } : undefined)} />
    </label>
    <label className="admin-field">{label} · الإنجليزية (اختياري)
      <Arabic dir="ltr" lang="en" maxLength={limit} value={translation.en ?? ""}
        onChange={event => onChange(event.target.value || translation.ar ? { ...translation, en: event.target.value || undefined } : undefined)} />
    </label>
  </div>;
}

function Target({ value, dataset, onChange }: { value: HomeTarget; dataset: StudioDataset; onChange: (value: HomeTarget) => void }) {
  return <div className="admin-curation-copy">
    <label className="admin-field">نوع السجل<select value={value.collection}
      onChange={event => onChange({ collection: event.target.value as HomeTarget["collection"], id: "" })}>
      {homeTargetCollections.map(collection => <option key={collection} value={collection}>{collectionLabels[collection]}</option>)}
    </select></label>
    <label className="admin-field">السجل المرتبط<select required value={value.id}
      onChange={event => onChange({ ...value, id: event.target.value })}>
      <option value="">اختر سجلًا</option>
      {dataset.collections[value.collection].map(row => <option key={row.id} value={row.id}>
        {("title" in row ? row.title : row.name).ar} · {row.id}
      </option>)}
    </select></label>
  </div>;
}

function CopyEvidence({ dataset, availableMedia, value, onChange, path }: {
  dataset: StudioDataset; value: { citationIds?: string[]; visual?: HomeVisual };
  availableMedia: ReadonlySet<string>;
  onChange: (value: { citationIds?: string[]; visual?: HomeVisual }) => void; path: FieldPath;
}) {
  const { citationIds, visual } = value;
  const icon = visual?.kind === "icon" ? visual.key : visual?.fallbackIcon ?? "compass";
  return <details className="admin-change">
    <summary>الرمز أو الصورة والاستشهادات</summary>
    <div className="admin-stack" data-home-field={[...path, "visual"].join(".")}>
      <label className="admin-field">العرض<select value={visual?.kind ?? ""} onChange={event => {
        const mode = event.target.value;
        onChange({ citationIds, visual: mode === "icon" ? { kind: "icon", key: icon } :
          mode === "media" ? { kind: "media", mediaId: "", alt: { ar: "" }, fallbackIcon: icon } : undefined });
      }}>
        <option value="">رمز الفئة</option><option value="icon">رمز مختار</option><option value="media">صورة من سجل الوسائط</option>
      </select></label>
      {visual && <label className="admin-field">{visual.kind === "media" ? "الرمز عند تعذّر عرض الصورة" : "الرمز"}
        <select value={icon} onChange={event => onChange({ citationIds, visual: visual.kind === "media"
          ? { ...visual, fallbackIcon: event.target.value as HomeIcon } : { ...visual, key: event.target.value as HomeIcon } })}>
          {homeIcons.map(key => <option value={key} key={key}>{labels[key]}</option>)}
        </select>
      </label>}
      {visual?.kind === "media" && <>
        <label className="admin-field">الصورة<select required value={visual.mediaId}
          onChange={event => onChange({ citationIds, visual: { ...visual, mediaId: event.target.value } })}>
          <option value="">اختر صورة مسموحًا بتضمينها</option>
          {dataset.collections.media.map(row => {
            const allowed = availableMedia.has(row.id);
            return <option key={row.id} value={row.id} disabled={!allowed}>{row.title.ar}{allowed ? "" : " · إذن التضمين غير متاح"}</option>;
          })}
        </select></label>
        <Copy label="وصف الصورة" value={visual.alt} limit={180} required
          onChange={alt => onChange({ citationIds, visual: { ...visual, alt: alt ?? { ar: "" } } })} />
        {visual.mediaId && !homeMediaRights(dataset, visual.mediaId) && <button type="button" className="admin-button"
          onClick={() => onChange({ citationIds, visual: { kind: "icon", key: visual.fallbackIcon } })}>اختر الرمز</button>}
      </>}
    </div>
    <div className="admin-stack" data-home-field={[...path, "citationIds"].join(".")}>
      <p>استشهد بما يدعم الادعاءات التاريخية في نص المختارات.</p>
      <ClaimChoices required={false} dataset={dataset} ids={citationIds ?? []}
        onChange={ids => onChange({ citationIds: ids.length ? ids : undefined, visual })} />
    </div>
  </details>;
}

function Row({ title, id, position, count, onMove, onRemove, children, path }: {
  title: string; id: string; position: number; count: number; onMove: (offset: number) => void;
  onRemove: () => void; children: ReactNode; path: FieldPath;
}) {
  function reposition(offset: number, button: HTMLButtonElement) {
    onMove(offset);
    requestAnimationFrame(() => button.focus({ preventScroll: true }));
  }
  return <details className="admin-change admin-curation-row" data-home-field={path.join(".")} data-home-row={id}>
    <summary>{title} <bdi dir="ltr">{id}</bdi></summary>
    <div className="admin-actions">
      <button type="button" className="admin-button" aria-label={`قدّم ${title}`} aria-disabled={position === 0}
        onClick={event => { if (position) reposition(-1, event.currentTarget); }}>تقديم</button>
      <button type="button" className="admin-button" aria-label={`أخّر ${title}`} aria-disabled={position === count - 1}
        onClick={event => { if (position < count - 1) reposition(1, event.currentTarget); }}>تأخير</button>
      <button type="button" className="admin-button" aria-label={`أزل ${title}`} onClick={onRemove}>إزالة</button>
    </div>
    {children}
  </details>;
}

function move<T>(rows: T[], index: number, offset: number) {
  const updated = rows.slice();
  const [row] = updated.splice(index, 1);
  updated.splice(index + offset, 0, row);
  return updated;
}

function emptyTarget(): HomeTarget {
  return { collection: "characters", id: "" };
}

function Preview({ items, dataset, media }: { items: FeaturedHomeItem[]; dataset: StudioDataset; media: ReadonlySet<string> }) {
  const [choice, setChoice] = useState<{ id: string; step: number }>();
  const item = items.find(row => row.id === choice?.id);
  const step = item?.kind === "path" ? item.steps[choice?.step ?? 0] : undefined;
  return <div className="admin-stack">
    {!items.length && <p>تظهر واجهة البحث والأطلس دون مختارات في هذه النسخة.</p>}
    <HomeFeatures items={items} dataset={dataset} allowImages={media} emphasizeFirst onChoose={row => setChoice({ id: row.id, step: 0 })} />
    {item && <section className="admin-stack" aria-label="معاينة المختار">
      <h4>{step?.title ?? item.title}</h4>
      {step && <><PreviewArtwork artwork={step.artwork} allowImages={!!step.artwork.media && media.has(step.artwork.media.url)} />
        <p>{step.description}</p></>}
      <HistoricalEvidence ids={step?.citationIds ?? item.citationIds} dataset={dataset} exact />
      {item.kind === "path" && choice && <div className="admin-actions">
        <button type="button" className="admin-button" onClick={() => setChoice({ id: item.id, step: choice.step - 1 })}
          disabled={choice.step === 0}>الخطوة السابقة</button>
        <button type="button" className="admin-button" onClick={() => setChoice({ id: item.id, step: choice.step + 1 })}
          disabled={choice.step >= item.steps.length - 1}>الخطوة التالية</button>
      </div>}
    </section>}
  </div>;
}

export function HomeCurationEditor({ state, onDirty, onReview, focusIssue }: {
  state: AdminDraft; onDirty: (dirty: boolean) => void; onReview: () => void; focusIssue: (issue: DataIssue) => void;
}) {
  const { dataset, confirmed, published } = state;
  const [edit, setEdit] = useState<{ home: HomeCuration; base: StudioDataset }>();
  const [scope, setScope] = useState<keyof typeof previewScopes>("working");
  const [pane, setPane] = useState<"edit" | "preview">("edit");
  const [width, setWidth] = useState<"phone" | "desktop">("phone");
  const [notice, setNotice] = useState("");
  const [formIssues, setFormIssues] = useState<DataIssue[]>([]);
  const [reviewRead, setReviewRead] = useState<{ revision: number; snapshot?: StudioSnapshot }>();
  const dialog = useRef<HTMLDialogElement>(null);
  const readDraftRevision = state.readDraftRevision;
  const id = useId();
  const review = confirmed?.reviews?.find(decision => decision.target.collection === homeCurationCollection &&
    decision.status === "in-review" && state.decisions.has(`home-curations/${decision.target.id}/${decision.target.revision}/upsert`));
  const reviewRevision = review && confirmed?.history?.findLast(entry => entry.operation === "review" && entry.at === review.at)?.draftRevision;
  useEffect(() => {
    if (scope !== "review" || reviewRevision === undefined || reviewRevision === confirmed?.revision) return;
    const controller = new AbortController();
    void readDraftRevision(reviewRevision, controller.signal).then(
      snapshot => { if (!controller.signal.aborted) setReviewRead({ revision: reviewRevision, snapshot }); },
      () => { if (!controller.signal.aborted) setReviewRead({ revision: reviewRevision }); },
    );
    return () => controller.abort();
  }, [scope, reviewRevision, confirmed?.revision, readDraftRevision]);
  if (!dataset) return null;
  const now = new Date().toISOString();
  const saved = homeRecord(dataset);
  const home = edit?.home ?? saved ?? { id: homeCurationId, schemaVersion: 1, createdAt: now, updatedAt: now, revision: 1, items: [] };
  function candidate(base: StudioDataset, value: HomeCuration): StudioDataset {
    return { ...base, collections: { ...base.collections, [homeCurationCollection]: [value] } };
  }
  const exactReview = reviewRevision === undefined ? undefined : reviewRevision === confirmed?.revision ? confirmed :
    reviewRead?.revision === reviewRevision ? reviewRead?.snapshot : undefined;
  const source = scope === "review" ? exactReview : scope === "published" ? published : confirmed;
  const current = scope === "working" && edit ? candidate(edit.base, home) : scope === "working" ? dataset : source?.dataset;
  const projected = current && projectHome(current);
  const eligibility = projectHome(edit ? candidate(edit.base, home) : dataset);
  const locked = !state.writable || dataset.schemaVersion !== 7 || state.busy || !!state.conflict;
  const availableMedia = new Set(dataset.collections.media.filter(asset => {
    const grant = homeMediaRights(dataset, asset.id);
    if (!grant) return false;
    const liveGrant = published && homeMediaRights(published.dataset, asset.id);
    const savedGrant = confirmed && homeMediaRights(confirmed.dataset, asset.id);
    return canonicalJson(grant) === canonicalJson(liveGrant) || (canonicalJson(grant) === canonicalJson(savedGrant) &&
      state.decisions.get(`media/${asset.id}/${asset.revision}/upsert`)?.status === "approved");
  }).map(asset => asset.id));
  const previewMedia = new Set(current ? current.collections.media.filter(asset => {
    const rights = homeMediaRights(dataset, asset.id);
    return availableMedia.has(asset.id) && canonicalJson(rights) === canonicalJson(homeMediaRights(current, asset.id));
  }).map(asset => asset.url) : []);

  function update(items: HomePlacement[]) {
    if (!dataset) return;
    const next = { ...home, items };
    setEdit({ home: next, base: edit?.base ?? dataset });
    onDirty(true);
    setFormIssues([]);
  }
  function changeItem(index: number, item: HomePlacement) {
    update(home.items.map((row, i) => i === index ? item : row));
  }
  function changeStep(index: number, row: Extract<HomePlacement, { kind: "path" }>, step: number, value: HomeStep) {
    changeItem(index, { ...row, steps: row.steps.map((current, i) => i === step ? value : current) });
  }
  function stage() {
    if (!edit) return;
    const parsed = homeCurationSchema.safeParse(home);
    if (!parsed.success) {
      setFormIssues(parsed.error.issues.map(issue => ({ collection: homeCurationCollection, recordId: home.id, code: issue.code,
        message: "راجع قيمة الحقل.", path: issue.path.filter(part => typeof part !== "symbol") })));
      return;
    }
    if (state.stageCuration(candidate(edit.base, parsed.data), edit.base)) {
      setEdit(undefined);
      onDirty(false);
      setNotice("أُضيفت المختارات إلى تغييرات نسخة العمل.");
    }
  }

  return <div className="admin-curation-workspace admin-stack" data-curation-pane={pane} data-studio-record={homeCurationId}>
    <div className="admin-actions admin-curation-tabs" role="group" aria-label="عرض المختارات">
      <button type="button" className="admin-button" aria-controls={id + "-edit"} aria-pressed={pane === "edit"} onClick={() => setPane("edit")}>التحرير</button>
      <button type="button" className="admin-button" aria-controls={id + "-preview"} aria-pressed={pane === "preview"} onClick={() => setPane("preview")}>معاينة الزائر</button>
    </div>
    <section className="admin-stack admin-curation-editor" id={id + "-edit"}>
      {dataset.schemaVersion !== 7 && <p>تتوفر مختارات الأطلس بعد تفعيل الإصدار السابع في مساحة عمل مخوّلة.</p>}
      <fieldset className="admin-stack" disabled={locked}>
        <legend>المختارات وترتيب ظهورها</legend>
        {home.items.map((item, index) => {
          const path = ["items", index];
          const title = item.title?.ar || `المختار ${(index + 1).toLocaleString("ar")}`;
          return <Row key={item.id} path={path} title={title} id={item.id} position={index} count={home.items.length}
            onRemove={() => update(home.items.filter(row => row.id !== item.id))}
            onMove={offset => { update(move(home.items, index, offset)); setNotice(`${title} في الموضع ${index + offset + 1}.`); }}>
            <div className="admin-stack" data-home-field={[...path, "title"].join(".")}>
              <Copy label="العنوان" value={item.title} required={item.kind === "path"} limit={120}
                onChange={value => changeItem(index, item.kind === "path" ? { ...item, title: value ?? { ar: "" } } : { ...item, title: value })} />
            </div>
            <div className="admin-stack" data-home-field={[...path, "description"].join(".")}>
              <Copy label="الوصف" value={item.description} limit={280} onChange={description => changeItem(index, { ...item, description })} />
            </div>
            {item.kind === "record" && <div data-home-field={[...path, "target"].join(".")}>
              <Target value={item.target} dataset={dataset} onChange={target => changeItem(index, { ...item, target })} />
            </div>}
            <CopyEvidence dataset={dataset} availableMedia={availableMedia} value={item}
              onChange={copy => changeItem(index, { ...item, ...copy })} path={path} />
            {item.kind === "path" && <fieldset className="admin-stack" data-home-field={[...path, "steps"].join(".")}>
              <legend>ترتيب الاستكشاف</legend>
              {item.steps.map((step, displayIndex) => {
                const field = [...path, "steps", displayIndex];
                const label = step.introduction.ar || `الخطوة ${(displayIndex + 1).toLocaleString("ar")}`;
                return <Row key={step.id} title={label} path={field} id={step.id} position={displayIndex} count={item.steps.length}
                  onRemove={() => changeItem(index, { ...item, steps: item.steps.filter(row => row.id !== step.id) })}
                  onMove={offset => { changeItem(index, { ...item, steps: move(item.steps, displayIndex, offset) });
                    setNotice(`نُقلت الخطوة إلى الموضع ${displayIndex + offset + 1}.`); }}>
                  <div data-home-field={[...field, "target"].join(".")}>
                    <Target dataset={dataset} value={step.target} onChange={target => changeStep(index, item, displayIndex, { ...step, target })} />
                  </div>
                  <div data-home-field={[...field, "introduction"].join(".")}>
                    <Copy label="مقدمة الخطوة" value={step.introduction} limit={280} required onChange={value =>
                      changeStep(index, item, displayIndex, { ...step, introduction: value ?? { ar: "" } })} />
                  </div>
                  <CopyEvidence dataset={dataset} availableMedia={availableMedia} value={step} path={field}
                    onChange={copy => changeStep(index, item, displayIndex, { ...step, ...copy })} />
                </Row>;
              })}
              <button type="button" className="admin-button" disabled={item.steps.length >= homeCurationLimit}
                onClick={() => changeItem(index, { ...item, steps: [...item.steps,
                  { id: `step-${crypto.randomUUID()}`, target: emptyTarget(), introduction: { ar: "" } }] })}>إضافة خطوة</button>
            </fieldset>}
          </Row>;
        })}
        <div className="admin-actions">
          <button type="button" className="admin-button" disabled={home.items.length >= homeCurationLimit}
            onClick={() => update([...home.items, { kind: "record", id: `item-${crypto.randomUUID()}`, target: emptyTarget() }])}>إضافة سجل</button>
          <button type="button" className="admin-button" disabled={home.items.length >= homeCurationLimit}
            onClick={() => update([...home.items, { kind: "path", id: `path-${crypto.randomUUID()}`, title: { ar: "" }, steps: [] }])}>إضافة مسار استكشاف</button>
        </div>
        <div className="admin-actions">
          <button type="button" className="admin-button admin-primary" disabled={!edit || canonicalJson(saved?.items ?? []) === canonicalJson(home.items)}
            onClick={stage}>أضف إلى التغييرات</button>
          {edit && <button type="button" className="admin-button" onClick={() => { setEdit(undefined); onDirty(false); setFormIssues([]); }}>تجاهل مدخلات المختارات</button>}
        </div>
      </fieldset>
      {notice && <p role="status">{notice}</p>}
      {[...formIssues, ...eligibility.issues].map((issue, index) => <button type="button" className="admin-button"
        key={issue.path.join(".") + index} onClick={() => focusIssue(issue)}>{issueLabels[issue.code] ?? issue.message}
        {typeof issue.path[1] === "number" && <bdi dir="ltr"> {home.items[issue.path[1]]?.id}</bdi>}
      </button>)}
      <div className="admin-actions">
        {state.dirty && <button type="button" className="admin-button admin-primary" disabled={!state.canSave || !!edit}
          onClick={() => void state.save()}>حفظ المسودة</button>}
        <button className="admin-button" type="button" onClick={onReview}>التغييرات والمراجعة</button>
      </div>
    </section>
    <section className="admin-stack admin-curation-preview" id={id + "-preview"}>
      <div className="admin-curation-copy">
        <label className="admin-field">المعاينة<select value={scope} onChange={event => setScope(event.target.value as typeof scope)}>
          {Object.entries(previewScopes).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select></label>
        <label className="admin-field">عرض المعاينة<select value={width} onChange={event => setWidth(event.target.value as typeof width)}>
          <option value="phone">هاتف</option><option value="desktop">سطح المكتب</option>
        </select></label>
      </div>
      {projected && current ? <>
        <p>{previewScopes[scope]} · المراجعة <bdi>{source?.revision ?? "—"}</bdi>{scope === "working" && (edit || state.dirty) && " · مدخلات غير محفوظة"}</p>
        <button type="button" className="admin-button" onClick={() => dialog.current?.showModal()}>افتح هذه المعاينة</button>
        <div className="admin-curation-preview-frame" data-preview-width={width}>
          <Preview key={scope + ":" + source?.revision} dataset={current} items={projected.items} media={previewMedia} />
        </div>
        <dialog ref={dialog} className="admin-curation-preview-dialog" data-preview-width={width} aria-labelledby={id + "-dialog"}>
          <div className="admin-stack"><h3 id={id + "-dialog"}>{previewScopes[scope]}</h3>
            <button type="button" className="admin-button" onClick={() => dialog.current?.close()}>إغلاق المعاينة</button>
            <Preview key={"open:" + scope + ":" + source?.revision} dataset={current} items={projected.items} media={new Set()} />
          </div>
        </dialog>
      </> : <p role="status">لا توجد مراجعة متاحة لهذا العرض.</p>}
    </section>
  </div>;
}
