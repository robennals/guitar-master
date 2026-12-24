import { chord as namedChord, chordNotes, parseChordName } from '@/chords/theory';
import { OPEN_STRINGS_MIDI, STRING_NAMES } from '@/music/chords';

const NOTES = ['C', 'C♯ D♭', 'D', 'D♯ E♭', 'E', 'F', 'F♯ G♭', 'G', 'G♯ A♭', 'A', 'A♯ B♭', 'B'];
const FRETS = Array.from({ length: 13 }, (_, fret) => fret);
const DOTS = [3, 5, 7, 9, 12];

interface NeckNote {
  /** Its name, or both of them for a sharp or flat. */
  names: string[];
  style: 'natural' | 'between' | 'root' | 'in-chord' | 'outside';
}

/** What to write at a fret on a string (0 = low E): any note, or how it fits a chord. */
export function neckNote(string: number, fret: number, chord?: string): NeckNote {
  const pc = (OPEN_STRINGS_MIDI[string] + fret) % 12;
  const names = NOTES[pc].split(' ');
  if (!chord) return { names, style: names.length > 1 ? 'between' : 'natural' };
  const parsed = parseChordName(chord);
  const inChord = parsed && chordNotes(namedChord(parsed.root, parsed.quality)).find((n) => n.pc === pc);
  if (!inChord) return { names, style: 'outside' };
  return { names: [inChord.name], style: inChord.label === '1' ? 'root' : 'in-chord' };
}

const STYLES: Record<NeckNote['style'], string> = {
  natural: 'bg-stone-800 text-white',
  between: 'bg-white text-stone-700 ring-1 ring-stone-300',
  root: 'bg-amber-600 text-white',
  'in-chord': 'bg-stone-800 text-white',
  outside: 'text-stone-400',
};

/** Every note up to fret 12, or with `chord` ("Am"), that chord's notes picked out. */
export function NeckMap({ chord }: { chord?: string }) {
  const label = chord ? `The notes of ${chord} on the neck` : 'Every note on the neck';
  const cell = (string: number, fret: number) => {
    const { names, style } = neckNote(string, fret, chord);
    return (
      <span className={`inline-flex h-7 w-11 items-center justify-center rounded-full font-semibold ${names.length > 1 ? 'text-[11px]' : 'text-sm'} ${STYLES[style]}`}>
        {names.join('/')}
      </span>
    );
  };
  const fretLabel = (fret: number) => (
    <span className={DOTS.includes(fret) ? 'font-bold text-stone-800' : 'text-stone-500'}>{fret || 'Open'}</span>
  );
  const strings = STRING_NAMES.map((name, i) => ({ name, i }));
  // The nut is the thick line after the open strings; the thinner ones are frets.
  return (
    <>
      {/* Upright on a phone, like a chord chart; lying down on a wider screen, like tab. */}
      <table aria-label={label} className="w-full table-fixed border-collapse text-center text-xs sm:hidden">
        <thead>
          <tr><th className="w-10" />{strings.map(({ name, i }) => <th key={i} scope="col" className="pb-1 font-semibold">{name}</th>)}</tr>
        </thead>
        <tbody>
          {FRETS.map((fret) => (
            <tr key={fret} className={fret ? 'border-b border-stone-300' : 'border-b-4 border-stone-800'}>
              <th scope="row" className="font-normal">{fretLabel(fret)}</th>
              {strings.map(({ i }) => <td key={i} className="py-1">{cell(i, fret)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="overflow-x-auto max-sm:hidden">
        <table aria-label={label} className="w-full border-collapse text-center text-sm">
          <tbody>
            {[...strings].reverse().map(({ name, i }) => (
              <tr key={i}>
                <th scope="row" className="pr-2 font-semibold">{name}</th>
                {FRETS.map((fret) => <td key={fret} className={`px-0.5 py-1 ${fret ? 'border-r border-stone-300' : 'border-r-4 border-stone-800'}`}>{cell(i, fret)}</td>)}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr><td />{FRETS.map((fret) => <th key={fret} scope="col" className="pt-1 font-normal">{fretLabel(fret)}</th>)}</tr>
          </tfoot>
        </table>
      </div>
    </>
  );
}
