import { createContext } from "react";
import type { Position } from "../domain/data-values";
import type { JourneyPlayback } from "./journey-playback";

export type JourneyFocusRequest = { playback: JourneyPlayback } & (
  { kind: "route"; routeId?: string } | { kind: "locations"; points: Position[] }
);

type JourneyMapFocus = {
  ready: boolean;
  showRoutes: boolean;
  showIllustrative: boolean;
  requestFocus: (request: JourneyFocusRequest) => void;
};

export const JourneyMapFocusContext = createContext<JourneyMapFocus | null>(null);
