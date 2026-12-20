import * as alphaTab from '@coderline/alphatab';

/** Parses alphaTex and returns null if it's valid, or a readable error message. */
export function checkTex(tex: string): string | null {
  try {
    const importer = new alphaTab.importer.AlphaTexImporter();
    importer.initFromString(tex, new alphaTab.Settings());
    importer.readScore();
    return null;
  } catch (e) {
    // alphaTab wraps the parse diagnostics in the `cause` of an UnsupportedFormatError.
    const cause = e instanceof Error ? e.cause : undefined;
    const items = cause instanceof alphaTab.importer.AlphaTexErrorWithDiagnostics ? [...cause.iterateDiagnostics()] : [];
    if (items.length === 0) return e instanceof Error ? e.message : String(e);
    return items
      .map((d) => (d.start ? `line ${d.start.line}, col ${d.start.col}: ${d.message}` : d.message))
      .join('; ');
  }
}
