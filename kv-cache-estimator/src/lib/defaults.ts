import type { InferenceSettings } from "../types";

export const defaultInferenceSettings: InferenceSettings = {
  precision: "fp16",
  kvPrecision: "fp16",
  quantization: "none",
  concurrentUsers: 1,
  maxModelLen: 8192,
  extraBufferRatio: 1.0,
  enablePrefixCaching: false,
  blockSize: 16,
  enableChunkedPrefill: false,
  maxNumBatchedTokens: 2048,
  gpuMemoryUtilization: "auto",
};