import { HF_RAW_BASE } from '../constants/config';

// In-memory cache for config fetching
const configCache = {};

export const fetchModelConfig = async (id) => {
  if (configCache[id]) return configCache[id];
  const url = `${HF_RAW_BASE}/${id.trim()}/raw/main/config.json`;
  
  const response = await fetch(url, { headers: { 'Accept': 'application/json' } });
  if (!response.ok) throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  
  const config = await response.json();
  configCache[id] = config;
  return config;
};

export const extractModelParameters = (config) => {
  let textConfig = config;
  for (const key of ['text_config', 'language_config']) {
    if (config[key] && typeof config[key] === 'object') {
      textConfig = config[key];
      break;
    }
  }

  const pick = (obj, keys) => {
    for (const k of keys) {
      if (obj?.[k] != null) return obj[k];
    }
    return null;
  };

  const toInt = (x) => (typeof x === 'number' ? Math.trunc(x) : null);

  const layers = toInt(pick(textConfig, ['num_hidden_layers', 'n_layer']));
  const hidden = toInt(pick(textConfig, ['hidden_size', 'n_embd']));
  const heads = toInt(pick(textConfig, ['num_attention_heads', 'n_head']));
  const kvHeads = toInt(pick(textConfig, ['num_key_value_heads', 'num_kv_heads'])) || heads;
  const headDim = toInt(pick(textConfig, ['head_dim'])) || (hidden && heads ? hidden / heads : null);

  return { layers, hidden, heads, kvHeads, headDim };
};

export const calculateKvCacheSize = (params, ctx, users, dtypeBytes) => {
  const { layers, kvHeads, headDim } = params;
  if (![layers, kvHeads, headDim].every(Boolean)) {
    throw new Error('Missing critical model parameters for KV calculation.');
  }
  const kvElements = layers * users * ctx * kvHeads * headDim * 2;
  return kvElements * dtypeBytes;
};