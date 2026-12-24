import type { ReactNode } from 'react';

/** The hand-drawn pictures a lesson can show, by name. */
export type PictureName = 'guitar-parts' | 'finger-numbers' | 'behind-the-fret' | 'chord-chart' | 'strum-direction' | 'tab-lines';

const LABEL = 'fill-stone-700 text-[15px]';
const HEADING = 'fill-stone-900 text-[18px] font-semibold';
const LINE = 'fill-none stroke-stone-900 stroke-[3]';
const STRINGS = [0, 1, 2, 3, 4, 5];

const PICTURES: Record<PictureName, { alt: string; width: number; height: number; drawing: ReactNode }> = {
  'guitar-parts': {
    alt: 'A guitar lying on its side: headstock with tuning pegs, nut, neck with frets, sound hole and bridge',
    width: 640,
    height: 245,
    drawing: (
      <>
        <ellipse cx="450" cy="135" rx="66" ry="58" className="fill-amber-200" />
        <ellipse cx="548" cy="135" rx="82" ry="74" className="fill-amber-200" />
        <circle cx="440" cy="135" r="27" className="fill-stone-700" />
        <rect x="100" y="117" width="318" height="36" className="fill-amber-800" />
        <path d="M100 112 22 106q-8 0-8 8v42q0 8 8 8l78-6z" className="fill-amber-900" />
        {[36, 58, 80].flatMap((x) => [99, 171].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="7" className="fill-stone-400 stroke-stone-600" />))}
        {[142, 180, 215, 247, 277, 305, 331, 355, 377, 398].map((x) => <line key={x} x1={x} x2={x} y1="117" y2="153" className="stroke-stone-200 stroke-2" />)}
        {STRINGS.map((i) => <line key={i} x1="30" x2="558" y1={121 + i * 5.6} y2={121 + i * 5.6} className="stroke-stone-300" strokeWidth={0.7 + i * 0.2} />)}
        <rect x="97" y="113" width="6" height="44" className="fill-stone-50 stroke-stone-500" />
        <rect x="554" y="108" width="12" height="54" rx="3" className="fill-stone-800" />
        {([['Tuning pegs', 58, 30, 88], ['Nut', 100, 60, 108], ['Fret (metal bar)', 247, 30, 113], ['Sound hole', 440, 30, 104], ['Bridge', 560, 30, 104]] as const).map(([text, x, y, to]) => (
          <g key={text}>
            <text x={x} y={y} textAnchor="middle" className={LABEL}>{text}</text>
            <line x1={x} x2={x} y1={y + 6} y2={to} className="stroke-stone-500" />
          </g>
        ))}
        <text x="58" y="205" textAnchor="middle" className={LABEL}>Headstock</text>
        <text x="250" y="185" textAnchor="middle" className={LABEL}>Neck</text>
        <text x="548" y="232" textAnchor="middle" className={LABEL}>Body</text>
      </>
    ),
  },
  'finger-numbers': {
    alt: 'A left hand seen from the palm side: index finger 1, middle 2, ring 3, little finger 4',
    width: 320,
    height: 320,
    drawing: (
      <>
        <path d="M92 190q-6 74 30 112h86q34-38 28-112z" className="fill-amber-100" />
        <path d="M226 236q34-14 56-52" fill="none" strokeWidth="38" strokeLinecap="round" className="stroke-amber-100" />
        {([[212, 82, 1, 'index'], [174, 56, 2, 'middle'], [136, 72, 3, 'ring'], [100, 112, 4, 'little']] as const).map(([x, top, n, name]) => (
          <g key={n}>
            <line x1={x} x2={x} y1={top} y2="205" strokeWidth="33" strokeLinecap="round" className="stroke-amber-100" />
            <circle cx={x} cy={top + 2} r="14" className="fill-stone-800" />
            <text x={x} y={top + 8} textAnchor="middle" className="fill-white text-[17px] font-semibold">{n}</text>
            <text x={x} y={top - 26} textAnchor="middle" className={LABEL}>{name}</text>
          </g>
        ))}
        <text x="280" y="160" textAnchor="middle" className={LABEL}>thumb</text>
      </>
    ),
  },
  'behind-the-fret': {
    alt: 'Pressing a string just behind the fret rings cleanly; pressing far back from it buzzes',
    width: 560,
    height: 250,
    drawing: (
      <>
        {([['Clean', 20, 172, 'stroke-green-700'], ['Buzzes', 310, 70, 'stroke-red-700']] as const).map(([text, x, finger, stroke]) => (
          <g key={text} transform={`translate(${x} 0)`}>
            <text x="115" y="26" textAnchor="middle" className={HEADING}>{text}</text>
            <rect x="0" y="176" width="230" height="30" rx="3" className="fill-amber-800" />
            {[20, 210].map((fret) => <rect key={fret} x={fret - 5} y="162" width="10" height="16" rx="5" className="fill-stone-500" />)}
            <path d={`M0 146 20 158 ${finger} 174 210 160 230 158`} className={`fill-none stroke-[3] ${stroke}`} />
            <line x1={finger} x2={finger - 26} y1="150" y2="66" strokeWidth="36" strokeLinecap="round" className="stroke-amber-200" />
          </g>
        ))}
        <text x="230" y="230" textAnchor="middle" className={LABEL}>fret</text>
        <text x="40" y="230" textAnchor="middle" className={LABEL}>fret</text>
        <text x="520" y="230" textAnchor="middle" className={LABEL}>fret</text>
        <text x="330" y="230" textAnchor="middle" className={LABEL}>fret</text>
      </>
    ),
  },
  'chord-chart': {
    alt: 'How to read a chord chart: strings run down the page, frets run across, a dot is where to press and its number is the finger, a circle is an open string, a cross is a string not to play, and the letters underneath are the notes the strings play',
    width: 490,
    height: 250,
    drawing: (
      <>
        <text x="250" y="22" textAnchor="middle" className={HEADING}>Am</text>
        {STRINGS.map((i) => <line key={i} x1={175 + i * 30} x2={175 + i * 30} y1="62" y2="222" className="stroke-stone-500" strokeWidth={2.6 - i * 0.3} />)}
        {[0, 1, 2, 3, 4].map((i) => <line key={i} x1="175" x2="325" y1={62 + i * 40} y2={62 + i * 40} className={i ? 'stroke-stone-400' : 'stroke-stone-900'} strokeWidth={i ? 1.5 : 6} />)}
        <text x="175" y="51" textAnchor="middle" className="fill-stone-800 text-[20px]">×</text>
        {['A', 'E', 'A', 'C', 'E'].map((note, i) => <text key={i} x={205 + i * 30} y="244" textAnchor="middle" className="fill-amber-800 text-[17px] font-semibold">{note}</text>)}
        {[205, 325].map((x) => <circle key={x} cx={x} cy="44" r="6.5" className="fill-none stroke-stone-800 stroke-[1.5]" />)}
        {([[235, 122, 2], [265, 122, 3], [295, 82, 1]] as const).map(([x, y, finger]) => (
          <g key={x}>
            <circle cx={x} cy={y} r="13" className="fill-stone-800" />
            <text x={x} y={y + 5} textAnchor="middle" className="fill-white text-[15px] font-semibold">{finger}</text>
          </g>
        ))}
        {([
          ['Don’t play', 'this string', 60, 34, 108, 162, 44],
          ['Thickest', 'string', 60, 140, 100, 172, 144],
          ['A fret', '(metal bar)', 60, 206, 104, 172, 184],
          ['Open: play it', 'unpressed', 430, 34, 380, 336, 44],
          ['Press here with', 'finger 1', 430, 92, 372, 311, 84],
          ['Thinnest', 'string', 430, 150, 392, 328, 154],
          ['The note', 'it plays', 430, 210, 392, 336, 238],
        ] as const).map(([first, second, x, y, fromX, toX, toY]) => (
          <g key={first}>
            <text x={x} y={y} textAnchor="middle" className="fill-stone-700 text-[14px]">
              {first}
              <tspan x={x} dy="17">{second}</tspan>
            </text>
            <line x1={fromX} x2={toX} y1={y + 4} y2={toY} className="stroke-amber-700" />
          </g>
        ))}
      </>
    ),
  },
  'strum-direction': {
    alt: 'A downstroke moves from the thick strings to the thin ones. Tab is drawn the other way up, so its arrow points up.',
    width: 550,
    height: 275,
    drawing: (
      <>
        {([['On your guitar', 30, true], ['In tab', 300, false]] as const).map(([text, x, onGuitar]) => (
          <g key={text}>
            <text x={x + 110} y="24" textAnchor="middle" className={HEADING}>{text}</text>
            <text x={x} y="56" className={LABEL}>{onGuitar ? 'thick string' : 'thin string'}</text>
            {STRINGS.map((i) => <line key={i} x1={x} x2={x + 220} y1={70 + i * 32} y2={70 + i * 32} className="stroke-stone-500" strokeWidth={0.8 + (onGuitar ? 6 - i : 1 + i) * 0.6} />)}
            <text x={x} y="256" className={LABEL}>{onGuitar ? 'thin string' : 'thick string'}</text>
            <path d={onGuitar ? `M${x + 130} 58V240m-9-13 9 14 9-14` : `M${x + 130} 240V60m-9 13 9-14 9 14`} className={LINE} />
          </g>
        ))}
        <path d="M146 62q14-9 28 0q0 18-14 32q-14-14-14-32z" className="fill-amber-500 stroke-amber-900" />
      </>
    ),
  },
  'tab-lines': {
    alt: 'Tab has six lines, one per string: the thinnest string at the top and the thickest at the bottom. A number is the fret to press.',
    width: 560,
    height: 240,
    drawing: (
      <>
        {['e (thinnest)', 'B', 'G', 'D', 'A', 'E (thickest)'].map((name, i) => (
          <g key={name}>
            <text x="120" y={45 + i * 32} textAnchor="end" className={LABEL}>{name}</text>
            <line x1="134" x2="540" y1={40 + i * 32} y2={40 + i * 32} className="stroke-stone-500" strokeWidth={0.8 + i * 0.5} />
          </g>
        ))}
        {([[210, 5, '0', 'open'], [340, 4, '2', 'fret 2'], [470, 5, '3', 'fret 3']] as const).map(([x, line, fret, text]) => (
          <g key={x}>
            <rect x={x - 11} y={26 + line * 32} width="22" height="28" className="fill-white" />
            <text x={x} y={48 + line * 32} textAnchor="middle" className="fill-stone-900 text-[22px] font-semibold">{fret}</text>
            <text x={x} y="232" textAnchor="middle" className={LABEL}>{text}</text>
          </g>
        ))}
      </>
    ),
  },
};

