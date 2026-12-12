export function editorOrigin(environment: string | undefined, port: string | undefined): string | undefined {
  if (environment !== "development" || !port || !/^\d{1,5}$/.test(port) || Number(port) < 1024 || Number(port) > 65535) return;
  return `http://127.0.0.1:${Number(port)}`;
}
