'use client';
import { createContext, useContext } from 'react';

/**
 * Where a widget on a lesson card puts its controls: the bar along the bottom
 * of the screen, beside Back and Next. `undefined` outside a card (song pages);
 * null on a card whose bar isn't on the page yet.
 */
const CardSlot = createContext<HTMLElement | null | undefined>(undefined);

export const CardSlotProvider = CardSlot.Provider;
export const useCardSlot = () => useContext(CardSlot);
