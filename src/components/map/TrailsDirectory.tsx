'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { LONG_TRAILS, TRAIL_REGIONS, getTrailById, type LongTrail } from '@/lib/long-trails';
import { getTrailGuide, guideListStops, type TrailGuide, type TrailStop } from '@/lib/trail-guides';
import {
  DIFFICULTY_HINT,
  DIFFICULTY_LABEL,
  getTrailDifficulty,
  type TrailDifficulty,
} from '@/lib/trail-difficulty';

const DIFFICULTY_CLASS: Record<TrailDifficulty, string> = {
  easier: 'bg-emerald-100 text-emerald-900',
  moderate: 'bg-amber-100 text-amber-900',
  challenging: 'bg-orange-100 text-orange-900',
  expert: 'bg-rose-100 text-rose-900',
};

function DifficultyBadge({ trailId }: { trailId: string }) {
  const difficulty = getTrailDifficulty(trailId);
  return (
    <span
      className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${DIFFICULTY_CLASS[difficulty]}`}
    >
      {DIFFICULTY_LABEL[difficulty]}
    </span>
  );
}

function GuideStops({
  title,
  stops,
  emptyHint,
}: {
  title: string;
  stops: TrailStop[];
  emptyHint?: string;
}) {
  if (stops.length === 0) {
    if (!emptyHint) return null;
    return (
      <section>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-stone-500 mb-2">
          {title}
        </h3>
        <p className="text-sm text-stone-600">{emptyHint}</p>
      </section>
    );
  }
  const sorted = [...stops].sort((a, b) => {
    if (a.mile != null && b.mile != null) return a.mile - b.mile || a.lat - b.lat;
    if (a.mile != null) return -1;
    if (b.mile != null) return 1;
    return a.lat - b.lat;
  });
  return (
    <section>
      <h3 className="text-xs font-semibold uppercase tracking-wide text-stone-500 mb-2">
        {title} ({sorted.length})
      </h3>
      <ul className="space-y-2">
        {sorted.map((stop) => (
          <li key={stop.id} className="rounded-lg border border-stone-200 bg-white p-3">
            <p className="text-sm font-medium text-stone-900">
              {stop.name}
              {stop.mile != null && (
                <span className="font-normal text-stone-500"> · ~mi {stop.mile.toLocaleString()}</span>
              )}
            </p>
            <p className="text-sm text-stone-600 mt-0.5 leading-snug">{stop.note}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function TrailDetail({
  trail,
  guide,
  onBack,
}: {
  trail: LongTrail;
  guide: TrailGuide | null;
  onBack: () => void;
}) {
  const difficulty = getTrailDifficulty(trail.id);
  const lists = guide ? guideListStops(guide.stops) : null;
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="text-sm text-stone-600 hover:text-stone-900"
      >
        ← All trails
      </button>
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="h-3 w-3 rounded-full" style={{ backgroundColor: trail.color }} />
          <h2 className="text-xl font-bold text-stone-900">
            {trail.abbrev} · {trail.name}
          </h2>
          <DifficultyBadge trailId={trail.id} />
        </div>
        <p className="text-sm text-stone-500">
          {trail.region} · {trail.miles.toLocaleString()} mi · {trail.termini[0]} to {trail.termini[1]}
        </p>
        <p className="text-sm text-stone-600">{DIFFICULTY_HINT[difficulty]}</p>
      </header>

      {guide ? (
        <div className="space-y-4">
          <p className="text-stone-800 leading-relaxed">{guide.synopsis}</p>
          <p className="text-sm text-stone-500">
            {guide.bestSeason && <span>Season: {guide.bestSeason}</span>}
            {guide.bestSeason && guide.typicalDuration && ' · '}
            {guide.typicalDuration}
          </p>
          {guide.sourceUrl && (
            <p className="text-sm">
              <a
                href={guide.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-emerald-800 underline underline-offset-2 hover:text-emerald-950"
              >
                Official guide{guide.sourceName ? `: ${guide.sourceName}` : ''}
              </a>
            </p>
          )}
          <GuideStops
            title="Resupply"
            stops={lists?.resupply ?? []}
            emptyHint={
              trail.id === 'mst'
                ? 'No resupply pins. The free segment profiles name towns and do not publish store coordinates or street addresses. The paid segment guides, which list post offices, were not copied.'
                : 'No town stops in this guide yet. Open the official guide for the full resupply notes.'
            }
          />
          <GuideStops
            title="Water"
            stops={lists?.water ?? []}
            emptyHint={
              trail.id === 'ft'
                ? 'No drinking sources are listed. The Forest Service map has no water layer, and the paid Data Book is not used here. Treat surface water unless a sign says it is potable. A source can be seasonal.'
                : trail.id === 'net'
                  ? 'No drinking sources are listed. The association says there is not a guide to water sources, and this list does not add springs or brooks. Treat or filter any water you collect. Ridge water is seasonal and limited, especially in summer and fall. Flow is not checked.'
                  : trail.id === 'pnt'
                    ? 'No drinking sources are listed. The association does not publish a drinking-water chart, and this list does not add springs, creeks, or lakes. Treat or filter any water you collect. Flow is not checked, and a source can be seasonal.'
                    :               trail.id === 'ct'
                      ? 'No drinking sources are listed. The foundation says water is common on most of the trail, and the mile-by-mile chart is in the paid databook and guidebook, which are not copied here. The water page names three long dry stretches: 14.3 miles on segments 2 and 3, 11.1 miles in the Cochetopa Hills on segments 18 and 19, and about 22 miles on segments 26 and 27. Treat water you collect unless a sign marks it potable. Flow is not checked, and a source can be seasonal.'
                      : trail.id === 'jmt'
                        ? 'No drinking sources are listed. The Pacific Crest Trail Association says the John Muir Trail map sets show sources, and those sets are not copied here. The association pages used here do not publish a drinking-water chart. The Forest Service says potable water is available at Whitney Portal, the exit trailhead past the summit. Treat water you collect unless a sign marks it potable. Flow is not checked, and a source can be seasonal.'
                        : trail.id === 'sht'
                          ? 'No drinking sources are listed. The mile-by-mile chart is in the paid guidebook and databook, which are not copied here. The association says most designated sites are near a natural source, and that river and lake water must be treated. Smaller sources can dry up in late summer. The Judge C.R. Magney section page says that trailhead has drinking water. Flow is not checked, and a source can be seasonal.'
                          : 'No named water in this guide yet. Daily water is usually a few miles apart on trail, not in town.'
            }
          />
          <GuideStops
            title="Camping"
            stops={lists?.camping ?? []}
            emptyHint={
              trail.id === 'ct'
                ? 'No designated sites are listed. The foundation does not publish a free campsite chart, and the guidebook site notes are not copied here. Nights on national forest land are dispersed. The Forest Service says camping and fires are not permitted on the first 6.7 miles, in Waterton Canyon. Check the ranger district on the segment page before you stay.'
                : trail.id === 'sht'
                  ? 'No designated sites are listed. The association says there are 94 sites and that camping off those sites is prohibited. The named chart is in the paid guidebook, databook, and map series, which are not copied here. Sites need no permit, fee, or reservation, and they must be shared. One association site is a third of a mile north of the southern terminus, and there are no other association sites through Duluth. State park sites need a reservation and a fee. The Jay Cooke section names Lost Lake, Ash Ridge, High Landing, and Silver Creek. The Judge C.R. Magney section says that park has 36 fee sites.'
                  : 'No shelters, huts, or campsites in this guide yet. Open the official guide for overnight sites.'
            }
          />
        </div>
      ) : (
        <p className="text-stone-600">No written guide for this trail yet.</p>
      )}

      <p className="text-sm text-stone-600">
        Want to stitch a route on the map?{' '}
        <Link href="/map?tab=planner" className="font-medium text-emerald-800 underline underline-offset-2">
          Open Plan Routes
        </Link>
      </p>
    </div>
  );
}

type TrailsDirectoryProps = {
  initialTrailId?: string | null;
  onSelectTrail: (id: string | null) => void;
};

export function TrailsDirectory({ initialTrailId = null, onSelectTrail }: TrailsDirectoryProps) {
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(initialTrailId);

  useEffect(() => {
    setSelectedId(initialTrailId);
  }, [initialTrailId]);

  const selectedTrail = selectedId ? getTrailById(selectedId) : undefined;
  const selectedGuide = selectedId ? getTrailGuide(selectedId) : null;

  function selectTrail(id: string | null) {
    setSelectedId(id);
    onSelectTrail(id);
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return LONG_TRAILS.filter((trail) => {
      if (!q) return true;
      const difficulty = DIFFICULTY_LABEL[getTrailDifficulty(trail.id)].toLowerCase();
      return (
        trail.name.toLowerCase().includes(q) ||
        trail.abbrev.toLowerCase().includes(q) ||
        trail.region.toLowerCase().includes(q) ||
        difficulty.includes(q)
      );
    });
  }, [query]);

  if (selectedTrail) {
    return (
      <div className="flex-1 min-h-0 overflow-y-auto bg-stone-50">
        <TrailDetail
          trail={selectedTrail}
          guide={selectedGuide}
          onBack={() => selectTrail(null)}
        />
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 overflow-y-auto bg-stone-50">
      <div className="mx-auto w-full max-w-3xl px-4 py-6 space-y-4">
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search by name, region, or difficulty…"
          aria-label="Search trails"
          className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
        {TRAIL_REGIONS.map((region) => {
          const group = filtered.filter((trail) => trail.region === region);
          if (group.length === 0) return null;
          return (
            <section key={region}>
              <h2 className="text-xs font-semibold uppercase tracking-wide text-stone-500 mb-2">
                {region}
              </h2>
              <ul className="divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white overflow-hidden">
                {group.map((trail) => (
                  <li key={trail.id}>
                    <button
                      type="button"
                      onClick={() => selectTrail(trail.id)}
                      className="flex w-full items-start gap-3 px-3 py-3 text-left hover:bg-stone-50"
                    >
                      <span
                        className="mt-1 h-3 w-3 shrink-0 rounded-full"
                        style={{ backgroundColor: trail.color }}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-stone-900">{trail.abbrev}</span>
                          <DifficultyBadge trailId={trail.id} />
                        </span>
                        <span className="block text-sm text-stone-600 truncate">{trail.name}</span>
                        <span className="block text-xs text-stone-500">
                          {trail.miles.toLocaleString()} mi · {trail.termini[0]} to {trail.termini[1]}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
        {filtered.length === 0 && (
          <p className="text-sm text-stone-500">No trails match that search.</p>
        )}
      </div>
    </div>
  );
}
