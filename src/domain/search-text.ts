export function normalizeSearchText(value: string): string {
  return value.normalize("NFKD").toLowerCase().replace(/\p{M}|ـ/gu, "")
    .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي")
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}
