import type {
  GPU,
  InferenceSettings,
  MemoryBreakdown,
  ModelMetadata,
  Precision,
} from "../types";
import { bytesToGB, bytesToMB, mbToBytes } from "./format";

export function getBytesPerParam(precision: Precision) {
  switch (precision) {
    case "fp32":
      return 4;
    case "fp16":
    case "bf16":
      return 2;
    case "int8":
      return 1;
    case "int4":
      return 0.5;
    default:
      return 2;
  }
}

export function getEffectiveContextLength(settings: InferenceSettings, metadata?: ModelMetadata) {
  // If settings.maxModelLen is undefined, fallback to a default (e.g., 4096)
  const cappedByUser = settings.maxModelLen ?? 1024; 
  const cappedByModel = metadata?.maxPositionEmbeddings
    ? Math.min(cappedByUser, metadata.maxPositionEmbeddings)
    : cappedByUser;

  return cappedByModel;
}

export function calculateWeightsBytes(parameterCount?: number, precision: Precision = "fp16") {
  if (!parameterCount || parameterCount <= 0) return 0;
  return parameterCount * getBytesPerParam(precision);
}

export function calculateKVCacheBytes(metadata: ModelMetadata, settings: InferenceSettings) {
  const L = metadata.numHiddenLayers;
  const H = metadata.hiddenSize;
  const nHeads = metadata.numAttentionHeads;
  const nKVHeads = metadata.numKeyValueHeads ?? metadata.numAttentionHeads;
  const T = getEffectiveContextLength(settings, metadata);
  const U = settings.concurrentUsers;
  const B = getBytesPerParam(settings.kvPrecision ?? settings.precision);

  if (!L || !H || !nHeads || !nKVHeads || !T || !U) return 0;

  const dHead = H / nHeads;

  return 2 * L * T * U * nKVHeads * dHead * B;
}

export function calculateMemoryBreakdown(
  metadata: ModelMetadata,
  settings: InferenceSettings,
  gpu: GPU | null,
  gpuCount: number = 1
): MemoryBreakdown {
  const warnings: string[] = [];

  if (!metadata.parameterCount || metadata.parameterCount <= 0) {
    warnings.push("Parameter count could not be resolved from Hugging Face metadata.");
    }

  if (!metadata.numKeyValueHeads && metadata.numAttentionHeads) {
    warnings.push("num_key_value_heads missing; assuming num_attention_heads.");
  }

  const weightsBytes = calculateWeightsBytes(metadata.parameterCount, settings.precision);
  const kvCacheBytes = calculateKVCacheBytes(metadata, settings);

  const rawTotalBytes = weightsBytes + kvCacheBytes;

  const bufferRatio = settings.extraBufferRatio ?? 1.0;
  const totalBytes = rawTotalBytes * bufferRatio;

  const availableBytes = gpu ? mbToBytes(gpu.availableVRAMMB) * gpuCount : 0;
  const remainingBytes = gpu ? availableBytes - totalBytes : 0;
  const headroomRatio = gpu && availableBytes > 0 ? remainingBytes / availableBytes : 0;

  let status: MemoryBreakdown["status"] = "incompatible";

  if (!gpu) {
    warnings.push("No GPU selected.");
  } else if (weightsBytes > availableBytes) {
    status = "incompatible";
    warnings.push("Model weights alone exceed available VRAM.");
  } else if (totalBytes > availableBytes) {
    status = "incompatible";
    warnings.push("Total estimated memory exceeds available VRAM.");
  } else if (headroomRatio < 0.1) {
    status = "risky";
    warnings.push("Low VRAM headroom. Small workload changes may trigger OOM.");
  } else {
    status = "feasible";
  }

  return {
    weightsBytes,
    weightsMB: bytesToMB(weightsBytes),
    weightsGB: bytesToGB(weightsBytes),
    kvCacheBytes,
    kvCacheMB: bytesToMB(kvCacheBytes),
    kvCacheGB: bytesToGB(kvCacheBytes),
    totalBytes,
    totalMB: bytesToMB(totalBytes),
    totalGB: bytesToGB(totalBytes),
    remainingBytes,
    remainingMB: bytesToMB(remainingBytes),
    remainingGB: bytesToGB(remainingBytes),
    headroomRatio,
    status,
    warnings,
  };
}