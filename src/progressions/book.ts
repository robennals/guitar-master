import { parseChart, type Mode } from './numerals';

export const STYLE_IDS = ['pop', 'rock', 'heavy', 'folk', 'blues', 'jazz', 'soul', 'fifties', 'latin'] as const;
export type StyleId = (typeof STYLE_IDS)[number];
export function isStyle(value: string): value is StyleId {
  return STYLE_IDS.some((s) => s === value);
}

/** Each style's name and what its chord progressions tend to have in common. */
export const STYLES: Record<StyleId, { label: string; blurb: string }> = {
  pop: { label: 'Pop', blurb: 'Short loops, usually four chords, that mix major and minor and roll round without ever quite stopping. The melody and the arrangement do the changing.' },
  rock: { label: 'Rock', blurb: 'Mostly major chords, often including ♭VII and ♭III from outside the key. They swagger where V would pull.' },
  heavy: { label: 'Punk & metal', blurb: 'Minor keys and power chords. ♭VI, ♭VII and a hard V make it dark; leaving out the 3rds keeps it clear under distortion.' },
  folk: { label: 'Folk & country', blurb: 'I, IV and V in open shapes, with an occasional minor chord. Simple changes leave room for the words.' },
  blues: { label: 'Blues', blurb: 'Seventh chords on I, IV and V, in a 12-bar form everyone knows. The 7ths never fully settle, and that is the sound.' },
  jazz: { label: 'Jazz', blurb: 'Chords with 7ths whose roots fall by fifths, ii to V to I, visiting new keys along the way.' },
  soul: { label: 'Soul & funk', blurb: 'Two-chord vamps and stepwise climbs. The harmony sits still so the groove can move.' },
  fifties: { label: 'Fifties & doo-wop', blurb: 'I, vi, IV (or ii) and V, round and round: sweet, sentimental and easy to harmonise.' },
  latin: { label: 'Latin & flamenco', blurb: 'Minor keys with a major V, basslines that walk down, and long two-chord vamps to solo over.' },
};

export interface ProgressionSong {
  title: string;
  artist: string;
  /** The song's id, if it has a page here. */
  id?: string;
  /** Where it's used, or how the song bends it. */
  note?: string;
}

export interface ProgressionLink {
  slug: string;
  why: string;
}

export interface Progression {
  slug: string;
  name: string;
  /** Roman numerals: `|` between bars, spaces between chords that share a bar equally. */
  chart: string;
  mode: Mode;
  /** A guitar-friendly key to show it in first. */
  key: string;
  tempo: number;
  /** Eighth-note strum pattern, one bar long. */
  strum: string;
  swing?: boolean;
  styles: StyleId[];
  /** The feel in a few words. */
  feel: string;
  /** Why it feels that way. */
  why: string;
  /** One way to vary it or put it to use. */
  tryThis: string;
  songs: ProgressionSong[];
  /** Progressions that work in another section of the same song. */
  pairsWith: ProgressionLink[];
  /** Progressions that share most of its chords or its trick. */
  similar: ProgressionLink[];
  /** Skill ids. */
  lessons: string[];
}

const POP_STRUM = 'D-DU-UDU';
/** For bars with two chords: lands on beat 3, where the second chord starts. */
const TWO_CHORD_STRUM = 'D-DUD-DU';
const STEADY_STRUM = 'D-D-D-D-';
const DRIVING_STRUM = 'DDDDDDDD';

