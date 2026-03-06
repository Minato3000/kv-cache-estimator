import { useState } from "react";
import { ModelSearch } from "./components/ModelSearch";
import { ParameterGrid } from "./components/ParameterGrid";
import { InferenceControls } from "./components/InferenceControls";
import { GPUSelector } from "./components/GPUSelector";
import { MemoryBarChart } from "./components/MemoryBarChart";
import { flatGpuData } from "./data/gpuData";
import { defaultInferenceSettings } from "./lib/defaults";
import { fetchHFModelMetadata } from "./lib/hf";
import { useMemoryCalc } from "./hooks/useMemoryCalc";
import type { GPU, ModelMetadata } from "./types";

export default function App() {
  const [modelId, setModelId] = useState("mistralai/Mistral-Small-3.2-24B-Instruct-2506");
  const [metadata, setMetadata] = useState<ModelMetadata | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [gpu, setGpu] = useState<GPU | null>(flatGpuData[0] ?? null);
  const [settings, setSettings] = useState(defaultInferenceSettings);

  const result = useMemoryCalc(metadata, settings, gpu);

  const handleFetchModel = async () => {
    try {
      setLoading(true);
      setError("");
      const data = await fetchHFModelMetadata(modelId.trim());
      setMetadata(data);
    } catch (err) {
      setMetadata(null);
      setError(err instanceof Error ? err.message : "Failed to fetch model metadata.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        <header className="border border-slate-700 bg-slate-900 p-4 rounded-sm shadow-[4px_4px_0px_0px_rgba(15,23,42,1)]">
          <div className="text-xs uppercase tracking-[0.2em] text-slate-400 font-semibold">
            LLM Deployment Utility
          </div>
          <h1 className="mt-2 text-3xl font-semibold">VRAM & KV Cache Memory Estimator</h1>
          <p className="mt-2 text-slate-400 max-w-3xl">
            Estimate weight memory, KV cache growth, and GPU feasibility for Hugging Face models under configurable inference settings.
          </p>
        </header>

        <ModelSearch
          modelId={modelId}
          onModelIdChange={setModelId}
          onFetch={handleFetchModel}
          loading={loading}
          error={error}
        />

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="xl:col-span-2 space-y-6">
            <ParameterGrid metadata={metadata} />
            {/* <MemoryBarChart result={result} gpu={gpu} /> */}
            <MemoryBarChart
                result={result}
                gpu={gpu}
                modelPrecision={settings.precision}
                kvPrecision={settings.kvPrecision ?? settings.precision}
            />
          </div>

          <div className="space-y-6">
            <GPUSelector
              gpus={flatGpuData}
              selectedGpu={gpu}
              onSelect={setGpu}
            />
            <InferenceControls
              settings={settings}
              onChange={setSettings}
            />
          </div>
        </div>
      </div>
    </div>
  );
}