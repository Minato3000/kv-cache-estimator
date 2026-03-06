import type { InferenceSettings } from "../types";

export const defaultInferenceSettings: InferenceSettings = {
  precision: "fp16",
  kvPrecision: "fp16",
  concurrentUsers: 1,
  maxModelLen: 8192,
  extraBufferRatio: 1.0,
};