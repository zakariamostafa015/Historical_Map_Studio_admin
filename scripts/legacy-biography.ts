import { z } from "zod";
import type { BiographyBlock, BiographyInline, BiographyLine } from "../src/domain/biography";
import { stableId } from "../src/domain/data-values";
import { safeWebLink } from "../src/domain/narrative";

const node = z.strictObject({ type: z.string(), text: z.string().optional(), attrs: z.record(z.string(), z.unknown()).optional(),
  marks: z.array(z.unknown()).optional(), content: z.array(z.unknown()).optional() });
const mark = z.strictObject({ type: z.enum(["bold", "italic", "link"]), attrs: z.strictObject({ href: z.string() }).optional() });
type Anchor = { path: string; sourceId: string };

export function translateLegacyBiography(raw: unknown, resolve: (anchor: Anchor) => string[] | undefined) {
  const anchors: Anchor[] = [];
  const findings: { path: string; detail: string }[] = [];
  const blocks: BiographyBlock[] = [];
  function hold(path: string, detail: string) {
    findings.push({ path, detail });
  }
  function children(raw: unknown, path: string, type: string, max: number) {
    const result = node.safeParse(raw);
    if (result.success) {
      const value = result.data;
      if (value.type === type && value.text === undefined && !value.marks?.length && (!value.attrs || !Object.keys(value.attrs).length) &&
          value.content?.length && value.content.length <= max) return value.content;
    }
    hold(path, `Unsupported or malformed ${type}.`);
    return [];
  }
  function readLine(content: unknown[], path: string): BiographyLine {
    const result: BiographyLine = [];
    if (!content.length || content.length > 200) hold(path, "Invalid biography line size.");
    for (const [index, raw] of content.slice(0, 200).entries()) {
      const address = `${path}/content/${index}`;
      const entry = node.safeParse(raw);
      if (!entry.success) { hold(address, "Malformed inline node."); continue; }
      const value = entry.data;
      if (value.type === "sourceReference" && value.text === undefined && !value.content?.length && !value.marks?.length &&
          value.attrs && Object.keys(value.attrs).length === 1 && stableId.safeParse(value.attrs.sourceId).success) {
        const anchor = { path: address, sourceId: value.attrs.sourceId as string };
        anchors.push(anchor);
        const citationIds = resolve(anchor);
        if (!citationIds?.length || citationIds.length > 24 || new Set(citationIds).size !== citationIds.length ||
            citationIds.some(id => !stableId.safeParse(id).success)) hold(address, "Resolve this position to reviewed claim citations.");
        else result.push({ kind: "citation", citationIds });
        continue;
      }
      if (value.type !== "text" || !value.text?.length || value.text.length > 12_000 || value.content?.length ||
          (value.attrs && Object.keys(value.attrs).length)) { hold(address, "Unsupported inline node."); continue; }
      const run: Extract<BiographyInline, { kind: "text" }> = { kind: "text", text: value.text };
      const used = new Set<string>();
      for (const rawMark of value.marks ?? []) {
        const parsed = mark.safeParse(rawMark);
        if (!parsed.success || used.has(parsed.data.type)) { hold(address, "Unsupported or repeated formatting."); continue; }
        const { type, attrs } = parsed.data;
        used.add(type);
        if (type === "link" && attrs && safeWebLink(attrs.href) && attrs.href.length <= 2048) run.href = attrs.href;
        else if (type !== "link" && !attrs) run[type] = true;
        else hold(address, "Invalid formatting attributes.");
      }
      result.push(run);
    }
    if (!result.some(run => run.kind === "text" && run.text.trim())) hold(path, "The line has no text.");
    return result;
  }
  for (const [index, entry] of children(raw, "/biography", "doc", 100).entries()) {
    const path = `/biography/content/${index}`;
    const parsed = node.safeParse(entry);
    if (!parsed.success) { hold(path, "Malformed biography block."); continue; }
    const value = parsed.data;
    const id = `legacy-block-${index + 1}`;
    if (value.type === "paragraph") blocks.push({ id, kind: "paragraph", content: readLine(children(entry, path, "paragraph", 200), path) });
    else if (value.type === "heading" && value.attrs && Object.keys(value.attrs).length === 1 &&
        (value.attrs.level === 1 || value.attrs.level === 2) && value.text === undefined && !value.marks?.length && value.content) {
      blocks.push({ id, kind: "heading", level: value.attrs.level, content: readLine(value.content, path) });
    } else if (value.type === "blockquote") {
      const paragraphs = children(entry, path, "blockquote", 40).map((child, at) => {
        const address = `${path}/content/${at}`;
        return readLine(children(child, address, "paragraph", 200), address);
      });
      blocks.push({ id, kind: "quote", paragraphs });
    } else if (value.type === "bulletList" || value.type === "orderedList") {
      const items = children(entry, path, value.type, 40).map((item, at) => {
        const address = `${path}/content/${at}`;
        const paragraphs = children(item, address, "listItem", 1);
        const paragraph = `${address}/content/0`;
        return readLine(children(paragraphs[0], paragraph, "paragraph", 200), paragraph);
      });
      blocks.push({ id, kind: "list", ordered: value.type === "orderedList", items });
    } else hold(path, `Unsupported block ${value.type}. Review the original before conversion.`);
  }
  return { anchors, findings, blocks: findings.length ? undefined : blocks };
}