export const PROGRESSIONS: Progression[] = [
  {
    slug: 'pop-loop', name: 'The pop loop', chart: 'I | V | vi | IV', mode: 'major', key: 'G', tempo: 92, strum: POP_STRUM,
    styles: ['pop', 'rock', 'folk'],
    feel: 'Hopeful, with a catch in the throat',
    why: 'V sets up a return home, but the loop slips to vi instead: home’s sadder twin. IV then lifts it back to the start. One minor chord among three major ones suits almost any lyric.',
    tryThis: 'Start the same loop from a different chord. From vi it turns darker; from IV it seems to float, because home arrives in the middle.',
    songs: [
      { title: 'Let It Be', artist: 'The Beatles', id: 'let-it-be', note: 'first half of each verse line' },
      { title: 'I’m Yours', artist: 'Jason Mraz', id: 'im-yours', note: 'the whole song' },
      { title: 'Under the Bridge', artist: 'Red Hot Chili Peppers', id: 'under-the-bridge', note: 'verse, with a quick iii added on some rounds' },
      { title: 'With or Without You', artist: 'U2' },
      { title: 'No Woman, No Cry', artist: 'Bob Marley' },
      { title: 'Someone Like You', artist: 'Adele', note: 'chorus' },
    ],
    pairsWith: [
      { slug: 'minor-pop-loop', why: 'The same four chords from vi: a darker verse before this as a bright chorus.' },
      { slug: 'royal-road', why: 'Starts away from home, so it works as a pre-chorus that builds towards this.' },
    ],
    similar: [
      { slug: 'uplift', why: 'The same chords in another order, ending on V for a stronger pull.' },
      { slug: 'canon', why: 'Also opens I – V – vi, then keeps walking down.' },
      { slug: 'doo-wop', why: 'The same four chords, with vi straight after home.' },
    ],
    lessons: ['progression-i-v-vi-iv', 'ear-common-progressions', 'writing-a-chord-progression'],
  },
  {
    slug: 'minor-pop-loop', name: 'The pop loop from the minor side', chart: 'vi | IV | I | V', mode: 'major', key: 'G', tempo: 88, strum: POP_STRUM,
    styles: ['pop', 'rock', 'heavy'],
    feel: 'Brooding, but always reaching for the light',
    why: 'Starting on vi makes the minor chord sound like home, so the same chords as the pop loop turn serious. The two major chords at the end lift it, and then it drops back. Counted from the minor chord it’s i – VI – III – VII.',
    tryThis: 'Play it quietly with muted strums for a verse, then loud and open for the chorus. The chords needn’t change at all.',
    songs: [
      { title: 'Zombie', artist: 'The Cranberries', id: 'zombie', note: 'the whole song' },
      { title: 'Snow (Hey Oh)', artist: 'Red Hot Chili Peppers', id: 'snow-hey-oh', note: 'verse and chorus' },
      { title: 'Self Esteem', artist: 'The Offspring' },
      { title: 'Apologize', artist: 'OneRepublic' },
      { title: 'Despacito', artist: 'Luis Fonsi' },
    ],
    pairsWith: [
      { slug: 'pop-loop', why: 'Start the chorus on I instead and the song opens out without a new chord.' },
      { slug: 'step-down-home', why: 'Drops the IV for a shorter, more restless section.' },
    ],
    similar: [
      { slug: 'minor-anthem', why: 'Another four-chord minor loop, brighter because of its major IV.' },
      { slug: 'watchtower', why: 'Minor home and major chords around it, moving by step.' },
    ],
    lessons: ['progression-i-v-vi-iv', 'ear-common-progressions', 'accents-and-dynamics'],
  },
  {
    slug: 'uplift', name: 'The uplift', chart: 'I | IV | vi | V', mode: 'major', key: 'G', tempo: 116, strum: POP_STRUM,
    styles: ['pop', 'rock'],
    feel: 'Bright, driving and open-ended',
    why: 'It leaves home for IV, the gentlest move there is, dips into vi, then ends on V. That last chord always wants to go home, so each time round pushes into the next.',
    tryThis: 'Hold the final V for an extra bar before a chorus. The longer you wait, the bigger the landing.',
    songs: [
      { title: 'Mr. Brightside', artist: 'The Killers', id: 'mr-brightside', note: 'chorus' },
      { title: 'More Than a Feeling', artist: 'Boston', note: 'chorus riff' },
      { title: 'She Drives Me Crazy', artist: 'Fine Young Cannibals' },
    ],
    pairsWith: [
      { slug: 'amen-vamp', why: 'Rock between I and IV in the verse, then add vi and V for the chorus.' },
      { slug: 'step-down-home', why: 'A darker section that begins on vi before this one lifts off.' },
    ],
    similar: [
      { slug: 'pop-loop', why: 'The same chords, with V and IV trading places.' },
      { slug: 'doo-wop', why: 'The same chords, with the minor one first.' },
    ],
    lessons: ['writing-a-chord-progression', 'chords-in-a-key', 'song-structure'],
  },
  {
    slug: 'royal-road', name: 'The royal road', chart: 'IV | V | iii | vi', mode: 'major', key: 'C', tempo: 108, strum: POP_STRUM,
    styles: ['pop', 'soul'],
    feel: 'Yearning and cinematic',
    why: 'IV – V promises home, then iii – vi swerves into the minor chords instead. I never appears, so the loop keeps longing for it. It’s a cornerstone of Japanese pop, where the name comes from.',
    tryThis: 'After three rounds, finish with IV – V – I. Having been denied home for so long, the listener really feels it arrive.',
    songs: [
      { title: 'Titanium', artist: 'David Guetta feat. Sia' },
      { title: 'Leave the Door Open', artist: 'Silk Sonic' },
      { title: 'Cruel to Be Kind', artist: 'Nick Lowe', note: 'chorus' },
    ],
    pairsWith: [
      { slug: 'pop-loop', why: 'A verse that starts on I makes this feel like a lift when it begins on IV.' },
      { slug: 'two-five-one', why: 'A classic way out: follow the loop with ii – V – I to land at last.' },
    ],
    similar: [
      { slug: 'circle-of-fifths', why: 'Uses the same falling pull that takes iii to vi, but keeps going.' },
      { slug: 'step-down-home', why: 'Also leans on vi and delays home.' },
    ],
    lessons: ['chords-in-a-key', 'seventh-chords-theory', 'writing-a-chord-progression'],
  },
  {
    slug: 'canon', name: 'The Canon', chart: 'I | V | vi | iii | IV | I | IV | V', mode: 'major', key: 'C', tempo: 84, strum: POP_STRUM,
    styles: ['pop', 'rock', 'folk'],
    feel: 'Stately, nostalgic, unfolding',
    why: 'Chords move in pairs, and each pair starts lower than the last: I, vi, IV. With eight chords it tells a longer story than a four-chord loop, and the final IV – V sets up the next round.',
    tryThis: 'Let the bass walk straight down the scale by putting other chord notes in the bass: C, G/B, Am, Em/G, F, C/E.',
    songs: [
      { title: 'Canon in D', artist: 'Johann Pachelbel' },
      { title: 'Basket Case', artist: 'Green Day', note: 'verse' },
      { title: 'Go West', artist: 'Pet Shop Boys' },
    ],
    pairsWith: [
      { slug: 'three-chord-rock', why: 'After eight chords, a chorus on just three sounds direct and strong.' },
    ],
    similar: [
      { slug: 'pop-loop', why: 'The Canon’s first three chords, cut down to a short loop.' },
      { slug: 'falling-inner-line', why: 'Another progression held together by a line walking down.' },
    ],
    lessons: ['ear-common-progressions', 'chords-in-a-key', 'arpeggio-picking'],
  },
  {
    slug: 'step-down-home', name: 'Stepping down to home', chart: 'vi | V | I | I', mode: 'major', key: 'C', tempo: 100, strum: POP_STRUM,
    styles: ['pop', 'folk'],
    feel: 'Wistful at first, then settled',
    why: 'It starts in shadow, steps down to V and resolves to I. Because every round really does land home, it feels like a small story with an ending.',
    tryThis: 'Add IV at the end (vi – V – I – IV) for a bridge that feels fresh while using what the listener already knows.',
    songs: [
      { title: 'Riptide', artist: 'Vance Joy', id: 'riptide', note: 'nearly the whole song' },
      { title: 'Shallow', artist: 'Lady Gaga and Bradley Cooper', id: 'shallow', note: 'first half of each verse line' },
    ],
    pairsWith: [
      { slug: 'uplift', why: 'Starting the chorus on I makes a clear contrast with this verse.' },
      { slug: 'pop-loop', why: 'All its chords are here already; adding IV makes the chorus feel bigger.' },
    ],
    similar: [
      { slug: 'minor-pop-loop', why: 'Also opens on vi, with a IV in the middle.' },
      { slug: 'watchtower', why: 'The same first step down, but home is the minor chord.' },
    ],
    lessons: ['chords-in-a-key', 'progression-i-v-vi-iv', 'strumming-through-changes'],
  },
  {
    slug: 'doo-wop', name: 'The doo-wop loop', chart: 'I | vi | IV | V', mode: 'major', key: 'G', tempo: 104, strum: STEADY_STRUM, swing: true,
    styles: ['fifties', 'pop', 'soul'],
    feel: 'Sweet, romantic and nostalgic',
    why: 'I and vi share two notes, so the first change is a gentle sigh. IV opens it up and V pulls it back. It’s so tied to the 1950s that using it sounds old-fashioned on purpose.',
    tryThis: 'Pick it one note at a time in 6/8 (count 1-2-3-4-5-6) for the slow-dance version.',
    songs: [
      { title: 'Stand by Me', artist: 'Ben E. King', note: 'two bars each on I and vi, one each on IV and V' },
      { title: 'Earth Angel', artist: 'The Penguins' },
      { title: 'Unchained Melody', artist: 'The Righteous Brothers' },
      { title: 'Every Breath You Take', artist: 'The Police', note: 'verse' },
      { title: 'Perfect', artist: 'Ed Sheeran' },
    ],
    pairsWith: [
      { slug: 'three-chord-rock', why: 'Fifties songs often start the middle section on IV, using just the major chords.' },
      { slug: 'farewell-iv', why: 'End the last chorus with IV – iv – I for a perfect old-movie goodbye.' },
    ],
    similar: [
      { slug: 'turnaround', why: 'Swap IV for ii, which shares two notes with it, and it sounds jazzier.' },
      { slug: 'pop-loop', why: 'The same four chords in the order modern pop prefers.' },
    ],
    lessons: ['ear-common-progressions', 'swing-and-shuffle', 'arpeggio-picking'],
  },
  {
    slug: 'turnaround', name: 'The jazz turnaround', chart: 'I vi7 | ii7 V7', mode: 'major', key: 'C', tempo: 120, strum: STEADY_STRUM, swing: true,
    styles: ['jazz', 'fifties'],
    feel: 'Light, elegant, always circling',
    why: 'From vi onwards each root falls a fifth to the next: vi to ii to V to I. That is the strongest pull in harmony, three times in a row, so it can go round forever.',
    tryThis: 'Play it for the last two bars of a tune to lead back to the top. That job is what gave it its name.',
    songs: [
      { title: 'Blue Moon', artist: 'Rodgers and Hart' },
      { title: 'I Got Rhythm', artist: 'George Gershwin', note: 'so many tunes borrowed it that jazz players just say “rhythm changes”' },
      { title: 'Heart and Soul', artist: 'Hoagy Carmichael', note: 'the piano duet everyone learns; often played with IV for ii' },
    ],
    pairsWith: [
      { slug: 'ragtime', why: 'The bridge of I Got Rhythm is a slow chain of 7 chords like this one.' },
      { slug: 'two-five-one', why: 'Its second half, stretched out to finish a phrase.' },
    ],
    similar: [
      { slug: 'doo-wop', why: 'The plainer version, with IV where this has ii.' },
      { slug: 'ragtime', why: 'The same roots, with every minor chord turned into a 7.' },
    ],
    lessons: ['ii-v-i-progression', 'seventh-chords-theory', 'writing-a-chord-progression'],
  },
  {
    slug: 'three-chord-rock', name: 'Three chords', chart: 'I | IV | V | V', mode: 'major', key: 'A', tempo: 124, strum: POP_STRUM,
    styles: ['rock', 'folk', 'fifties'],
    feel: 'Direct, joyful, made for dancing',
    why: 'Home, away, tension: the three major chords of the key, and nothing to complicate them. Giving V the most time keeps the energy up, because V is the chord that most wants to move.',
    tryThis: 'Squeeze I and IV into one bar and give V a whole bar. That’s the Twist and Shout version.',
    songs: [
      { title: 'Twist and Shout', artist: 'The Beatles', id: 'twist-and-shout', note: 'I and IV share a bar' },
      { title: 'Dreams', artist: 'The Cranberries', id: 'dreams', note: 'I – IV – V – I' },
      { title: 'Last Nite', artist: 'The Strokes', id: 'last-nite', note: 'verse' },
      { title: 'La Bamba', artist: 'Ritchie Valens' },
    ],
    pairsWith: [
      { slug: 'pop-loop', why: 'Bring in vi for one section and it sounds tender by comparison.' },
      { slug: 'hero-climb', why: 'Borrowed ♭VI and ♭VII make a dramatic bridge after so much plain major.' },
    ],
    similar: [
      { slug: 'garage-rock', why: 'The same chords, stepping back through IV on the way home.' },
      { slug: 'twelve-bar', why: 'The same three chords spread over 12 bars, with 7ths.' },
      { slug: 'country-four', why: 'The same chords, returning to I between the others.' },
    ],
    lessons: ['progression-i-iv-v', 'ear-i-iv-v', 'first-improvisation'],
  },
  {
    slug: 'garage-rock', name: 'The garage-rock riff', chart: 'I IV | V IV', mode: 'major', key: 'A', tempo: 112, strum: TWO_CHORD_STRUM,
    styles: ['rock', 'fifties'],
    feel: 'Cheeky, raw, impossible to stop',
    why: 'It climbs I – IV – V and then climbs back down through IV. Slipping out of V that way avoids the big landing, so it works as a riff that never needs to end.',
    tryThis: 'Leave gaps. Mute the strings right after each chord and the silence becomes part of the riff.',
    songs: [
      { title: 'Wild Thing', artist: 'The Troggs', id: 'wild-thing' },
      { title: 'Louie Louie', artist: 'The Kingsmen', note: 'with a minor v' },
      { title: 'Hang On Sloopy', artist: 'The McCoys' },
      { title: 'Walking on Sunshine', artist: 'Katrina and the Waves' },
    ],
    pairsWith: [
      { slug: 'blues-rock-climb', why: 'Swap in ♭III for a tougher section over the same groove.' },
      { slug: 'three-chord-rock', why: 'Straighten it out, with V going right home, for a chorus that lands.' },
    ],
    similar: [
      { slug: 'three-chord-rock', why: 'The same three chords without the walk back.' },
      { slug: 'mixolydian-rock', why: 'Another three-chord rock loop that avoids V going straight home.' },
    ],
    lessons: ['progression-i-iv-v', 'percussive-muting', 'riffs-and-chords'],
  },
  {
    slug: 'country-four', name: 'Home between the others', chart: 'I | IV | I | V', mode: 'major', key: 'G', tempo: 132, strum: POP_STRUM,
    styles: ['folk', 'fifties', 'pop'],
    feel: 'Sunny, relaxed, easy to sing',
    why: 'Going home between IV and V means the tune is never far from I. It asks a small question (IV), answers it, then asks a bigger one (V) that leads round again.',
    tryThis: 'Pick the root of each chord on beat 1 and strum the rest: an instant country backing.',
    songs: [
      { title: 'Brown Eyed Girl', artist: 'Van Morrison', id: 'brown-eyed-girl', note: 'verse and the “sha la la” part' },
      { title: 'The Lion Sleeps Tonight', artist: 'The Tokens' },
    ],
    pairsWith: [
      { slug: 'uplift', why: 'A vi in the chorus adds a little feeling after an all-major verse.' },
      { slug: 'three-chord-rock', why: 'Start the next section away from I for contrast without a new chord.' },
    ],
    similar: [
      { slug: 'three-chord-rock', why: 'The same chords, taking a more direct route.' },
      { slug: 'falling-home', why: 'Another gentle folk loop that uses V and IV.' },
    ],
    lessons: ['progression-i-iv-v', 'picking-and-strumming', 'major-pentatonic'],
  },
  {
    slug: 'falling-home', name: 'Falling home', chart: 'I V | IV', mode: 'major', key: 'G', tempo: 76, strum: TWO_CHORD_STRUM,
    styles: ['folk', 'rock'],
    feel: 'Open, patient, a little weary',
    why: 'V steps down to IV instead of resolving, then IV drifts home. This soft “amen” ending has none of the snap of V – I, so the loop sounds spacious and unhurried.',
    tryThis: 'Every second time round, play ii instead of IV. The two chords share two notes, so it still fits, but it asks a question where IV answers it.',
    songs: [
      { title: 'Knockin’ on Heaven’s Door', artist: 'Bob Dylan', id: 'knockin-on-heavens-door', note: 'alternates between ending on ii and on IV' },
      { title: 'Helpless', artist: 'Crosby, Stills, Nash & Young' },
      { title: 'Baba O’Riley', artist: 'The Who' },
    ],
    pairsWith: [
      { slug: 'mixolydian-rock', why: 'The same soft falling motion from a different start.' },
      { slug: 'step-down-home', why: 'A vi gives the next section somewhere darker to begin.' },
    ],
    similar: [
      { slug: 'mixolydian-rock', why: 'Also comes home through IV rather than V.' },
      { slug: 'country-four', why: 'The same three chords, with a V that resolves.' },
    ],
    lessons: ['progression-i-iv-v', 'chords-in-a-key', 'chord-embellishments'],
  },
  {
    slug: 'amen-vamp', name: 'The I–IV rock', chart: 'I | IV', mode: 'major', key: 'G', tempo: 100, strum: POP_STRUM,
    styles: ['soul', 'rock', 'folk', 'pop'],
    feel: 'Calm, warm, rooted',
    why: 'IV contains the home note, so going there and back never leaves the ground. It’s the “amen” that ends a hymn, made into a groove.',
    tryThis: 'Hold V back for the middle section. After a whole verse without it, V sounds like a new place.',
    songs: [
      { title: 'Love Me Do', artist: 'The Beatles', id: 'love-me-do', note: 'verse' },
      { title: 'Imagine', artist: 'John Lennon', note: 'verse' },
      { title: 'Born in the U.S.A.', artist: 'Bruce Springsteen' },
    ],
    pairsWith: [
      { slug: 'soul-steps', why: 'A climb up the scale after a verse that stands still.' },
      { slug: 'uplift', why: 'Opens the same way, then goes further.' },
    ],
    similar: [
      { slug: 'dorian-vamp', why: 'The minor-key cousin: also two chords, also IV.' },
      { slug: 'country-four', why: 'The same rocking motion, with a V to turn it round.' },
    ],
    lessons: ['progression-i-iv-v', 'chord-embellishments', 'song-structure'],
  },
  {
    slug: 'twelve-bar', name: 'The 12-bar blues', chart: 'I7 | I7 | I7 | I7 | IV7 | IV7 | I7 | I7 | V7 | IV7 | I7 | V7', mode: 'major', key: 'A', tempo: 112, strum: 'DUDUDUDU', swing: true,
    styles: ['blues', 'rock', 'jazz', 'fifties'],
    feel: 'Gritty, playful, conversational',
    why: 'Three lines: say it, say it again over IV, then answer it. Every chord is a 7, even home, so nothing completely settles and the groove keeps rolling.',
    tryThis: 'Go to IV7 for bar 2 only, then back. That “quick change” breaks up the long opening.',
    songs: [
      { title: 'Johnny B. Goode', artist: 'Chuck Berry', note: 'stays on V in bar 10 on the original' },
      { title: 'Hound Dog', artist: 'Elvis Presley' },
      { title: 'Pride and Joy', artist: 'Stevie Ray Vaughan' },
      { title: 'Sweet Home Chicago', artist: 'Robert Johnson' },
      { title: 'Sunshine of Your Love', artist: 'Cream', id: 'sunshine-of-your-love', note: 'the riff goes I, IV, I like the first lines of a slowed-down blues, then the chorus goes its own way' },
    ],
    pairsWith: [
      { slug: 'ragtime', why: 'Jazzier blues swap the last lines for a chain of 7 chords.' },
      { slug: 'blues-rock-climb', why: 'A riff section with ♭III keeps the blues colour outside the 12 bars.' },
    ],
    similar: [
      { slug: 'minor-blues', why: 'The same form in a minor key.' },
      { slug: 'three-chord-rock', why: 'The same three chords in four bars, without the 7ths.' },
    ],
    lessons: ['twelve-bar-blues', 'swing-and-shuffle', 'minor-pentatonic-box-1', 'mixing-major-and-minor-pentatonic'],
  },
  {
    slug: 'minor-blues', name: 'The minor blues', chart: 'i7 | i7 | i7 | i7 | iv7 | iv7 | i7 | i7 | VI7 | V7 | i7 | V7', mode: 'minor', key: 'A', tempo: 84, strum: STEADY_STRUM, swing: true,
    styles: ['blues', 'jazz', 'soul'],
    feel: 'Smoky, sorrowful, late at night',
    why: 'Minor chords take the grin off the 12-bar form. The big moment is bars 9 and 10: VI7 slides down one fret to V7, the darkest turn in the tune.',
    tryThis: 'Leave plenty of space in bars 9 and 10 when you solo. The chords are doing the talking there.',
    songs: [
      { title: 'The Thrill Is Gone', artist: 'B.B. King', note: 'with VImaj7 in bar 9' },
      { title: 'Mr. P.C.', artist: 'John Coltrane', note: 'fast' },
    ],
    pairsWith: [
      { slug: 'dorian-vamp', why: 'A two-chord vamp makes a good intro or solo section around it.' },
    ],
    similar: [
      { slug: 'twelve-bar', why: 'The same 12 bars in a major key.' },
      { slug: 'dark-drop', why: 'The same VI to V slide, on its own as a riff.' },
      { slug: 'minor-two-five', why: 'The other way jazz approaches V in a minor key.' },
    ],
    lessons: ['twelve-bar-blues', 'minor-pentatonic-box-1', 'seventh-chords-theory', 'phrasing'],
  },
  {
    slug: 'two-five-one', name: 'The ii–V–I', chart: 'ii7 | V7 | Imaj7 | Imaj7', mode: 'major', key: 'C', tempo: 112, strum: STEADY_STRUM, swing: true,
    styles: ['jazz', 'soul'],
    feel: 'Smooth, sophisticated, satisfying',
    why: 'Each root falls a fifth, and inside the chords the 7th of one slides down a single step to the 3rd of the next. It leads the ear home so clearly that it can set up any key.',
    tryThis: 'Use ii – V to approach any chord in a song, not just I. Playing Gm7 – C7 before an F chord makes F feel like home for a moment.',
    songs: [
      { title: 'Autumn Leaves', artist: 'Joseph Kosma', note: 'the opening line' },
      { title: 'Satin Doll', artist: 'Duke Ellington', note: 'strings several ii – V pairs together' },
      { title: 'Sunday Morning', artist: 'Maroon 5', note: 'loops it throughout' },
      { title: 'Layla', artist: 'Derek and the Dominos', id: 'layla', note: 'end of each verse, in a new key' },
    ],
    pairsWith: [
      { slug: 'minor-two-five', why: 'Jazz tunes often answer a major ii – V – I with one in the relative minor.' },
      { slug: 'turnaround', why: 'Fills the last two bars and leads back to the top.' },
    ],
    similar: [
      { slug: 'minor-two-five', why: 'The minor-key version.' },
      { slug: 'circle-of-fifths', why: 'The same falling fifths, carried all the way round the key.' },
    ],
    lessons: ['ii-v-i-progression', 'soloing-over-changes', 'extended-chords'],
  },
  {
    slug: 'minor-two-five', name: 'The minor ii–V–i', chart: 'iiø7 | V7 | i7 | i7', mode: 'minor', key: 'A', tempo: 104, strum: STEADY_STRUM, swing: true,
    styles: ['jazz', 'latin'],
    feel: 'Dark, tense, elegant',
    why: 'The half-diminished ii is unstable from the start, and the major V brings in a note from outside the key that aches to rise to home. It resolves, but into a minor chord.',
    tryThis: 'Resolve to a major I instead of the minor one, just once. The surprise sunshine is a trick jazz writers love.',
    songs: [
      { title: 'Autumn Leaves', artist: 'Joseph Kosma', note: 'the answering line' },
      { title: 'Blue Bossa', artist: 'Kenny Dorham' },
      { title: 'Playing God', artist: 'Polyphia', id: 'playing-god', note: 'stretched to i9 – iv7 – iiø7 – V7' },
    ],
    pairsWith: [
      { slug: 'two-five-one', why: 'Alternating the two gives a tune light and shade.' },
      { slug: 'dorian-vamp', why: 'A still vamp between passages that move this much.' },
    ],
    similar: [
      { slug: 'two-five-one', why: 'The major-key version.' },
      { slug: 'circle-of-fifths', why: 'Ends with exactly these chords.' },
    ],
    lessons: ['ii-v-i-progression', 'soloing-over-changes', 'seventh-chords-theory'],
  },
  {
    slug: 'circle-of-fifths', name: 'Round the circle', chart: 'i7 | iv7 | VII7 | IIImaj7 | VImaj7 | iiø7 | V7 | V7', mode: 'minor', key: 'A', tempo: 112, strum: STEADY_STRUM,
    styles: ['jazz', 'latin', 'soul', 'pop'],
    feel: 'Sweeping, dramatic, inevitable',
    why: 'Nearly every root falls a fifth to the next, so each chord seems to cause the one after it. In the middle it passes through the relative major, a moment of light, before the minor key closes in again.',
    tryThis: 'For a solo, play just the 3rd of each chord in time. You’ll hear a melody appear from the chords themselves.',
    songs: [
      { title: 'I Will Survive', artist: 'Gloria Gaynor' },
      { title: 'Fly Me to the Moon', artist: 'Bart Howard' },
      { title: 'Still Got the Blues', artist: 'Gary Moore', note: 'starts on iv' },
      { title: 'Autumn Leaves', artist: 'Joseph Kosma', note: 'starts on iv' },
    ],
    pairsWith: [
      { slug: 'andalusian', why: 'After so many leaps, a bassline that walks down by step.' },
      { slug: 'dorian-vamp', why: 'Stay on two chords for a solo, then return to the full journey.' },
    ],
    similar: [
      { slug: 'minor-two-five', why: 'Its last three chords, used alone.' },
      { slug: 'ragtime', why: 'Another chain of falling fifths, in a cheerful major key.' },
    ],
    lessons: ['ii-v-i-progression', 'chord-tone-soloing', 'arpeggios-through-changes', 'secondary-dominants'],
  },
  {
    slug: 'ragtime', name: 'The ragtime chain', chart: 'I | VI7 | II7 | V7', mode: 'major', key: 'C', tempo: 126, strum: STEADY_STRUM, swing: true,
    styles: ['folk', 'jazz', 'blues'],
    feel: 'Jaunty, old-time, mischievous',
    why: 'VI and II would normally be minor. Turning them into 7 chords gives each one a strong pull to the next, like falling dominoes, all the way back to I.',
    tryThis: 'Fingerpick it with an alternating thumb. This is the home ground of Travis picking.',
    songs: [
      { title: 'Alice’s Restaurant', artist: 'Arlo Guthrie' },
      { title: 'Salty Dog', artist: 'Traditional' },
      { title: 'Sweet Georgia Brown', artist: 'Bernie, Pinkard and Casey', note: 'starts on VI7' },
    ],
    pairsWith: [
      { slug: 'three-chord-rock', why: 'Plain I, IV and V make a good chorus after all the colour.' },
      { slug: 'twelve-bar', why: 'Ragtime blues players mix the two freely.' },
    ],
    similar: [
      { slug: 'turnaround', why: 'The same roots with minor chords: smoother, less cheeky.' },
      { slug: 'major-two-lift', why: 'Also uses a major II, but sends it to IV.' },
    ],
    lessons: ['secondary-dominants', 'open-seventh-chords', 'travis-picking'],
  },
  {
    slug: 'major-two-lift', name: 'The major II lift', chart: 'I | II | IV | I', mode: 'major', key: 'G', tempo: 120, strum: POP_STRUM,
    styles: ['pop', 'rock', 'soul'],
    feel: 'Sunny, with a raised eyebrow',
    why: 'II is minor in the key; making it major adds one bright outside note. You’d expect it to go to V, but IV cancels that note by dropping it a half step, and the loop glides home.',
    tryThis: 'Listen for the line inside it. In G, the C♯ in the A chord falls to the C in the C chord, then to the B in G.',
    songs: [
      { title: 'Eight Days a Week', artist: 'The Beatles', note: 'intro and verse' },
      { title: 'Forget You', artist: 'CeeLo Green' },
    ],
    pairsWith: [
      { slug: 'step-down-home', why: 'A section that begins on vi balances all this brightness.' },
    ],
    similar: [
      { slug: 'creep-changes', why: 'Another progression with one major chord that should be minor.' },
      { slug: 'ragtime', why: 'The same II, resolving to V as it’s expected to.' },
    ],
    lessons: ['secondary-dominants', 'borrowed-chords', 'chords-in-a-key'],
  },
  {
    slug: 'falling-inner-line', name: 'The melting chord', chart: 'I | Imaj7 | I7 | IV', mode: 'major', key: 'C', tempo: 80, strum: STEADY_STRUM,
    styles: ['pop', 'soul', 'jazz'],
    feel: 'Tender, romantic, slowly melting',
    why: 'Only one note moves. It slips from the root to the major 7th to the ♭7, one fret at a time, and lands on the 3rd of IV. The chord seems to melt into the next one.',
    tryThis: 'Pick the moving note on its own, slightly louder than the rest, so the listener hears the line.',
    songs: [
      { title: 'Something', artist: 'The Beatles', id: 'something', note: 'start of the verse' },
      { title: 'Raindrops Keep Fallin’ on My Head', artist: 'B.J. Thomas', note: 'start of the verse' },
      { title: 'Kiss Me', artist: 'Sixpence None the Richer', note: 'goes back to Imaj7 instead of on to IV' },
    ],
    pairsWith: [
      { slug: 'farewell-iv', why: 'This ends on IV, just where IV – iv – I begins, so the line can keep falling.' },
      { slug: 'turnaround', why: 'The usual way back to the top in ballads of this kind.' },
    ],
    similar: [
      { slug: 'farewell-iv', why: 'Another line falling one fret at a time inside the chords.' },
      { slug: 'canon', why: 'A falling line on a grander scale.' },
    ],
    lessons: ['seventh-chords-theory', 'ear-seventh-chords', 'secondary-dominants'],
  },
  {
    slug: 'farewell-iv', name: 'The minor iv goodbye', chart: 'I | IV | iv | I', mode: 'major', key: 'G', tempo: 76, strum: POP_STRUM,
    styles: ['pop', 'rock', 'fifties'],
    feel: 'Bittersweet, like a last look back',
    why: 'IV turns minor by lowering one note a single fret, a shadow borrowed from the minor key. That note then falls again into home. It’s the most reliable heart-tug in pop.',
    tryThis: 'Save it for one important line, such as the last line of the chorus. Used every time, it loses its power.',
    songs: [
      { title: 'In My Life', artist: 'The Beatles', note: 'end of each verse line' },
      { title: 'Wake Me Up When September Ends', artist: 'Green Day' },
      { title: 'Blackbird', artist: 'The Beatles', id: 'blackbird', note: 'in the falling half of the verse' },
    ],
    pairsWith: [
      { slug: 'pop-loop', why: 'Ends on IV, so you can turn that IV minor the last time round.' },
      { slug: 'doo-wop', why: 'A natural ending for a fifties-style ballad.' },
    ],
    similar: [
      { slug: 'creep-changes', why: 'The same IV – iv, with a startling III before it.' },
      { slug: 'falling-inner-line', why: 'Uses the same kind of half-step slide.' },
    ],
    lessons: ['borrowed-chords', 'ear-minor-iv', 'writing-a-chord-progression'],
  },
  {
    slug: 'creep-changes', name: 'The Creep changes', chart: 'I | III | IV | iv', mode: 'major', key: 'G', tempo: 92, strum: POP_STRUM,
    styles: ['rock', 'pop'],
    feel: 'Yearning, uneasy, then crushed',
    why: 'Two chords don’t belong. III should be minor, so its brightness is a jolt; then IV sinks into iv. Inside, one voice rises two frets, then starts to sink again, like hope that doesn’t last.',
    tryThis: 'Swap IV for vi (I – III – vi – iv). III now leads where the ear expects, so it’s sadder but less strange.',
    songs: [
      { title: 'Creep', artist: 'Radiohead', id: 'creep', note: 'the whole song' },
      { title: 'The Air That I Breathe', artist: 'The Hollies' },
      { title: 'Space Oddity', artist: 'David Bowie', note: 'passes through these chords as the verse opens out' },
    ],
    pairsWith: [
      { slug: 'pop-loop', why: 'Plain chords from the key are a relief after this much tension.' },
      { slug: 'falling-home', why: 'A calm verse makes the III hit harder when it comes.' },
    ],
    similar: [
      { slug: 'farewell-iv', why: 'Just the ending: IV – iv – I.' },
      { slug: 'major-two-lift', why: 'Also makes a minor chord major, with a cheerful result.' },
    ],
    lessons: ['borrowed-chords', 'ear-minor-iv', 'writing-in-a-style'],
  },
  {
    slug: 'mixolydian-rock', name: 'The rock-anthem fall', chart: 'I | ♭VII | IV | I', mode: 'major', key: 'D', tempo: 104, strum: POP_STRUM,
    styles: ['rock', 'folk', 'blues'],
    feel: 'Confident, loose, big-hearted',
    why: '♭VII comes from outside the major key and has none of V’s urgency. From there each root falls a fourth: ♭VII to IV to I. The result swaggers home instead of being pulled.',
    tryThis: 'Solo with the major pentatonic for a sweet sound or the minor pentatonic for a bluesy one. Both fit.',
    songs: [
      { title: 'Sweet Child O’ Mine', artist: 'Guns N’ Roses', id: 'sweet-child-o-mine', note: 'verse, two bars each' },
      { title: 'Sweet Home Alabama', artist: 'Lynyrd Skynyrd', id: 'sweet-home-alabama', note: 'I and ♭VII share a bar, then a bar of IV' },
      { title: 'Linger', artist: 'The Cranberries', id: 'linger', note: 'with a V after the first chord' },
      { title: 'Hey Jude', artist: 'The Beatles', note: 'the long ending' },
      { title: 'Sympathy for the Devil', artist: 'The Rolling Stones', note: 'verse' },
    ],
    pairsWith: [
      { slug: 'three-chord-rock', why: 'A chorus with a real V sounds stronger after a verse without one.' },
      { slug: 'hero-climb', why: 'Uses ♭VII to climb where this uses it to fall.' },
    ],
    similar: [
      { slug: 'blues-rock-climb', why: 'Another all-major rock progression with a borrowed chord.' },
      { slug: 'falling-home', why: 'Also arrives home through IV.' },
    ],
    lessons: ['more-borrowed-chords', 'modes-dorian-mixolydian', 'mixing-major-and-minor-pentatonic'],
  },
  {
    slug: 'blues-rock-climb', name: 'The blues-rock climb', chart: 'I | ♭III | IV | I', mode: 'major', key: 'A', tempo: 126, strum: DRIVING_STRUM,
    styles: ['rock', 'blues', 'heavy'],
    feel: 'Tough, strutting, defiant',
    why: 'The roots follow the minor pentatonic scale, but the chords are major. That clash of minor melody and major chords is the sound of blues, turned into riffs.',
    tryThis: 'Play it as power chords and solo with the minor pentatonic, which contains all three roots.',
    songs: [
      { title: 'Are You Gonna Be My Girl', artist: 'Jet', id: 'are-you-gonna-be-my-girl', note: 'chorus' },
      { title: 'Lonely Boy', artist: 'The Black Keys', id: 'lonely-boy' },
      { title: 'Purple Haze', artist: 'The Jimi Hendrix Experience', note: 'verse' },
    ],
    pairsWith: [
      { slug: 'mixolydian-rock', why: 'Looser and more melodic, with the same all-major swagger.' },
      { slug: 'twelve-bar', why: 'The form this sound grew out of.' },
    ],
    similar: [
      { slug: 'mixolydian-rock', why: 'Borrows ♭VII instead of ♭III.' },
      { slug: 'garage-rock', why: 'Another short rock riff built from major chords.' },
    ],
    lessons: ['more-borrowed-chords', 'power-chords', 'minor-pentatonic-box-1', 'writing-a-riff'],
  },
  {
    slug: 'hero-climb', name: 'The hero climb', chart: '♭VI | ♭VII | I | I', mode: 'major', key: 'E', tempo: 116, strum: DRIVING_STRUM,
    styles: ['rock', 'heavy', 'pop'],
    feel: 'Triumphant, larger than life',
    why: 'Two borrowed major chords step up to a major home where you’d expect a minor one. The surprise of that bright I is a victory fanfare, and it’s the tune at the end of a Super Mario level.',
    tryThis: 'Use it instead of V – I at the end of a section, or before a key change, when you want an arrival people notice.',
    songs: [
      { title: 'Lady Madonna', artist: 'The Beatles', note: 'end of each verse line' },
      { title: 'P.S. I Love You', artist: 'The Beatles', note: 'end of the verse' },
      { title: 'Super Mario Bros. level-clear fanfare', artist: 'Koji Kondo' },
    ],
    pairsWith: [
      { slug: 'three-chord-rock', why: 'Plain major chords for the song, then this for the big ending.' },
      { slug: 'mixolydian-rock', why: 'The two share ♭VII, so they sit together naturally.' },
    ],
    similar: [
      { slug: 'watchtower', why: 'The same step up, but landing on a minor home.' },
      { slug: 'mixolydian-rock', why: 'Also uses ♭VII to get home without V.' },
    ],
    lessons: ['more-borrowed-chords', 'song-structure', 'writing-in-a-style'],
  },
  {
    slug: 'soul-steps', name: 'Soul steps', chart: 'I ii | iii IV | V | V', mode: 'major', key: 'C', tempo: 96, strum: TWO_CHORD_STRUM,
    styles: ['soul', 'folk', 'rock'],
    feel: 'Uplifting, like climbing stairs together',
    why: 'The chords walk up the scale one step at a time. Nothing leaps, so it feels steady and communal, and each step adds a little more hope before V.',
    tryThis: 'Walk back down the same way: IV – iii – ii – I. Up and down is enough for a whole verse.',
    songs: [
      { title: 'Lean on Me', artist: 'Bill Withers', note: 'walks up to IV and back down' },
      { title: 'Like a Rolling Stone', artist: 'Bob Dylan', note: 'verse' },
    ],
    pairsWith: [
      { slug: 'amen-vamp', why: 'Rest on two chords, then climb.' },
      { slug: 'falling-home', why: 'A chorus that falls after a verse that rises.' },
    ],
    similar: [
      { slug: 'canon', why: 'The long walk down, where this is a walk up.' },
      { slug: 'hero-climb', why: 'Another climb by step, with borrowed chords.' },
    ],
    lessons: ['chords-in-a-key', 'moving-chord-shapes', 'strumming-through-changes'],
  },
  {
    slug: 'dorian-vamp', name: 'The Dorian vamp', chart: 'i7 | IV7', mode: 'minor', key: 'A', tempo: 116, strum: TWO_CHORD_STRUM,
    styles: ['latin', 'soul', 'rock', 'jazz'],
    feel: 'Cool, hypnotic, late-summer',
    why: 'In a plain minor key IV would be minor. Making it major adds one bright note, the raised 6th that gives the Dorian mode its sound, so it’s minor without being sad.',
    tryThis: 'Solo with the minor pentatonic, and add the raised 6th (F♯ in A minor) when the IV chord comes round.',
    songs: [
      { title: 'Oye Como Va', artist: 'Santana', id: 'oye-como-va', note: 'with a 9th on the IV' },
      { title: 'Evil Ways', artist: 'Santana' },
      { title: 'Breathe', artist: 'Pink Floyd', note: 'verse, with plainer chords' },
    ],
    pairsWith: [
      { slug: 'andalusian', why: 'A dramatic descent to break up a long vamp.' },
      { slug: 'minor-blues', why: 'Moves to a minor iv, a clear change of mood from this major one.' },
    ],
    similar: [
      { slug: 'minor-anthem', why: 'The same minor home and major IV in a four-chord loop.' },
      { slug: 'modal-sway', why: 'Another two-chord minor vamp, more mysterious.' },
    ],
    lessons: ['modes-dorian-mixolydian', 'funk-rhythm-guitar', 'first-improvisation'],
  },
  {
    slug: 'modal-sway', name: 'The two-chord sway', chart: 'i | VII', mode: 'minor', key: 'E', tempo: 118, strum: POP_STRUM,
    styles: ['folk', 'rock'],
    feel: 'Open, restless, a little mysterious',
    why: 'Two chords next door to each other with no V in sight. There’s no strong pull either way, so it feels like travelling, not arriving.',
    tryThis: 'Let the open B and high E strings ring through both chords. The drone hides the change and makes two chords enough.',
    songs: [
      { title: 'A Horse with No Name', artist: 'America', id: 'horse-with-no-name', note: 'the whole song' },
      { title: 'Break On Through', artist: 'The Doors', note: 'verse' },
      { title: 'Drunken Sailor', artist: 'Traditional' },
    ],
    pairsWith: [
      { slug: 'watchtower', why: 'Add VI and the sway becomes a journey.' },
      { slug: 'house-climb', why: 'More chords for a section that needs a story.' },
    ],
    similar: [
      { slug: 'watchtower', why: 'These two chords plus one more step down.' },
      { slug: 'dorian-vamp', why: 'Another two-chord vamp with a minor home.' },
    ],
    lessons: ['writing-in-a-style', 'chords-in-a-key', 'minor-pentatonic-box-1'],
  },
  {
    slug: 'watchtower', name: 'The watchtower loop', chart: 'i VII | VI VII', mode: 'minor', key: 'A', tempo: 116, strum: TWO_CHORD_STRUM,
    styles: ['rock', 'folk', 'heavy'],
    feel: 'Ominous, epic, endlessly turning',
    why: 'The chords step down two and step up again, always by a whole tone. Without V there’s no real resolution, so the tension just circles, which is ideal for a long solo.',
    tryThis: 'Build with everything except the chords: add strums, get louder, move the solo higher. The loop can carry minutes of it.',
    songs: [
      { title: 'All Along the Watchtower', artist: 'Bob Dylan', note: 'also the Jimi Hendrix version' },
      { title: '(Don’t Fear) The Reaper', artist: 'Blue Öyster Cult' },
      { title: 'Sultans of Swing', artist: 'Dire Straits', id: 'sultans-of-swing', note: 'the instrumental tag and outro solo' },
    ],
    pairsWith: [
      { slug: 'andalusian', why: 'Go on down to V instead of turning back. Sultans of Swing uses both.' },
      { slug: 'modal-sway', why: 'Its first two chords, for a sparser section.' },
    ],
    similar: [
      { slug: 'andalusian', why: 'The same first three chords, ending on a V that demands an answer.' },
      { slug: 'hero-climb', why: 'The same climb back up, to a major home.' },
    ],
    lessons: ['minor-pentatonic-box-1', 'pentatonic-across-the-neck', 'power-chords'],
  },
  {
    slug: 'andalusian', name: 'The Andalusian walk-down', chart: 'i | VII | VI | V', mode: 'minor', key: 'A', tempo: 120, strum: POP_STRUM,
    styles: ['latin', 'rock', 'jazz', 'fifties'],
    feel: 'Fiery, fateful, sultry',
    why: 'The bass walks down the minor scale and stops on a major V, whose raised note strains to go home. The steady descent feels like fate and the last chord feels like a dare.',
    tryThis: 'Stay on the V for a solo and treat it as home. That’s the heart of flamenco.',
    songs: [
      { title: 'Sultans of Swing', artist: 'Dire Straits', id: 'sultans-of-swing', note: 'first half of the verse' },
      { title: 'Hit the Road Jack', artist: 'Ray Charles', note: 'the whole song' },
      { title: 'Stray Cat Strut', artist: 'Stray Cats' },
      { title: 'Runaway', artist: 'Del Shannon', note: 'verse' },
    ],
    pairsWith: [
      { slug: 'watchtower', why: 'The version that turns back at VI, for a section that doesn’t need to resolve.' },
      { slug: 'circle-of-fifths', why: 'Leaps where this walks, in the same key.' },
    ],
    similar: [
      { slug: 'watchtower', why: 'Shares its first three chords.' },
      { slug: 'dark-drop', why: 'Skips the VII and drops straight to VI and V.' },
      { slug: 'house-climb', why: 'Another dramatic minor progression that turns on a major V.' },
    ],
    lessons: ['ear-finding-root-notes', 'minor-pentatonic-box-1', 'chord-tone-soloing'],
  },
  {
    slug: 'dark-drop', name: 'The dark drop', chart: 'i | i | VI | V', mode: 'minor', key: 'E', tempo: 116, strum: DRIVING_STRUM,
    styles: ['heavy', 'rock', 'latin'],
    feel: 'Heavy, menacing, certain',
    why: 'VI and V are one fret apart, and that half-step drop is the darkest move in the minor key. Holding i for two bars first makes the drop land with weight.',
    tryThis: 'Play it in power chords, palm-muted on i and ringing on VI and V.',
    songs: [
      { title: 'Toxicity', artist: 'System of a Down', id: 'toxicity', note: 'heavy riff' },
      { title: 'Seven Nation Army', artist: 'The White Stripes', id: 'seven-nation-army', note: 'with a III on the way down' },
    ],
    pairsWith: [
      { slug: 'minor-pop-loop', why: 'A more melodic chorus in the same key; count it as i – VI – III – VII.' },
      { slug: 'watchtower', why: 'Swap the hard V for VII and the menace eases.' },
    ],
    similar: [
      { slug: 'andalusian', why: 'The same ending, reached one step at a time.' },
      { slug: 'minor-blues', why: 'Uses the same VI to V drop in bars 9 and 10.' },
    ],
    lessons: ['power-chords', 'palm-muting', 'writing-a-riff'],
  },
  {
    slug: 'minor-anthem', name: 'The minor anthem', chart: 'i | III | VII | IV', mode: 'minor', key: 'E', tempo: 86, strum: POP_STRUM,
    styles: ['rock', 'pop'],
    feel: 'Lonely, but walking on',
    why: 'Only the first chord is minor. The other three are major, and the last is major even though the key says it should be minor. That brighter IV gives a sad loop its determination.',
    tryThis: 'Keep your ring and little fingers on the 3rd fret of the top two strings throughout. Every chord gets a shimmer: that’s the Wonderwall sound.',
    songs: [
      { title: 'Boulevard of Broken Dreams', artist: 'Green Day', id: 'boulevard-of-broken-dreams', note: 'verse' },
      { title: 'Wonderwall', artist: 'Oasis', id: 'wonderwall', note: 'verse, two beats each, with sus chords' },
      { title: 'Mad World', artist: 'Tears for Fears' },
    ],
    pairsWith: [
      { slug: 'minor-pop-loop', why: 'Starting a chorus on VI, partway through that loop, lifts it out of the verse’s mood.' },
    ],
    similar: [
      { slug: 'dorian-vamp', why: 'The same major IV, in a two-chord groove.' },
      { slug: 'house-climb', why: 'Starts i – III and also borrows the major IV.' },
      { slug: 'minor-pop-loop', why: 'The more common minor loop, with VI where this has IV.' },
    ],
    lessons: ['modes-dorian-mixolydian', 'chord-embellishments', 'capo-basics'],
  },
  {
    slug: 'house-climb', name: 'The folk-ballad climb', chart: 'i | III | IV | VI | i | III | V | V', mode: 'minor', key: 'A', tempo: 100, strum: POP_STRUM,
    styles: ['folk', 'rock', 'blues'],
    feel: 'Storytelling, haunted, rising',
    why: 'The roots climb from i up to VI, each chord major above a minor home, so the tension grows with every bar. The second line cuts the climb short and stops on V, waiting for the next verse.',
    tryThis: 'Pick it as rolling arpeggios in 6/8, the way The Animals’ version does.',
    songs: [
      { title: 'The House of the Rising Sun', artist: 'The Animals', id: 'house-of-the-rising-sun', note: 'first half of the verse' },
      { title: 'The Pretender', artist: 'Foo Fighters', id: 'the-pretender', note: 'a shorter climb: i – IV – VI' },
    ],
    pairsWith: [
      { slug: 'modal-sway', why: 'Two plain chords for an intro or a breather between verses.' },
      { slug: 'andalusian', why: 'Walks down where this climbs, to the same V.' },
    ],
    similar: [
      { slug: 'minor-anthem', why: 'The same first two chords and the same major IV.' },
      { slug: 'andalusian', why: 'The same key and the same dramatic V.' },
    ],
    lessons: ['arpeggio-picking', 'arpeggios-through-changes', 'swing-and-shuffle'],
  },
];

const BY_SLUG = new Map(PROGRESSIONS.map((s) => [s.slug, s]));

export function progressionBySlug(slug: string): Progression | undefined {
  return BY_SLUG.get(slug);
}

/** The numerals on one line: "I – V – vi – IV". */
export function numeralsText(s: Progression): string {
  return parseChart(s.chart).flat().join(' – ');
}

export function progressionsForLesson(skillId: string): Progression[] {
  return PROGRESSIONS.filter((s) => s.lessons.includes(skillId));
}

export function progressionsForSong(songId: string): { progression: Progression; song: ProgressionSong }[] {
  return PROGRESSIONS.flatMap((progression) => progression.songs.filter((s) => s.id === songId).map((song) => ({ progression, song })));
}
