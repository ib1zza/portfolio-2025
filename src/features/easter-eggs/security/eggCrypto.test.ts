import { describe, expect, it } from "vitest";
import {
  decryptVerificationCode,
  generateProofToken,
  REQUIRED_BASE_EGG_IDS,
  verifyProofToken,
  calculateIntegrityHash,
  ENCRYPTED_PAYLOAD_HEX,
} from "./eggCrypto";

describe("eggCrypto", () => {
  it("generates unique and verifiable tokens for all required eggs", () => {
    const tokens: Record<string, string> = {};

    for (const eggId of REQUIRED_BASE_EGG_IDS) {
      const token = generateProofToken(eggId);
      expect(token).toBeDefined();
      expect(token.length).toBe(64); // SHA-256 hex
      expect(verifyProofToken(eggId, token)).toBe(true);
      expect(verifyProofToken(eggId, "fake-token")).toBe(false);
      tokens[eggId] = token;
    }

    // All tokens must be unique
    const uniqueTokens = new Set(Object.values(tokens));
    expect(uniqueTokens.size).toBe(REQUIRED_BASE_EGG_IDS.length);
  });

  it("decrypts the secret verification code when all 8 tokens are present and authentic", () => {
    const validTokens: Record<string, string> = {};
    for (const eggId of REQUIRED_BASE_EGG_IDS) {
      validTokens[eggId] = generateProofToken(eggId);
    }

    const code = decryptVerificationCode(validTokens);
    expect(code).toBe("SYS7-ARCH-7539-GOLDEN");
  });

  it("fails decryption if even one token is missing or incorrect", () => {
    const partialTokens: Record<string, string> = {};
    for (const eggId of REQUIRED_BASE_EGG_IDS.slice(0, 7)) {
      partialTokens[eggId] = generateProofToken(eggId);
    }

    expect(decryptVerificationCode(partialTokens)).toBeNull();

    // With a tampered token
    partialTokens["pirate-mac"] = "0000000000000000000000000000000000000000000000000000000000000000";
    expect(decryptVerificationCode(partialTokens)).toBeNull();
  });

  it("computes tamper-evident integrity hash", () => {
    const tokens: Record<string, string> = {
      "hypercard-stack": generateProofToken("hypercard-stack"),
    };
    const hash1 = calculateIntegrityHash(["hypercard-stack"], tokens);
    const hash2 = calculateIntegrityHash(["hypercard-stack"], tokens);
    expect(hash1).toBe(hash2);

    const tamperedHash = calculateIntegrityHash(["hypercard-stack", "time-machine-hd"], tokens);
    expect(tamperedHash).not.toBe(hash1);
  });
});
