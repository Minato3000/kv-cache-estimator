import type { HuggingFaceModelInfo, ModelMetadata, ParameterCountSource } from "../types";

const HF_API_BASE = "https://huggingface.co/api/models";
const HF_REPO_BASE = "https://huggingface.co";

const infoCache: Record<string, HuggingFaceModelInfo> = {};
const configCache: Record<string, any> = {};
const jsonCache: Record<string, any> = {};

function buildHeaders(useAuth = false, userToken?: string) {
  const envToken = (import.meta.env.VITE_HF_TOKEN || "").trim();
  const token = userToken?.trim() || envToken;

//   console.log("HF token present:", Boolean(token), "length:", token.length);

  const headers: Record<string, string> = {
    Accept: "application/json",
  };

  if (useAuth && token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return headers;
}

function pick(obj: any, keys: string[]) {
  for (const key of keys) {
    if (obj?.[key] != null) return obj[key];
  }
  return undefined;
}

function toInt(value: unknown) {
  return typeof value === "number" ? Math.trunc(value) : undefined;
}

function extractModelParameters(config: any) {
  let textConfig = config;

  for (const key of ["text_config", "language_config"]) {
    if (config?.[key] && typeof config[key] === "object") {
      textConfig = config[key];
      break;
    }
  }

  const layers = toInt(pick(textConfig, ["num_hidden_layers", "n_layer"]));
  const hiddenSize = toInt(pick(textConfig, ["hidden_size", "n_embd"]));
  const headDim = toInt(pick(textConfig, ["head_dim"]));

  let attentionHeads = toInt(
    pick(textConfig, ["num_attention_heads", "n_head"])
  );

  let keyValueHeads = toInt(
    pick(textConfig, ["num_key_value_heads", "num_kv_heads"])
  );

  let maxPositionEmbeddings = toInt(
    pick(textConfig, [
      "max_position_embeddings",
      "n_positions",
      "max_seq_len",
      "seq_length",
      "model_max_length",
    ])
  );

  const modelType = pick(textConfig, ["model_type"]) ?? pick(config, ["model_type"]);
  const architectures = pick(config, ["architectures"]);

  // Generic inference from hidden_size and head_dim
  if (!attentionHeads && hiddenSize && headDim && hiddenSize % headDim === 0) {
    attentionHeads = hiddenSize / headDim;
  }

  // Generic fallback: if kv heads missing, assume full MHA
  if (!keyValueHeads && attentionHeads) {
    keyValueHeads = attentionHeads;
  }

  // Gemma 3 family fallbacks
  if (modelType === "gemma3_text") {
    // Docs define these fields as part of Gemma3TextConfig defaults
    if (!attentionHeads && hiddenSize && headDim && hiddenSize % headDim === 0) {
      attentionHeads = hiddenSize / headDim;
    }

    if (!attentionHeads && hiddenSize === 2560) {
      attentionHeads = 10;
    }

    if (!keyValueHeads && attentionHeads) {
      // Better than N/A; docs describe num_key_value_heads as a config field
      // but some repo configs omitted it
      keyValueHeads = Math.max(1, Math.floor(attentionHeads / 2));
    }

    if (!maxPositionEmbeddings) {
      maxPositionEmbeddings = 131072;
    }
  }

  return {
    layers,
    hiddenSize,
    attentionHeads,
    keyValueHeads,
    maxPositionEmbeddings,
    modelType,
    architectures,
  };
}

async function fetchJson(url: string, useAuth = false, token?: string) {
  const cacheKey = `${useAuth ? "auth:" : "anon:"}${url}`;
  if (jsonCache[cacheKey]) return jsonCache[cacheKey];

  const headers = buildHeaders(useAuth, token);
  const response = await fetch(url, { headers });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    console.error("HF fetch failed", {
      url,
      useAuth,
      status: response.status,
      statusText: response.statusText,
      tokenPresent: Boolean(token || (import.meta.env.VITE_HF_TOKEN || "").trim()),
      body,
    });
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }

  const data = await response.json();
  jsonCache[cacheKey] = data;
  return data;
}

async function fetchModelInfo(modelId: string, token?: string): Promise<HuggingFaceModelInfo | null> {
  if (infoCache[modelId]) return infoCache[modelId];

  const url = `${HF_API_BASE}/${modelId}`;

  try {
    const response = await fetch(url, {
      headers: buildHeaders(true, token),
    });

    if (!response.ok) {
      return null;
    }

    const info = (await response.json()) as HuggingFaceModelInfo;
    infoCache[modelId] = info;
    return info;
  } catch {
    return null;
  }
}

