export type Precision = "fp32" | "fp16" | "bf16" | "int8" | "int4";
export type Quantization = "none" | "awq" | "gptq" | "bitsandbytes" | "marlin" | "fp8";

export type ParameterCountSource = "api" | "config" | "manual" | "estimated" | "unknown";

export type ModelMetadata = {
  modelId: string;
  numHiddenLayers?: number;
  hiddenSize?: number;
  numAttentionHeads?: number;
  numKeyValueHeads?: number;
  maxPositionEmbeddings?: number;
  parameterCount?: number;
  parameterCountSource?: ParameterCountSource;
  modelType?: string;
  architectures?: string[];
};

export type GPU = {
  architecture: string;
  model: string;
  memoryType: string;
  totalPhysicalMB: number;
  totalPhysicalGB: string;
  estOverheadMB: number;
  availableVRAMMB: number;
  availableVRAMGB: string;
  eccStrategy: string;
};

export type InferenceSettings = {
  precision: Precision;
  kvPrecision?: Precision;
  quantization?: Quantization;
  concurrentUsers: number;
  maxModelLen?: number;
  extraBufferRatio?: number;
  
  // Advanced features
  enablePrefixCaching?: boolean;
  blockSize?: number;
  enableChunkedPrefill?: boolean;
  maxNumBatchedTokens?: number;
  gpuMemoryUtilization?: number | "auto";
};

export type MemoryBreakdown = {
  weightsBytes: number;
  weightsMB: number;
  weightsGB: number;
  kvCacheBytes: number;
  kvCacheMB: number;
  kvCacheGB: number;
  totalBytes: number;
  totalMB: number;
  totalGB: number;
  remainingBytes: number;
  remainingMB: number;
  remainingGB: number;
  headroomRatio: number;
  status: "feasible" | "risky" | "incompatible";
  warnings: string[];
};

export type HuggingFaceModelInfo = {
  id: string;
  config?: Record<string, any>;
  safetensors?: {
    total?: number;
  };
  siblings?: Array<{
    rfilename?: string;
  }>;
};