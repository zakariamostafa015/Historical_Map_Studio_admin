import { validateDataset } from "../../domain/data-validation";
import schemaVersion from "../../../data/schema-version.json";
import maps from "../../../data/maps.json";
import mapStyles from "../../../data/map-styles.json";
import labelStyles from "../../../data/label-styles.json";
import regions from "../../../data/regions.json";
import locations from "../../../data/locations.json";
import locationNames from "../../../data/location-names.json";
import characters from "../../../data/characters.json";
import events from "../../../data/events.json";
import eventParticipants from "../../../data/event-participants.json";
import eventLocations from "../../../data/event-locations.json";
import routes from "../../../data/routes.json";
import routeSegments from "../../../data/route-segments.json";
import sharedRouteLegs from "../../../data/shared-route-legs.json";
import routeWaypoints from "../../../data/route-waypoints.json";
import personLocations from "../../../data/person-locations.json";
import routeEventLinks from "../../../data/route-event-links.json";
import sources from "../../../data/sources.json";
import citations from "../../../data/citations.json";
import media from "../../../data/media.json";
import editorialReviews from "../../../data/editorial-reviews.json";
import settings from "../../../data/settings.json";
import externalIdentityBindings from "../../../data/external-identity-bindings.json";
import relationshipClaims from "../../../data/relationship-claims.json";
import eventRelations from "../../../data/event-relations.json";
import routeStopEventLinks from "../../../data/route-stop-event-links.json";
import homeCurations from "../../../data/home-curations.json";

// The single canonical dataset lives in data/. Explicit imports keep it in
// the server build without reading the local editing workspace or exposing
// data files as static assets. Every phase adds records here, in the open.
const checked = validateDataset({
  ...schemaVersion,
  collections: {
    maps,
    "map-styles": mapStyles,
    "label-styles": labelStyles,
    regions,
    locations,
    "location-names": locationNames,
    characters,
    events,
    "event-participants": eventParticipants,
    "event-locations": eventLocations,
    routes,
    "route-segments": routeSegments,
    "shared-route-legs": sharedRouteLegs,
    "route-waypoints": routeWaypoints,
    "person-locations": personLocations,
    "route-event-links": routeEventLinks,
    sources,
    citations,
    media,
    "editorial-reviews": editorialReviews,
    settings,
    "external-identity-bindings": externalIdentityBindings,
    "relationship-claims": relationshipClaims,
    "event-relations": eventRelations,
    "route-stop-event-links": routeStopEventLinks,
    "home-curations": homeCurations,
  },
});

if (!checked.ok) throw new Error("Invalid Studio dataset. Run npm run validate:data for field errors.");
export const studioSeed = checked.data;
