type PerformanceWithMemory = Performance & {
  memory?: { usedJSHeapSize: number };
};

const FALLBACK_BLOCK_KB = 384;
const SYSTEM_BASE_KB = 1024;
const UNUSED_MODULO_KB = 8192;

export const getMacintoshMemory = (windowCount: number) => {
  const memory = (performance as PerformanceWithMemory).memory;
  const usedKb = memory
    ? Math.max(1, Math.round(memory.usedJSHeapSize / 1024))
    : windowCount * FALLBACK_BLOCK_KB + SYSTEM_BASE_KB;
  const unusedKb = Math.max(128, UNUSED_MODULO_KB - (usedKb % UNUSED_MODULO_KB));

  return { usedKb, unusedKb };
};

export const formatMemoryKb = (kb: number) => {
  if (kb >= 1024) {
    const megabytes = kb / 1024;
    return `${megabytes >= 10 ? megabytes.toFixed(0) : megabytes.toFixed(1)} MB`;
  }

  return `${kb} K`;
};
