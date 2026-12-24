'use client';
import { notesFromSpec, notesOnFretboard, parseScaleName, type FretNote } from '@/music/notes';

interface Props {
  /** e.g. "A minor pentatonic". */
  scale?: string;
  /** Explicit notes instead of a scale: "6:5,5:7,4:7" as string:fret pairs (6 = low E). */
  notes?: string;
  /** Lowest fret shown (default 0). */
  from?: number;
  /** Highest fret shown (default from + 4). */
  to?: number;
  labels?: 'names' | 'intervals' | 'none';
}

const STRING_GAP = 26;
const FRET_W = 36;
const LEFT = 34;
const TOP = 20;
/** How far it can be scaled to fit. */
const SMALLEST = 0.7;
const LARGEST = 1.35;
const DOTS = [3, 5, 7, 9, 15, 17, 19, 21];

/** A horizontal neck drawn like tab (high E on top, low E at the bottom) with notes marked. */
export function Fretboard({ scale, notes, from = 0, to, labels = 'intervals' }: Props) {
  const last = to ?? from + 4;
  let marked: FretNote[] = [];
  if (scale) {
    const { root, scale: kind } = parseScaleName(scale);
    marked = notesOnFretboard(kind, root, from, last);
  } else if (notes) {
    marked = notesFromSpec(notes);
  }
  const firstDrawn = from === 0 ? 1 : from;
  const fretCount = last - firstDrawn + 1;
  const width = LEFT + fretCount * FRET_W + 10;
  const height = TOP + 5 * STRING_GAP + 30;
  const yOf = (string: number) => TOP + (string - 1) * STRING_GAP;
  const xOf = (fret: number) => (fret === 0 ? LEFT - 14 : LEFT + (fret - from - (from === 0 ? 1 : 0) + 0.5) * FRET_W);

  return (
    <figure className="my-6 w-full max-w-full overflow-x-auto">
      {/* Fits the space it has. A long stretch of neck scrolls sooner than shrink until its notes can't be read. */}
      <svg className="mx-auto block h-auto w-full" style={{ minWidth: width * SMALLEST, maxWidth: width * LARGEST }} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={scale ?? 'Fretboard'}>
        {Array.from({ length: 6 }, (_, i) => (
          <line key={`s${i}`} x1={LEFT} x2={width - 10} y1={yOf(i + 1)} y2={yOf(i + 1)} className="stroke-stone-400" strokeWidth={1 + i * 0.3} />
        ))}
        {Array.from({ length: fretCount + 1 }, (_, i) => (
          <line
            key={`f${i}`}
            x1={LEFT + i * FRET_W}
            x2={LEFT + i * FRET_W}
            y1={TOP}
            y2={yOf(6)}
            className={i === 0 && from === 0 ? 'stroke-stone-800' : 'stroke-stone-300'}
            strokeWidth={i === 0 && from === 0 ? 4 : 1}
          />
        ))}
        {Array.from({ length: last - firstDrawn + 1 }, (_, i) => firstDrawn + i).map((fret) => (
          <g key={`n${fret}`}>
            <text x={xOf(fret)} y={height - 6} textAnchor="middle" className="fill-stone-500 text-[10px]">{fret}</text>
            {(DOTS.includes(fret) || fret % 12 === 0) && (
              <circle cx={xOf(fret)} cy={(yOf(3) + yOf(4)) / 2} r={4} className="fill-stone-200" />
            )}
          </g>
        ))}
        {marked.map((n) => {
          const isRoot = n.interval === '1';
          const text = labels === 'names' ? n.name : labels === 'intervals' ? n.interval : '';
          return (
            <g key={`${n.string}-${n.fret}`}>
              <circle cx={xOf(n.fret)} cy={yOf(n.string)} r={12} className={isRoot ? 'fill-amber-600' : 'fill-stone-800'} />
              {text && (
                <text x={xOf(n.fret)} y={yOf(n.string) + 4} textAnchor="middle" className="fill-white text-xs font-semibold">
                  {text}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      {scale && <figcaption className="text-center text-sm text-stone-600">{scale}, frets {from}–{last}. Orange = root.</figcaption>}
    </figure>
  );
}
