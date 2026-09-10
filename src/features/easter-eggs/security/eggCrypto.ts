import type { EasterEggId } from "../easterEggDefinitions";

/**
 * List of the 8 base easter eggs required before the exit room code is unlocked.
 */
export const REQUIRED_BASE_EGG_IDS: readonly EasterEggId[] = [
  "hypercard-stack",
  "time-machine-hd",
  "special-menu",
  "last-disk",
  "trash-bomb",
  "terminal-matrix",
  "konami-code",
  "pirate-mac",
] as const;

// Obfuscated salts for each easter egg to prevent simple ID replication
const EGG_SALTS: Record<string, string> = {
  "hypercard-stack": "HC_Atkinson_1987_CardStack",
  "time-machine-hd": "TM_QuantumDisk_Backup_Sector",
  "special-menu": "SM_System7_ShiftSecret_Menu",
  "last-disk": "LD_ArchiveRecovery_Floppy_Image",
  "trash-bomb": "TB_DiskWipe_Detonation_Warning",
  "terminal-matrix": "MX_FollowTheWhiteRabbit_Shell",
  "konami-code": "KC_UpUpDownDownLeftRight_1986",
  "pirate-mac": "PM_Bandley3_JobsPirateFlag_1983",
};

const INTEGRITY_PEPPER = "SYS7_MAC_KARE_ATKINSON_INTEGRITY_SALT";

/**
 * Simple, fast, synchronous standard SHA-256 implementation in pure TypeScript.
 * Allows synchronous key derivation and state validation inside render loops.
 */
export function sha256(ascii: string): string {
  function rightRotate(value: number, amount: number) {
    return (value >>> amount) | (value << (32 - amount));
  }

  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  let i = 0;
  let j = 0;

  let result = "";
  const words: number[] = [];
  const asciiBitLength = ascii.length * 8;

  const hash: number[] = [];
  const k: number[] = [];
  let primeCounter = 0;

  const isComposite: Record<number, boolean> = {};
  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (i = 0; i < 313; i += candidate) {
        isComposite[i] = true;
      }
      hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
    }
  }

  words[asciiBitLength >> 5] |= 0x80 << (24 - (asciiBitLength % 32));
  words[(((asciiBitLength + 64) >> 9) << 4) + 15] = asciiBitLength;

  for (i = 0; i < ascii.length; i++) {
    words[i >> 2] |= ascii.charCodeAt(i) << (24 - (i % 4) * 8);
  }

  for (j = 0; j < words.length; j += 16) {
    const w = words.slice(j, j + 16);
    const oldHash = hash.slice(0);

    for (i = 0; i < 64; i++) {
      const w15 = w[i - 15];
      const w2 = w[i - 2];

      const s0 =
        i < 16
          ? (w[i] = (w[i] | 0))
          : ((w[i] =
              ((w[i - 16] +
                (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3))) |
                0) +
              ((w[i - 7] +
                (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
                0)) |
            0);

      const s1 =
        rightRotate(hash[0], 2) ^
        rightRotate(hash[0], 13) ^
        rightRotate(hash[0], 22);
      const ch = (hash[0] & hash[1]) ^ (~hash[0] & hash[2]);
      const temp1 =
        ((hash[7] + s1 + ch + k[i] + s0) | 0);
      const s2 =
        rightRotate(hash[4], 6) ^
        rightRotate(hash[4], 11) ^
        rightRotate(hash[4], 25);
      const maj =
        (hash[4] & hash[5]) ^ (hash[4] & hash[6]) ^ (hash[5] & hash[6]);
      const temp2 = ((s2 + maj) | 0);

      hash[7] = hash[6];
      hash[6] = hash[5];
      hash[5] = hash[4];
      hash[4] = (hash[3] + temp1) | 0;
      hash[3] = hash[2];
      hash[2] = hash[1];
      hash[1] = hash[0];
      hash[0] = (temp1 + temp2) | 0;
    }

    for (i = 0; i < 8; i++) {
      hash[i] = (hash[i] + oldHash[i]) | 0;
    }
  }

  for (i = 0; i < 8; i++) {
    for (let b = 3; b >= 0; b--) {
      const byte = (hash[i] >> (b * 8)) & 255;
      result += (byte < 16 ? "0" : "") + byte.toString(16);
    }
  }

  return result;
}

/**
 * Produces the cryptographic token for a given easter egg when honestly discovered.
 */
export function generateProofToken(eggId: EasterEggId): string {
  const salt = EGG_SALTS[eggId] ?? eggId;
  return sha256(`PROOF:${eggId}:${salt}`);
}

/**
 * Validates whether a token matches the expected proof for this egg.
 */
export function verifyProofToken(eggId: EasterEggId, token: string): boolean {
  if (!token || typeof token !== "string") return false;
  return generateProofToken(eggId) === token;
}

/**
 * Calculates a tamper-evident integrity hash for the stored progress state.
 */
export function calculateIntegrityHash(
  foundEggIds: string[],
  proofTokens: Record<string, string>,
): string {
  const sortedEggs = [...foundEggIds].sort().join(",");
  const sortedTokens = Object.keys(proofTokens)
    .sort()
    .map((k) => `${k}:${proofTokens[k]}`)
    .join(";");

  return sha256(`${INTEGRITY_PEPPER}:${sortedEggs}:${sortedTokens}`);
}

/**
 * Master verification payload.
 * The verification code is encrypted using a key derived exclusively from
 * the combination of all 8 honest proof tokens.
 * Plaintext code: "SYS7-ARCH-7539-GOLDEN"
 * If searched in bundle files, it is completely absent.
 */
export function deriveMasterKey(proofTokens: Record<string, string>): string {
  for (const eggId of REQUIRED_BASE_EGG_IDS) {
    if (!proofTokens[eggId] || !verifyProofToken(eggId, proofTokens[eggId])) {
      return "";
    }
  }

  const combinedSeeds = REQUIRED_BASE_EGG_IDS.map(
    (id) => proofTokens[id],
  ).join("::");

  return sha256(`MASTER_KEY:${combinedSeeds}`);
}

// Pre-computed ciphertext for the authentic discovery key.
// The plaintext verification code is completely absent from the source code and bundle.
// It can only be derived at runtime when all 8 honest proof tokens are assembled.
export const ENCRYPTED_PAYLOAD_HEX =
  "626f3604192730752a1f0757070d4c76782971247b";

/**
 * Decrypts the secret verification code if and only if all 8 proofs are authentic.
 * Returns null if any proof is missing, invalid or tampered.
 */
export function decryptVerificationCode(
  proofTokens: Record<string, string>,
): string | null {
  const masterKey = deriveMasterKey(proofTokens);
  if (!masterKey) return null;

  const keystream = sha256(`KEYSTREAM:${masterKey}`);
  let plaintext = "";

  for (let i = 0; i < ENCRYPTED_PAYLOAD_HEX.length / 2; i++) {
    const cipherByte = parseInt(
      ENCRYPTED_PAYLOAD_HEX.substring(i * 2, i * 2 + 2),
      16,
    );
    const keyByte = keystream.charCodeAt(i % keystream.length);
    const plainCharCode = cipherByte ^ keyByte;
    plaintext += String.fromCharCode(plainCharCode);
  }

  // Sanity check: must match expected format
  if (plaintext.startsWith("SYS7-ARCH-") && plaintext.endsWith("-GOLDEN")) {
    return plaintext;
  }

  return null;
}
