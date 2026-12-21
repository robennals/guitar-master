/** Lower case, with accents removed and apostrophes straightened, so "Beyoncé" and "beyonce" compare equal. */
function fold(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/’/g, "'").toLowerCase();
}

/** Whether every word of `query` appears in at least one of `fields`. A blank query matches everything. */
export function matchesSearch(query: string, fields: string[]): boolean {
  const words = fold(query).split(/\s+/).filter(Boolean);
  const folded = fields.map(fold);
  return words.every((w) => folded.some((f) => f.includes(w)));
}
