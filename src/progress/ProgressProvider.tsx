'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { importGuestProgress, saveProgressChange } from '@/app/actions/progress';
import type { AccountProgress } from './account';
import { saveErrorMessage, trySave } from './save';
import {
  applyChange, applyLocalChange, clearLocal, emptySnapshot, isEmpty, loadLocal,
  type ProgressChange, type ProgressSnapshot,
} from './snapshot';

interface ProgressContextValue {
  /** 'loading' until a guest's browser storage has been read. */
  mode: 'loading' | 'guest' | 'account';
  email: string | null;
  snapshot: ProgressSnapshot;
  done: Set<string>;
  songDone: Set<string>;
  apply: (change: ProgressChange) => Promise<void>;
  error: string | null;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

/**
 * Holds the learner's progress for every page. Guests' progress lives in
 * localStorage; signed-in learners' progress lives in the database, and any
 * guest progress is merged into the account the first time they sign in.
 */
export function ProgressProvider({ account, children }: { account: AccountProgress | null; children: React.ReactNode }) {
  const [snapshot, setSnapshot] = useState<ProgressSnapshot>(account?.snapshot ?? emptySnapshot());
  const [mode, setMode] = useState<ProgressContextValue['mode']>(account ? 'account' : 'loading');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!account) {
      setSnapshot(loadLocal(localStorage));
      setMode('guest');
      return;
    }
    setSnapshot(account.snapshot);
    setMode('account');
    const guest = loadLocal(localStorage);
    if (isEmpty(guest)) return;
    // If the merge fails, the guest progress stays in storage and is merged on the next page load.
    importGuestProgress(guest).then(
      (merged) => {
        if (!merged) return;
        clearLocal(localStorage);
        setSnapshot(merged);
      },
      () => {},
    );
  }, [account]);

  const apply = useCallback(
    async (change: ProgressChange) => {
      setError(null);
      if (mode !== 'account') {
        setSnapshot(applyLocalChange(localStorage, change));
        return;
      }
      const before = snapshot;
      setSnapshot(applyChange(before, change));
      const result = await trySave(() => saveProgressChange(change));
      if (!result.ok) {
        setSnapshot(before);
        setError(saveErrorMessage(result.reason));
      }
    },
    [snapshot, mode],
  );

  const value = useMemo<ProgressContextValue>(
    () => ({
      mode,
      email: account?.email ?? null,
      snapshot,
      done: new Set(snapshot.skills),
      songDone: new Set(snapshot.songParts),
      apply,
      error,
    }),
    [mode, account, snapshot, apply, error],
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress(): ProgressContextValue {
  const value = useContext(ProgressContext);
  if (!value) throw new Error('useProgress must be used inside <ProgressProvider>');
  return value;
}
