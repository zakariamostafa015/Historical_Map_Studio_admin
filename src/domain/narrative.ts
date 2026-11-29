import { webUrl } from "./data-values";

type Inline = { text: string; mark?: "strong" | "emphasis"; href?: string };
export type NarrativeBlock = { type: "heading" | "paragraph" | "item"; content: Inline[] };

export function safeWebLink(value: string | undefined): string | undefined {
  if (!value || !/^https?:\/\//i.test(value) || /[\s\\\u0000-\u001f\u007f]/u.test(value)) return;
  const parsed = webUrl.safeParse(value);
  if (parsed.success) return parsed.data;
}

// A small text syntax for native textareas. Everything outside the allowlist is text.
export function parseNarrative(value: string): NarrativeBlock[] | undefined {
  if (value.length > 12_000) return;
  const blocks: NarrativeBlock[] = [];
  for (const raw of value.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const heading = /^#{1,3}\s+/.exec(line);
    const item = /^[-*]\s+/.exec(line);
    const body = line.slice((heading ?? item)?.[0].length ?? 0);
    if (!body) continue;
    const content: Inline[] = [];
    let cursor = 0;
    for (const token of body.matchAll(/\[([^\]\r\n]+)\]\(([^)\r\n]*)\)|\*\*([^*\r\n]+)\*\*|\*([^*\r\n]+)\*/g)) {
      if (token.index > cursor) content.push({ text: body.slice(cursor, token.index) });
      if (token[1] !== undefined) {
        const href = safeWebLink(token[2]);
        if (!href) return;
        content.push({ text: token[1], href });
      } else if (token[3]) content.push({ text: token[3], mark: "strong" });
      else content.push({ text: token[4], mark: "emphasis" });
      cursor = token.index + token[0].length;
    }
    if (cursor < body.length) content.push({ text: body.slice(cursor) });
    blocks.push({ type: heading ? "heading" : item ? "item" : "paragraph", content });
  }
  return blocks;
}