async function fetchRepoConfig(modelId: string, token?: string) {
  if (configCache[modelId]) return configCache[modelId];

  const candidates = [
    { url: `${HF_REPO_BASE}/${modelId}/raw/main/config.json`, useAuth: false },
    { url: `${HF_REPO_BASE}/${modelId}/resolve/main/config.json`, useAuth: false },
    { url: `${HF_REPO_BASE}/${modelId}/raw/main/config.json`, useAuth: true },
    { url: `${HF_REPO_BASE}/${modelId}/resolve/main/config.json`, useAuth: true },
  ];

  const errors: string[] = [];

  for (const candidate of candidates) {
    try {
      const config = await fetchJson(candidate.url, candidate.useAuth, token);
      configCache[modelId] = config;
      return config;
    } catch (error) {
      errors.push(
        `${candidate.useAuth ? "auth" : "anon"} ${candidate.url} -> ${
          error instanceof Error ? error.message : "unknown error"
        }`
      );
    }
  }

  throw new Error(`Failed to fetch config.json.\n${errors.join("\n")}`);
}

function resolveParameterCountFromApi(info: HuggingFaceModelInfo | null): {
  parameterCount?: number;
  parameterCountSource: ParameterCountSource;
} {
  if (!info) {
    return {
      parameterCount: undefined,
      parameterCountSource: "unknown",
    };
  }

  if (typeof info.safetensors?.total === "number" && info.safetensors.total > 0) {
    return {
      parameterCount: info.safetensors.total,
      parameterCountSource: "api",
    };
  }

  const config = info.config ?? {};

  if (typeof config.num_parameters === "number" && config.num_parameters > 0) {
    return {
      parameterCount: config.num_parameters,
      parameterCountSource: "config",
    };
  }

  return {
    parameterCount: undefined,
    parameterCountSource: "unknown",
  };
}

function resolveParameterCountFromConfig(config: any): {
  parameterCount?: number;
  parameterCountSource: ParameterCountSource;
} {
  const candidates = [
    config?.num_parameters,
    config?.text_config?.num_parameters,
    config?.language_config?.num_parameters,
  ];

  for (const value of candidates) {
    if (typeof value === "number" && value > 0) {
      return {
        parameterCount: value,
        parameterCountSource: "config",
      };
    }
  }

  return {
    parameterCount: undefined,
    parameterCountSource: "unknown",
  };
}

function resolveParameterCountFromSafetensorsIndex(indexJson: any): {
  parameterCount?: number;
  parameterCountSource: ParameterCountSource;
} {
  const totalSizeBytes = indexJson?.metadata?.total_size;

  if (typeof totalSizeBytes === "number" && totalSizeBytes > 0) {
    return {
      parameterCount: undefined,
      parameterCountSource: "unknown",
    };
  }

  return {
    parameterCount: undefined,
    parameterCountSource: "unknown",
  };
}

function resolveParameterCountFromModelId(modelId: string): {
  parameterCount?: number;
  parameterCountSource: ParameterCountSource;
} {
  const match = modelId.match(/(\d+(?:\.\d+)?)\s*[Bb]/);

  if (!match) {
    return {
      parameterCount: undefined,
      parameterCountSource: "unknown",
    };
  }

  const billions = Number(match[1]);

  if (!Number.isFinite(billions) || billions <= 0) {
    return {
      parameterCount: undefined,
      parameterCountSource: "unknown",
    };
  }

  return {
    parameterCount: Math.round(billions * 1e9),
    parameterCountSource: "estimated",
  };
}

export async function fetchHFModelMetadata(modelId: string, token?: string): Promise<ModelMetadata> {
  const cleanedModelId = modelId.trim();

  if (!cleanedModelId) {
    throw new Error("Model ID is required.");
  }

  // fetch config first, because this is what your working JSX version depended on
  const repoConfig = await fetchRepoConfig(cleanedModelId, token);
  const extracted = extractModelParameters(repoConfig);

  // model info is optional / best-effort only
  const info = await fetchModelInfo(cleanedModelId, token);

  let paramInfo = resolveParameterCountFromApi(info);

  if (!paramInfo.parameterCount) {
    paramInfo = resolveParameterCountFromModelId(cleanedModelId);
  }

  return {
    modelId: info?.id || cleanedModelId,
    numHiddenLayers: extracted.layers,
    hiddenSize: extracted.hiddenSize,
    numAttentionHeads: extracted.attentionHeads,
    numKeyValueHeads: extracted.keyValueHeads,
    maxPositionEmbeddings: extracted.maxPositionEmbeddings,
    parameterCount: paramInfo.parameterCount,
    parameterCountSource: paramInfo.parameterCountSource,
    modelType: extracted.modelType,
    architectures: extracted.architectures,
  };
}