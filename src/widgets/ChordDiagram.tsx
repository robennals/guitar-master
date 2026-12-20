'use client';
import { chordToAlphaTex, parseChordSpec } from '@/music/chords';
import { HearButton } from './HearButton';

interface Props {
  name: string;
  /** e.g. "x32010", low E first; use dashes for frets above 9: "x-x-10-10-10-x". */
  frets: string;
  /** Finger numbers in the same form, e.g. "032010". */
  fingers?: string;
  /** Fret of a barre across the strings it covers. */
  barre?: number;
}

const W = 140;
const LEFT = 22;
const TOP = 46;
const STRING_GAP = 20;
const FRET_GAP = 26;
const FRETS_SHOWN = 4;
// Tall enough for the grid plus a little room; anything more is blank space.
const H = TOP + FRETS_SHOWN * FRET_GAP + 8;

/** A chord box: strings run top to bottom, low E on the left, like most chord charts. */
export function ChordDiagram({ name, frets, fingers, barre }: Props) {
  const spec = parseChordSpec(frets, fingers);
  const x = (i: number) => LEFT + i * STRING_GAP;
  const y = (fret: number) => TOP + (fret - spec.baseFret + 0.5) * FRET_GAP;
  const barreStrings = barre
    ? spec.strings.map((f, i) => (f === barre ? i : -1)).filter((i) => i >= 0)
    : [];

  return (
    <figure className="inline-flex flex-col items-center gap-1 align-top">
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${name} chord diagram`}>
        <text x={LEFT + 2.5 * STRING_GAP} y={14} textAnchor="middle" className="fill-stone-900 text-sm font-semibold">
          {name}
        </text>
        {spec.baseFret === 1 ? (
          <rect x={LEFT - 1} y={TOP - 4} width={5 * STRING_GAP + 2} height={4} className="fill-stone-800" />
        ) : (
          <text x={LEFT - 6} y={TOP + FRET_GAP * 0.6} textAnchor="end" className="fill-stone-600 text-[10px]">
            {spec.baseFret}fr
          </text>
        )}
        {Array.from({ length: FRETS_SHOWN + 1 }, (_, i) => (
          <line key={`f${i}`} x1={LEFT} x2={LEFT + 5 * STRING_GAP} y1={TOP + i * FRET_GAP} y2={TOP + i * FRET_GAP} className="stroke-stone-400" />
        ))}
        {spec.strings.map((_, i) => (
          <line key={`s${i}`} x1={x(i)} x2={x(i)} y1={TOP} y2={TOP + FRETS_SHOWN * FRET_GAP} className="stroke-stone-500" />
        ))}
        {barreStrings.length > 1 && (
          <rect
            x={x(barreStrings[0]) - 7}
            y={y(barre!) - 7}
            width={x(barreStrings[barreStrings.length - 1]) - x(barreStrings[0]) + 14}
            height={14}
            rx={7}
            className="fill-stone-800"
          />
        )}
        {spec.strings.map((fret, i) =>
          fret === 'x' ? (
            <text key={`m${i}`} x={x(i)} y={TOP - 9} textAnchor="middle" className="fill-stone-700 text-xs">×</text>
          ) : fret === 0 ? (
            <circle key={`m${i}`} cx={x(i)} cy={TOP - 13} r={4.5} className="fill-none stroke-stone-700" />
          ) : (
            <g key={`m${i}`}>
              <circle cx={x(i)} cy={y(fret)} r={8} className="fill-stone-800" />
              {spec.fingers[i] && (
                <text x={x(i)} y={y(fret) + 3.5} textAnchor="middle" className="fill-white text-[10px] font-semibold">
                  {spec.fingers[i]}
                </text>
              )}
            </g>
          ),
        )}
      </svg>
      <HearButton tex={chordToAlphaTex(spec, { strum: 'arpeggio' })} />
    </figure>
  );
}

/** Lays several chord diagrams out in a row. */
export function ChordRow({ children }: { children: React.ReactNode }) {
  return <div className="my-4 flex flex-wrap gap-4">{children}</div>;
}
