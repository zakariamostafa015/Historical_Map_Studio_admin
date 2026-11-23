type Outcome = "loading" | "ready" | "failed";
export type RasterStatus = "loading" | "ready" | "partial" | "unavailable" | "outside";

export class RasterRequests {
  private tiles = new Map<string, { outcome: Outcome }>();

  begin(key: string) {
    const request = { outcome: "loading" as Outcome };
    this.tiles.set(key, request);

    return (outcome: Outcome | "canceled") => {
      if (this.tiles.get(key) !== request) return;
      if (outcome === "canceled") this.tiles.delete(key);
      else request.outcome = outcome;
    };
  }

  status(visibleKeys: string[]): RasterStatus {
    let ready = false;
    let failed = false;
    for (const key of visibleKeys) {
      const outcome = this.tiles.get(key)?.outcome;
      if (outcome === "loading") return "loading";
      if (outcome === "ready") ready = true;
      if (outcome === "failed") failed = true;
    }
    if (failed) return ready ? "partial" : "unavailable";
    return ready ? "ready" : "loading";
  }
}
