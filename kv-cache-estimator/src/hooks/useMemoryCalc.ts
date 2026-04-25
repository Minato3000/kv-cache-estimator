import { useMemo } from "react";
import type { GPU, InferenceSettings, ModelMetadata } from "../types";
import { calculateMemoryBreakdown } from "../lib/memory";

export function useMemoryCalc(
  metadata: ModelMetadata | null,
  settings: InferenceSettings,
  gpu: GPU | null,
  gpuCount: number = 1
) {
  return useMemo(() => {
    if (!metadata) return null;
    return calculateMemoryBreakdown(metadata, settings, gpu, gpuCount);
  }, [metadata, settings, gpu, gpuCount]);
}