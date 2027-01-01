import { z } from "zod";
import { historicalDate, ids, stableId } from "./data-values";

const inline = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("text"), text: z.string().min(1).max(12_000),
    bold: z.literal(true).optional(), italic: z.literal(true).optional(), href: z.string().max(2_048).optional() }),
  z.strictObject({ kind: z.literal("citation"), citationIds: ids.min(1).max(24) }),
]);
const line = z.array(inline).min(1).max(200);
const block = z.discriminatedUnion("kind", [
  z.strictObject({ id: stableId, kind: z.literal("paragraph"), content: line }),
  z.strictObject({ id: stableId, kind: z.literal("heading"), level: z.union([z.literal(1), z.literal(2)]), content: line }),
  z.strictObject({ id: stableId, kind: z.literal("quote"), paragraphs: z.array(line).min(1).max(40) }),
  z.strictObject({ id: stableId, kind: z.literal("list"), ordered: z.boolean(), items: z.array(line).min(1).max(40) }),
]);
const document = z.array(block).min(1).max(100);
const lifeDate = z.strictObject({ date: historicalDate, citationIds: ids });
export const characterProfileSchema = z.strictObject({
  biography: z.strictObject({ ar: document, en: document.optional() }).optional(),
  birth: lifeDate.optional(),
  death: lifeDate.optional(),
  // Historical photo when one exists; otherwise a generated calligraphy
  // name plate (generated: true) — never an invented portrait.
  image: z.strictObject({
    url: z.string().min(1).max(2000),
    attribution: z.string().max(500),
    generated: z.boolean().optional(),
  }).optional(),
});

export type CharacterProfileFields = z.infer<typeof characterProfileSchema>;
export type BiographyBlock = z.infer<typeof block>;
export type BiographyInline = z.infer<typeof inline>;
export type BiographyLine = z.infer<typeof line>;

export function biographyLines(block: BiographyBlock): { content: BiographyLine; path: (string | number)[] }[] {
  switch (block.kind) {
    case "list": return block.items.map((content, index) => ({ content, path: ["items", index] }));
    case "quote": return block.paragraphs.map((content, index) => ({ content, path: ["paragraphs", index] }));
    default: return [{ content: block.content, path: ["content"] }];
  }
}

export function profileCitationFields(profile: CharacterProfileFields | undefined) {
  const fields: { path: (string | number)[]; ids: string[] }[] = [];
  for (const key of ["birth", "death"] as const) {
    if (profile?.[key]) fields.push({ path: ["profile", key, "citationIds"], ids: profile[key].citationIds });
  }
  for (const language of ["ar", "en"] as const) {
    profile?.biography?.[language]?.forEach((block, index) => {
      for (const { content, path } of biographyLines(block)) {
        content.forEach((run, position) => {
          if (run.kind === "citation") fields.push({
            path: ["profile", "biography", language, index, ...path, position, "citationIds"], ids: run.citationIds,
          });
        });
      }
    });
  }
  return fields;
}
