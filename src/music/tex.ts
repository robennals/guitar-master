import * as alphaTab from '@coderline/alphatab';

interface Diagnostic {
  message: string;
  start?: { line: number; col: number };
}
interface DiagnosticBag {
  items: Diagnostic[];
}

/** Parses alphaTex and returns null if it's valid, or a readable error message. */
export function checkTex(tex: string): string | null {
  try {
    const importer = new alphaTab.importer.AlphaTexImporter();
    importer.initFromString(tex, new alphaTab.Settings());
    importer.readScore();
    return null;
  } catch (e) {
    const inner = (e as { cause?: Record<string, DiagnosticBag | undefined> }).cause;
    const items = inner
      ? [inner.lexerDiagnostics, inner.parserDiagnostics, inner.semanticDiagnostics].flatMap((b) => b?.items ?? [])
      : [];
    if (items.length === 0) return e instanceof Error ? e.message : String(e);
    return items
      .map((d) => (d.start ? `line ${d.start.line}, col ${d.start.col}: ${d.message}` : d.message))
      .join('; ');
  }
}
