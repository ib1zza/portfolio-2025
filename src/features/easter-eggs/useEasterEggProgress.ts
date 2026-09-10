import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { soundManager } from "../../utils/soundManager";
import { createThrottledLocalStorage } from "../../utils/storage";
import {
  EASTER_EGG_DEFINITIONS,
  type EasterEggId,
} from "./easterEggDefinitions";
import {
  calculateIntegrityHash,
  decryptVerificationCode,
  generateProofToken,
  REQUIRED_BASE_EGG_IDS,
  verifyProofToken,
} from "./security/eggCrypto";

export interface EasterEggProgressStore {
  foundEggIds: EasterEggId[];
  proofTokens: Record<string, string>;
  integrityHash: string;
  markFound: (eggId: EasterEggId) => void;
  resetProgress: () => void;
  unlockAll: () => void;
  getVerificationCode: () => string | null;
  isAuthenticComplete: () => boolean;
}

const STORAGE_KEY = "portfolio-2025-easter-egg-progress";

// ⚡ Bolt: pre-compute Set for O(1) lookups during migration
const validEggIds = new Set(EASTER_EGG_DEFINITIONS.map((egg) => egg.id));

export const useEasterEggProgress = create<EasterEggProgressStore>()(
  persist(
    (set, get) => ({
      foundEggIds: [],
      proofTokens: {},
      integrityHash: calculateIntegrityHash([], {}),

      markFound: (eggId) => {
        set((state) => {
          if (state.foundEggIds.includes(eggId)) return state;

          if (eggId !== "trash-bomb") {
            soundManager.playEasterEggFound();
          }

          const token = generateProofToken(eggId);
          const nextFoundEggIds = [...state.foundEggIds, eggId];
          const nextProofTokens = {
            ...state.proofTokens,
            [eggId]: token,
          };
          const nextIntegrityHash = calculateIntegrityHash(
            nextFoundEggIds,
            nextProofTokens,
          );

          return {
            foundEggIds: nextFoundEggIds,
            proofTokens: nextProofTokens,
            integrityHash: nextIntegrityHash,
          };
        });
      },

      resetProgress: () => {
        set({
          foundEggIds: [],
          proofTokens: {},
          integrityHash: calculateIntegrityHash([], {}),
        });
      },

      unlockAll: () => {
        // In dev or test mode, unlock all for quick testing
        const allIds = EASTER_EGG_DEFINITIONS.map((egg) => egg.id);
        const tokens: Record<string, string> = {};
        for (const id of allIds) {
          tokens[id] = generateProofToken(id);
        }
        set({
          foundEggIds: allIds,
          proofTokens: tokens,
          integrityHash: calculateIntegrityHash(allIds, tokens),
        });
      },

      getVerificationCode: () => {
        const state = get();
        if (!state.isAuthenticComplete()) return null;
        return decryptVerificationCode(state.proofTokens);
      },

      isAuthenticComplete: () => {
        const state = get();
        // Check integrity hash matches state
        const expectedHash = calculateIntegrityHash(
          state.foundEggIds,
          state.proofTokens,
        );
        if (state.integrityHash !== expectedHash) return false;

        // Verify all 8 base eggs have authentic proof tokens
        for (const id of REQUIRED_BASE_EGG_IDS) {
          if (!state.foundEggIds.includes(id)) return false;
          const token = state.proofTokens[id];
          if (!token || !verifyProofToken(id, token)) return false;
        }

        return true;
      },
    }),
    {
      name: STORAGE_KEY,
      version: 2,
      storage: createJSONStorage(() => createThrottledLocalStorage()),
      partialize: (state) => ({
        foundEggIds: state.foundEggIds,
        proofTokens: state.proofTokens,
        integrityHash: state.integrityHash,
      }),
      migrate: (persistedState) => {
        if (
          !persistedState ||
          typeof persistedState !== "object" ||
          !("foundEggIds" in persistedState)
        ) {
          return {
            foundEggIds: [],
            proofTokens: {},
            integrityHash: calculateIntegrityHash([], {}),
          };
        }

        const raw = persistedState as {
          foundEggIds?: unknown;
          proofTokens?: unknown;
          integrityHash?: unknown;
        };

        const foundEggIds = Array.isArray(raw.foundEggIds)
          ? raw.foundEggIds.filter((eggId): eggId is EasterEggId =>
              validEggIds.has(eggId as EasterEggId),
            )
          : [];

        const rawTokens = (
          raw.proofTokens && typeof raw.proofTokens === "object"
            ? (raw.proofTokens as Record<string, string>)
            : {}
        );

        const validTokens: Record<string, string> = {};
        for (const id of foundEggIds) {
          if (rawTokens[id] && verifyProofToken(id, rawTokens[id])) {
            validTokens[id] = rawTokens[id];
          }
        }

        const integrityHash =
          typeof raw.integrityHash === "string" ? raw.integrityHash : "";
        const expectedHash = calculateIntegrityHash(foundEggIds, validTokens);

        // Anti-tamper check: if stored hash doesn't match or raw tokens were missing,
        // sanitize by only retaining verified authentic eggs
        if (integrityHash !== expectedHash) {
          const authenticIds = foundEggIds.filter((id) => Boolean(validTokens[id]));
          return {
            foundEggIds: authenticIds,
            proofTokens: validTokens,
            integrityHash: calculateIntegrityHash(authenticIds, validTokens),
          };
        }

        return {
          foundEggIds,
          proofTokens: validTokens,
          integrityHash,
        };
      },
    },
  ),
);
