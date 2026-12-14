import { getTrailById } from '@/lib/long-trails';
import coreGuides from '../../content/data/trail-guides.json';
import moreGuides from '../../content/data/trail-guides-more.json';
import atNpsShelters from '../../content/data/at-nps-shelters.json';
import pctFieldStops from '../../content/data/pct-field-stops.json';
import cdtFieldStops from '../../content/data/cdt-field-stops.json';
import nctFieldStops from '../../content/data/nct-field-stops.json';
import iatFieldStops from '../../content/data/iat-field-stops.json';
import ftFieldStops from '../../content/data/ft-field-stops.json';
import aztFieldStops from '../../content/data/azt-field-stops.json';
import netFieldStops from '../../content/data/net-field-stops.json';
import pntFieldStops from '../../content/data/pnt-field-stops.json';
import phtFieldStops from '../../content/data/pht-field-stops.json';
import ltFieldStops from '../../content/data/lt-field-stops.json';
import ctFieldStops from '../../content/data/ct-field-stops.json';
import jmtFieldStops from '../../content/data/jmt-field-stops.json';
import shtFieldStops from '../../content/data/sht-field-stops.json';
import ouachitaFieldStops from '../../content/data/ouachita-field-stops.json';
import ohtFieldStops from '../../content/data/oht-field-stops.json';
import pinhotiFieldStops from '../../content/data/pinhoti-field-stops.json';
import mstFieldStops from '../../content/data/mst-field-stops.json';
import trtFieldStops from '../../content/data/trt-field-stops.json';
import octFieldStops from '../../content/data/oct-field-stops.json';

export type TrailStopKind = 'highlight' | 'resupply' | 'water' | 'camping';
export type TrailGuideListKind = 'resupply' | 'water' | 'camping';

export type TrailStop = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  kind: TrailStopKind;
  note: string;
  mile?: number;
};

export type TrailGuide = {
  trailId: string;
  synopsis: string;
  bestSeason?: string;
  typicalDuration?: string;
  sourceName?: string;
  sourceUrl?: string;
  stops: TrailStop[];
};

function byMile(stops: TrailStop[]): TrailStop[] {
  return [...stops].sort((a, b) => (a.mile ?? a.lat) - (b.mile ?? b.lat));
}

function attachOfficialFieldStops(guide: TrailGuide): TrailGuide {
  if (guide.trailId === 'at') {
    const field = atNpsShelters as { camping: TrailStop[]; water: TrailStop[] };
    return {
      ...guide,
      stops: [...guide.stops, ...byMile(field.camping), ...byMile(field.water)],
    };
  }
  if (
    guide.trailId === 'pct' ||
    guide.trailId === 'cdt' ||
    guide.trailId === 'nct' ||
    guide.trailId === 'iat' ||
    guide.trailId === 'ft' ||
    guide.trailId === 'azt' ||
    guide.trailId === 'net' ||
    guide.trailId === 'pnt' ||
    guide.trailId === 'pht' ||
    guide.trailId === 'lt' ||
    guide.trailId === 'ct' ||
    guide.trailId === 'jmt' ||
    guide.trailId === 'sht' ||
    guide.trailId === 'ouachita' ||
    guide.trailId === 'oht' ||
    guide.trailId === 'pinhoti' ||
    guide.trailId === 'mst' ||
    guide.trailId === 'trt' ||
    guide.trailId === 'oct'
  ) {
    const field = (
      guide.trailId === 'pct'
        ? pctFieldStops
        : guide.trailId === 'cdt'
          ? cdtFieldStops
          : guide.trailId === 'nct'
            ? nctFieldStops
            : guide.trailId === 'iat'
              ? iatFieldStops
              : guide.trailId === 'ft'
                ? ftFieldStops
                : guide.trailId === 'azt'
                  ? aztFieldStops
                  : guide.trailId === 'net'
                    ? netFieldStops
                    : guide.trailId === 'pnt'
                      ? pntFieldStops
                      : guide.trailId === 'pht'
                        ? phtFieldStops
                        : guide.trailId === 'lt'
                          ? ltFieldStops
                          : guide.trailId === 'ct'
                            ? ctFieldStops
                            : guide.trailId === 'jmt'
                              ? jmtFieldStops
                              : guide.trailId === 'sht'
                                ? shtFieldStops
                                : guide.trailId === 'ouachita'
                                  ? ouachitaFieldStops
                                  : guide.trailId === 'oht'
                                    ? ohtFieldStops
                                    : guide.trailId === 'pinhoti'
                                      ? pinhotiFieldStops
                                      : guide.trailId === 'mst'
                                        ? mstFieldStops
                                        : guide.trailId === 'trt'
                                          ? trtFieldStops
                                          : octFieldStops
    ) as {
      resupply: TrailStop[];
      camping: TrailStop[];
      water: TrailStop[];
    };
    return {
      ...guide,
      stops: [
        ...guide.stops,
        ...byMile(field.resupply),
        ...byMile(field.camping),
        ...byMile(field.water),
      ],
    };
  }
  return guide;
}

