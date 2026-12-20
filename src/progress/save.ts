/** The outcome of saving one progress change to a signed-in learner's account. */
export type SaveResult = { ok: true } | { ok: false; reason: 'signed-out' | 'invalid' | 'unreachable' };

/** Runs a save, turning a request that never reached the server into a failed result instead of a thrown error. */
export async function trySave(save: () => Promise<SaveResult>): Promise<SaveResult> {
  try {
    return await save();
  } catch {
    return { ok: false, reason: 'unreachable' };
  }
}

export function saveErrorMessage(reason: Exclude<SaveResult, { ok: true }>['reason']): string {
  switch (reason) {
    case 'signed-out':
      return 'You were signed out — sign in again to save.';
    case 'unreachable':
      return "Couldn't reach the server, so that wasn't saved. Check your connection and try again.";
    case 'invalid':
      return 'Could not save that change.';
  }
}
