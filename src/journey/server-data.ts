// Server-only loader: the canonical dataset enters through the existing
// seed/service layer; React components receive the journey DTO only.
import { studioSeed } from "../services/studio/seed";
import { buildJourneyData, type JourneyData } from "./model";

export function journeyData(): JourneyData {
  return buildJourneyData(
    studioSeed.collections as unknown as Record<string, Record<string, unknown>[]>,
  );
}