const TRAIL_GUIDES: TrailGuide[] = [
  ...(coreGuides as TrailGuide[]),
  ...(moreGuides as TrailGuide[]),
].map(attachOfficialFieldStops);

export function getAllTrailGuides(): TrailGuide[] {
  return TRAIL_GUIDES;
}

export function getTrailGuide(trailId: string): TrailGuide | null {
  return TRAIL_GUIDES.find((g) => g.trailId === trailId) ?? null;
}

export function hasTrailGuide(trailId: string): boolean {
  return TRAIL_GUIDES.some((g) => g.trailId === trailId);
}

function stopKey(stop: TrailStop): string {
  return `${stop.kind}-${stop.name}-${stop.lat.toFixed(3)}-${stop.lng.toFixed(3)}`;
}

function dedupeStops(stops: TrailStop[], minMiles = 2): TrailStop[] {
  const kept: TrailStop[] = [];
  for (const stop of stops) {
    const tooClose = kept.some((k) => {
      const dLat = k.lat - stop.lat;
      const dLng = k.lng - stop.lng;
      return Math.sqrt(dLat * dLat + dLng * dLng) * 69 < minMiles;
    });
    if (!tooClose) kept.push(stop);
  }
  return kept;
}

export function getGuideStopsForTrails(trailIds: string[]): TrailStop[] {
  const stops: TrailStop[] = [];
  const seen = new Set<string>();
  for (const trailId of trailIds) {
    const guide = getTrailGuide(trailId);
    if (!guide) continue;
    for (const stop of guide.stops) {
      const key = stopKey(stop);
      if (seen.has(key)) continue;
      seen.add(key);
      const category = guideListCategory(stop);
      stops.push({
        ...stop,
        id: `${trailId}-${stop.id}`,
        kind: category ?? stop.kind,
      });
    }
  }
  return dedupeStops(stops);
}

export function getGuideStopCounts(trailIds: string[]): {
  resupply: number;
  water: number;
  camping: number;
} {
  const lists = guideListStops(getGuideStopsForTrails(trailIds));
  return {
    resupply: lists.resupply.length,
    water: lists.water.length,
    camping: lists.camping.length,
  };
}

export function getTrailDisplayMeta(trailId: string) {
  const trail = getTrailById(trailId);
  if (!trail) return null;
  return {
    trail,
    guide: getTrailGuide(trailId),
  };
}

export function stopsByKind(stops: TrailStop[], kind: TrailStopKind): TrailStop[] {
  return stops.filter((s) => s.kind === kind);
}

const WATER_IN_GUIDE =
  /\b(water|springs?|creek|river|lake|cache|spigot|hydrant|cistern|tank|well|potable|oasis)\b/i;
const CAMPING_IN_GUIDE =
  /\b(camp(?:s|ing|site|ground)?|shelter|lean-?to|huts?|refuge|refugio|bothy|bivouac|tent(?:ing)?|overnight)\b/i;

function isCampingText(stop: TrailStop): boolean {
  return CAMPING_IN_GUIDE.test(`${stop.name} ${stop.note}`);
}

function isWaterText(stop: TrailStop): boolean {
  return WATER_IN_GUIDE.test(`${stop.name} ${stop.note}`);
}

/** One list per daily need. Towns stay resupply; creeks and caches stay water; nights stay camping. */
export function guideListCategory(stop: TrailStop): TrailGuideListKind | null {
  if (stop.kind === 'resupply') return 'resupply';
  if (stop.kind === 'water') return 'water';
  if (stop.kind === 'camping') return 'camping';
  if (isCampingText(stop)) return 'camping';
  if (isWaterText(stop)) return 'water';
  return null;
}

export function guideListStops(stops: TrailStop[]): Record<TrailGuideListKind, TrailStop[]> {
  const lists: Record<TrailGuideListKind, TrailStop[]> = {
    resupply: [],
    water: [],
    camping: [],
  };
  for (const stop of stops) {
    const category = guideListCategory(stop);
    if (!category) continue;
    lists[category].push(stop);
  }
  return lists;
}
