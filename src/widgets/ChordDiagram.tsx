'use client';
import { createContext, useContext } from 'react';
import { chordNotes, parseChordName, chord as namedChord } from '@/chords/theory';
import { OPEN_STRINGS_MIDI, STRING_NAMES, chordToAlphaTex, parseChordSpec, stringToAlphaTex, type ChordSpec } from '@/music/chords';
import { noteName } from '@/music/notes';
import { HearButton } from './HearButton';
import { playTex, useSharedPlayer, type SharedPlayer } from './synth';

interface Props {
  name: string;
  /** e.g. "x32010", low E first; use dashes for frets above 9: "x-x-10-10-10-x". */
  frets: string;
  /** Finger numbers in the same form, e.g. "032010". */
  fingers?: string;
  /** Fret of a barre across the strings it covers. */
  barre?: number;
  /**
   * Fret of a capo. Give `frets` as they sound with the capo on, with no
   * finger on the strings the capo holds down.
   */
  capo?: number;
  /** The chord it sounds as, when `name` is only a shape ("G shape" with a capo), so its notes are spelled right. */
  soundsAs?: string;
  /** Set when a widget around it does the playing: its player, to light up what sounds, and no button of its own. */
  player?: SharedPlayer;
  hearIt?: boolean;
}

/** The note each string plays, spelled the way the chord's name calls for (Cm has E♭, not D♯). Null for strings left out. */
export function stringNotes(name: string, spec: ChordSpec): (string | null)[] {
  const plain = name.replace(/\s*[(,/].*$/, '');
  // 9ths, 11ths and 13ths that aren't in the chord book are spelled like the 7th chord they're built on.
  const parsed = parseChordName(plain) ?? parseChordName(plain.replace(/(9|11|13)$/, '7'));
  const spelled = new Map(parsed ? chordNotes(namedChord(parsed.root, parsed.quality)).map((n) => [n.pc, n.name]) : []);
  return spec.strings.map((fret, i) => {
    if (fret === 'x') return null;
    const midi = OPEN_STRINGS_MIDI[i] + fret;
    return spelled.get(midi % 12) ?? noteName(midi).replace('#', '♯');
  });
}

const ChartNotes = createContext(true);

/**
 * Whether the charts inside show the note each string plays. Lessons from before those
 * notes are taught leave them out; every other chart has them.
 */
export function ChartNotesProvider({ show, children }: { show: boolean; children: React.ReactNode }) {
  return <ChartNotes value={show}>{children}</ChartNotes>;
}

const W = 140;
const LEFT = 22;
const TOP = 46;
const STRING_GAP = 20;
const FRET_GAP = 26;
const FRETS_SHOWN = 4;
// Tall enough for the grid and the notes under it; anything more is blank space.
const GRID_BOTTOM = TOP + FRETS_SHOWN * FRET_GAP;
const NOTES_HEIGHT = 24;

/**
 * A chord box: strings run top to bottom, low E on the left, like most chord charts.
 * Under each string is the note it plays, once a learner knows about those.
 * "Hear it" strums the chord; clicking a string plays just that string.
 * Strings light up while they sound.
 */
export function ChordDiagram({ name, frets, fingers, barre, capo, soundsAs = name, player: outer, hearIt = true }: Props) {
  const showNotes = useContext(ChartNotes);
  const height = GRID_BOTTOM + (showNotes ? NOTES_HEIGHT : 4);
  const spec = parseChordSpec(frets, fingers);
  const x = (i: number) => LEFT + i * STRING_GAP;
  const y = (fret: number) => TOP + (fret - spec.baseFret + 0.5) * FRET_GAP;
  const barreStrings = barre
    ? spec.strings.map((f, i) => (f === barre ? i : -1)).filter((i) => i >= 0)
    : [];
  const own = useSharedPlayer();
  const player = outer ?? own;
  const play = (tex: string) => void playTex(tex, { owner: player.owner });

  return (
    <figure data-chord className="inline-flex flex-col items-center gap-1 align-top">
      <svg width={W} height={height} viewBox={`0 0 ${W} ${height}`} role="img" aria-label={`${name} chord diagram`}>
        <text x={LEFT + 2.5 * STRING_GAP} y={14} textAnchor="middle" className="fill-stone-900 text-sm font-semibold">
          {name}
        </text>
        {spec.strings.map((_, i) => {
          const tex = stringToAlphaTex(spec, i);
          const sounding = player.sounding?.strings.includes(i) ?? false;
          const line = (
            <line
              x1={x(i)}
              x2={x(i)}
              y1={TOP}
              y2={TOP + FRETS_SHOWN * FRET_GAP}
              className={sounding ? 'stroke-amber-600 stroke-[3]' : 'stroke-stone-500 group-hover:stroke-amber-600 group-hover:stroke-2 group-focus-visible:stroke-amber-600 group-focus-visible:stroke-2'}
            />
          );
          if (!tex) return <g key={`s${i}`}>{line}</g>;
          return (
            <g
              key={`s${i}`}
              role="button"
              tabIndex={0}
              aria-label={`Play the ${STRING_NAMES[i]} string`}
              data-sounding={sounding || undefined}
              className="group cursor-pointer outline-none"
              onClick={() => play(tex)}
              onKeyDown={(e) => {
                if (e.key !== 'Enter' && e.key !== ' ') return;
                e.preventDefault();
                play(tex);
              }}
            >
              <rect
                x={x(i) - STRING_GAP / 2}
                y={TOP - 22}
                width={STRING_GAP}
                height={FRETS_SHOWN * FRET_GAP + 22}
                rx={4}
                className={sounding ? 'fill-amber-100' : 'fill-transparent group-hover:fill-amber-100 group-focus-visible:fill-amber-100'}
              />
              {line}
            </g>
          );
        })}
        {showNotes && stringNotes(soundsAs, spec).map((note, i) => (
          <text key={`n${i}`} x={x(i)} y={GRID_BOTTOM + 18} textAnchor="middle" className="fill-amber-800 text-[13px] font-semibold">{note}</text>
        ))}
        {/* The nut, frets and markers sit on top of the string hit areas but let clicks through to them. */}
        <g className="pointer-events-none">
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
          {capo && (
            <rect
              x={LEFT - 8}
              y={y(capo) - 5}
              width={5 * STRING_GAP + 16}
              height={10}
              rx={3}
              className="fill-amber-700"
            >
              <title>{`Capo on fret ${capo}`}</title>
            </rect>
          )}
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
            ) : capo === fret && !spec.fingers[i] ? null : (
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
        </g>
      </svg>
      {hearIt && <HearButton tex={chordToAlphaTex(spec)} player={player} />}
    </figure>
  );
}

/** Lays several chord diagrams out in a row. */
export function ChordRow({ children }: { children: React.ReactNode }) {
  return <div className="my-4 flex flex-wrap gap-4">{children}</div>;
}