/** One of the drawn pictures above. */
export function Picture({ name }: { name: PictureName }) {
  // Named in MDX, which isn't type-checked.
  if (!Object.hasOwn(PICTURES, name)) throw new Error(`There is no picture called "${name}"`);
  const { alt, width, height, drawing } = PICTURES[name];
  return (
    <svg data-picture viewBox={`0 0 ${width} ${height}`} role="img" aria-label={alt} className="h-auto max-h-[60dvh] w-full max-w-2xl">
      {drawing}
    </svg>
  );
}

const BEAT = 120;

/** Reads one entry of a `Beats` pattern: "2", "r1" (silent), ">1" (louder). */
function readBeat(entry: string) {
  const match = /^([r>]?)(\d*\.?\d+)$/.exec(entry);
  if (!match) throw new Error(`Beats pattern entry "${entry}" must be a length such as 1, 0.5, r1 or >1`);
  return { silent: match[1] === 'r', loud: match[1] === '>', length: Number(match[2]) };
}

/** How long notes last, as blocks along a counted bar: pattern "1 1 2" is two one-beat notes, then a two-beat one. */
export function Beats({ label, pattern, beats = 4 }: { label?: string; pattern: string; beats?: number }) {
  let at = 0;
  const blocks = pattern.trim().split(/\s+/).map(readBeat).map((b) => {
    const start = at;
    at += b.length;
    return { ...b, start };
  });
  if (Math.abs(at - Math.round(at / beats) * beats) > 0.02) throw new Error(`Beats pattern "${pattern}" lasts ${at} beats, which isn't whole bars of ${beats}`);
  const offBeats = blocks.some((b) => Math.abs(b.start % 1 - 0.5) < 0.01);
  const total = Math.round(at);
  return (
    <figure data-picture className="w-full max-w-2xl">
      {label && <figcaption className="mb-1 font-semibold">{label}</figcaption>}
      <svg viewBox={`0 0 ${total * BEAT} 84`} role="img" aria-label={`${label ?? 'Notes'} lasting ${pattern.replace(/r/g, 'rest ').replace(/>/g, 'accent ')} beats`} className="h-auto w-full">
        {blocks.map((b) => (
          <g key={b.start}>
            <rect
              x={b.start * BEAT + 2}
              y={b.loud ? 2 : 10}
              width={b.length * BEAT - 5}
              height={b.loud ? 52 : 44}
              rx={9}
              className={b.silent ? 'fill-none stroke-stone-400' : b.loud ? 'fill-amber-400' : 'fill-amber-200'}
              strokeDasharray={b.silent ? '5 5' : undefined}
            />
          </g>
        ))}
        {Array.from({ length: total }, (_, beat) => (
          <g key={beat}>
            <text x={beat * BEAT + 14} y={76} className="fill-stone-600 text-[17px]">{(beat % beats) + 1}</text>
            {offBeats && <text x={(beat + 0.5) * BEAT + 8} y={76} className="fill-stone-400 text-[15px]">&amp;</text>}
          </g>
        ))}
      </svg>
    </figure>
  );
}
