import { useState, useCallback, useMemo } from 'react';
import './App.css';
import './index.css';

// ─────────────────────────────────────────────────────────────
// Constants & Configuration
// ─────────────────────────────────────────────────────────────
const HF_RAW_BASE = 'https://huggingface.co';
const DATA_TYPES = [
  { label: 'FP16 / BF16 (2 bytes)', value: 2 },
  { label: 'FP32 (4 bytes)', value: 4 },
  { label: 'INT8 (1 byte)', value: 1 },
];
const DEFAULT_DTYPE_BYTES = 2;

// ─────────────────────────────────────────────────────────────
// Utility Functions
// ─────────────────────────────────────────────────────────────
const isValidModelId = (id) => /^[a-zA-Z0-9._\-\/]+\/[a-zA-Z0-9._\-\/]+$/.test(id.trim());

const fmtBytes = (bytes) => {
  const gb = bytes / (1024 ** 3); // GiB for memory accuracy
  const mb = bytes / (1024 ** 2);
  return gb >= 1 ? `${gb.toFixed(3)} GiB` : `${mb.toFixed(2)} MiB`;
};

const clamp = (val, min, max) => Math.min(Math.max(val, min), max);

// ─────────────────────────────────────────────────────────────
// Main Component
// ─────────────────────────────────────────────────────────────
function App() {
  const [modelId, setModelId] = useState('Qwen/Qwen3.5-4B');
  const [contextLength, setContextLength] = useState(1024);
  const [concurrentUsers, setConcurrentUsers] = useState(4);
  const [dtypeBytes, setDtypeBytes] = useState(DEFAULT_DTYPE_BYTES);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Simple in-memory cache to avoid redundant fetches
  const configCache = useMemo(() => ({}), []);

  // ───────────────────────────────────────────────────────────
  // Fetch Model Config with CORS fallback & caching
  // ───────────────────────────────────────────────────────────
  const fetchModelConfig = useCallback(async (id) => {
    if (configCache[id]) return configCache[id];
    
    const url = `${HF_RAW_BASE}/${id.trim()}/raw/main/config.json`;
    
    try {
      const response = await fetch(url, { headers: { 'Accept': 'application/json' } });
      if (!response.ok) throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      const config = await response.json();
      configCache[id] = config;
      return config;
    } catch (err) {
      // Fallback hint for CORS issues
      if (err.message.includes('Failed to fetch')) {
        throw new Error('Network error: Hugging Face may block browser requests. Try a backend proxy.');
      }
      throw err;
    }
  }, [configCache]);

  // ───────────────────────────────────────────────────────────
  // Parameter Extraction with Robust Fallbacks
  // ───────────────────────────────────────────────────────────
  const extractModelParameters = (config) => {
    // Prefer nested text/LLM config for multimodal models
    let textConfig = config;
    for (const key of ['text_config', 'language_config', 'llm_config']) {
      if (config[key] && typeof config[key] === 'object') {
        textConfig = config[key];
        break;
      }
    }

    const pick = (obj, keys) => {
      if (!obj || typeof obj !== 'object') return [null, null];
      for (const k of keys) {
        if (Object.prototype.hasOwnProperty.call(obj, k) && obj[k] != null) {
          return [obj[k], k];
        }
      }
      return [null, null];
    };

    const toInt = (x) => {
      if (x == null || typeof x === 'boolean') return null;
      if (typeof x === 'number') return Number.isFinite(x) ? Math.trunc(x) : null;
      if (typeof x === 'string' && /^\d+$/.test(x.trim())) return parseInt(x.trim(), 10);
      return null;
    };

    const [layers] = pick(textConfig, ['num_hidden_layers', 'n_layer', 'num_layers']) || 
                     pick(config, ['num_hidden_layers', 'n_layer']);
    const [hidden] = pick(textConfig, ['hidden_size', 'n_embd', 'd_model']) || 
                     pick(config, ['hidden_size', 'n_embd']);
    const [heads] = pick(textConfig, ['num_attention_heads', 'n_head', 'num_heads']) || 
                    pick(config, ['num_attention_heads', 'n_head']);
    const [kvHeadsRaw] = pick(textConfig, ['num_key_value_heads', 'num_kv_heads', 'n_kv_head']) || 
                         pick(config, ['num_key_value_heads', 'num_kv_heads']);
    const [declHeadDim] = pick(textConfig, ['head_dim', 'attention_head_dim']) || 
                          pick(config, ['head_dim']);

    const layersInt = toInt(layers);
    const hiddenInt = toInt(hidden);
    const headsInt = toInt(heads);
    const kvHeadsInt = toInt(kvHeadsRaw) ?? headsInt; // GQA default
    const declHeadDimInt = toInt(declHeadDim);

    // Compute head_dim with validation
    let headDim = declHeadDimInt;
    if (headDim == null && hiddenInt && headsInt) {
      if (hiddenInt % headsInt === 0) {
        headDim = hiddenInt / headsInt;
      }
    }

    return { layers: layersInt, hidden: hiddenInt, heads: headsInt, kvHeads: kvHeadsInt, headDim };
  };

  // ───────────────────────────────────────────────────────────
  // KV Cache Calculation with Clear Formula
  // ───────────────────────────────────────────────────────────
  const calculateKvCacheSize = (params, ctx, users, dtypeBytes) => {
    const { layers, hidden, heads, kvHeads, headDim } = params;
    const required = [layers, hidden, heads, kvHeads, headDim];
    
    if (required.some(p => p == null)) {
      const missing = ['layers','hidden','heads','kvHeads','headDim']
        .filter((_, i) => required[i] == null).join(', ');
      throw new Error(`Missing model parameters: ${missing}. Check config.json structure.`);
    }

    // Formula: layers × users × seq_len × kv_heads × head_dim × 2 (K+V) × dtype_bytes
    const kvElements = layers * users * ctx * kvHeads * headDim * 2;
    const kvBytes = kvElements * dtypeBytes;

    return { kvElements, kvBytes, formattedSize: fmtBytes(kvBytes) };
  };

  // ───────────────────────────────────────────────────────────
  // Handler with Validation & Error Handling
  // ───────────────────────────────────────────────────────────
  const handleEstimate = async () => {
    setError('');
    setLoading(true);
    
    try {
      // Validate inputs
      if (!isValidModelId(modelId)) {
        throw new Error('Invalid model ID format. Use "org/name" (e.g., meta-llama/Llama-2-7b)');
      }
      const ctx = clamp(parseInt(contextLength) || 0, 1, 1_000_000);
      const users = clamp(parseInt(concurrentUsers) || 0, 1, 10_000);
      
      const config = await fetchModelConfig(modelId);
      const params = extractModelParameters(config);
      const cacheSize = calculateKvCacheSize(params, ctx, users, dtypeBytes);

      setResults({ params, cacheSize, modelId: modelId.trim(), contextLength: ctx, concurrentUsers: users });
    } catch (err) {
      setError(err.message || 'An unexpected error occurred');
      setResults(null);
    } finally {
      setLoading(false);
    }
  };

  // ───────────────────────────────────────────────────────────
  // Render UI
  // ───────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <header className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">KV Cache Memory Estimator</h1>
          <p className="text-gray-600">
            Estimate GPU memory requirements for transformer model inference
          </p>
        </header>

        {/* Input Form */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Model ID */}
            <div className="lg:col-span-2">
              <label htmlFor="modelId" className="block text-sm font-medium text-gray-700 mb-1">
                Model Identifier
              </label>
              <input
                id="modelId"
                type="text"
                value={modelId}
                onChange={(e) => setModelId(e.target.value)}
                placeholder="org/model-name"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                aria-describedby="modelId-help"
              />
              <p id="modelId-help" className="mt-1 text-xs text-gray-500">
                Hugging Face model ID (e.g., meta-llama/Llama-2-7b)
              </p>
            </div>

            {/* Context Length */}
            <div>
              <label htmlFor="contextLength" className="block text-sm font-medium text-gray-700 mb-1">
                Context Length
              </label>
              <input
                id="contextLength"
                type="number"
                value={contextLength}
                onChange={(e) => setContextLength(clamp(parseInt(e.target.value) || 1, 1, 1_000_000))}
                min="1"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            {/* Concurrent Users */}
            <div>
              <label htmlFor="concurrentUsers" className="block text-sm font-medium text-gray-700 mb-1">
                Concurrent Users
              </label>
              <input
                id="concurrentUsers"
                type="number"
                value={concurrentUsers}
                onChange={(e) => setConcurrentUsers(clamp(parseInt(e.target.value) || 1, 1, 10_000))}
                min="1"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            {/* Data Type Selection */}
            <div className="lg:col-span-2">
              <label htmlFor="dtype" className="block text-sm font-medium text-gray-700 mb-1">
                Data Precision
              </label>
              <select
                id="dtype"
                value={dtypeBytes}
                onChange={(e) => setDtypeBytes(parseInt(e.target.value))}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
              >
                {DATA_TYPES.map(dt => (
                  <option key={dt.value} value={dt.value}>{dt.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Action Button */}
          <div className="mt-6 flex justify-center">
            <button
              onClick={handleEstimate}
              disabled={loading}
              className={`px-8 py-3 rounded-lg font-medium transition-colors ${
                loading
                  ? 'bg-gray-400 cursor-not-allowed'
                  : 'bg-blue-600 hover:bg-blue-700 text-white'
              }`}
              aria-busy={loading}
            >
              {loading ? 'Calculating...' : 'Estimate KV Cache'}
            </button>
          </div>

          {/* Error Display */}
          {error && (
            <div 
              className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg"
              role="alert"
              aria-live="polite"
            >
              <p className="text-red-700 text-sm">{error}</p>
            </div>
          )}
        </div>

        {/* Results Section */}
        {results && !loading && (
          <div className="bg-white rounded-xl shadow-lg p-6 animate-fade-in">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              Estimation Results for {results.modelId}
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-6">
              {/* Model Parameters */}
              <div className="space-y-3">
                <h3 className="font-medium text-gray-700 border-b pb-2">Extracted Model Parameters</h3>
                <ParameterRow label="Layers" value={results.params.layers} />
                <ParameterRow label="Hidden Size" value={results.params.hidden} />
                <ParameterRow label="Attention Heads" value={results.params.heads} />
                <ParameterRow label="KV Heads" value={results.params.kvHeads} />
                <ParameterRow label="Head Dimension" value={results.params.headDim} />
              </div>
              
              {/* Runtime Conditions */}
              <div className="space-y-3">
                <h3 className="font-medium text-gray-700 border-b pb-2">Runtime Configuration</h3>
                <ParameterRow label="Context Length" value={results.contextLength} />
                <ParameterRow label="Concurrent Users" value={results.concurrentUsers} />
                <ParameterRow 
                  label="Precision" 
                  value={DATA_TYPES.find(dt => dt.value === dtypeBytes)?.label} 
                />
                <div className="pt-2 border-t mt-2">
                  <ParameterRow 
                    label="Total KV Elements" 
                    value={results.cacheSize.kvElements.toLocaleString()} 
                    strong 
                  />
                </div>
              </div>
            </div>
            
            {/* Final Memory Estimate */}
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-lg border border-blue-200 text-center">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Estimated KV Cache Memory
              </h3>
              <div className="text-4xl font-bold text-blue-700 mb-2">
                {results.cacheSize.formattedSize}
              </div>
              <p className="text-gray-600 text-sm">
                Peak memory for storing keys and values across all layers and users.
                Does not include model weights or activations.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Reusable UI Component
// ─────────────────────────────────────────────────────────────
const ParameterRow = ({ label, value, strong = false }) => (
  <div className="flex justify-between items-center py-1">
    <span className="text-gray-600">{label}</span>
    <span className={`font-medium ${strong ? 'text-blue-700' : ''}`}>
      {value ?? '—'}
    </span>
  </div>
);

export default App;