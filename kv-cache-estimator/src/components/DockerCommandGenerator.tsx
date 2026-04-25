import { useState, useEffect } from "react";
import type { InferenceSettings, MemoryBreakdown, GPU } from "../types";

type DockerCommandGeneratorProps = {
  modelId: string;
  hfToken: string;
  gpuCount: number;
  settings: InferenceSettings;
  result: MemoryBreakdown | null;
  gpu: GPU | null;
};

function generateContainerName(modelId: string, settings: InferenceSettings) {
  const parts = modelId.split("/").pop() || "model";
  const baseNameMatch = parts.match(/^([A-Za-z0-9]+)/);
  const baseName = baseNameMatch ? baseNameMatch[1]?.toLowerCase() || "model" : "model";
  const sizeMatch = parts.match(/(\d+(?:\.\d+)?[Bb])/i);
  const size = sizeMatch ? sizeMatch[1]?.toUpperCase() || "" : "";
  const quant = settings.quantization && settings.quantization !== "none" ? settings.quantization : settings.precision;
  return `vllm_${baseName}${size ? `_${size}` : ""}_${quant}`;
}

export function DockerCommandGenerator({
  modelId,
  hfToken,
  gpuCount,
  settings,
  result,
  gpu,
}: DockerCommandGeneratorProps) {
  const [command, setCommand] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const containerName = generateContainerName(modelId.trim() || "model", settings);
    
    let cmd = `docker run --runtime nvidia --gpus all \\\n  --name ${containerName} \\\n  -v ~/.cache/huggingface:/root/.cache/huggingface \\`;
    
    if (hfToken.trim()) {
      cmd += `\n  --env "HUGGING_FACE_HUB_TOKEN=${hfToken.trim()}" \\`;
    }
    
    cmd += `\n  -p 8000:8000 \\\n  --ipc=host \\\n  vllm/vllm-openai:latest \\\n  --model ${modelId.trim() || "<model_id>"} \\\n  --tensor-parallel-size ${gpuCount}`;

    if (settings.maxModelLen) {
      cmd += ` \\\n  --max-model-len ${settings.maxModelLen}`;
    }

    if (settings.concurrentUsers) {
      cmd += ` \\\n  --max-num-seqs ${settings.concurrentUsers}`;
    }

    // Dynamic GPU Memory Utilization
    let gpuMemUtil = 0.90;
    const isAuto = settings.gpuMemoryUtilization === "auto" || settings.gpuMemoryUtilization === undefined;
    
    if (isAuto) {
      if (result && gpu && gpu.availableVRAMMB > 0) {
        const totalAvailMB = gpu.availableVRAMMB * gpuCount;
        // TotalMB required + some headroom, min 0.1, max 0.99
        gpuMemUtil = Math.min(0.99, Math.max(0.1, (result.totalMB / totalAvailMB) + 0.05));
      }
    } else {
      gpuMemUtil = settings.gpuMemoryUtilization as number;
    }
    cmd += ` \\\n  --gpu-memory-utilization ${gpuMemUtil.toFixed(2)}`;

    const precisionMap: Record<string, string> = {
      fp32: "float",
      fp16: "half",
      bf16: "bfloat16",
    };

    if (precisionMap[settings.precision]) {
      cmd += ` \\\n  --dtype ${precisionMap[settings.precision]}`;
    }

    if (settings.quantization && settings.quantization !== "none") {
      cmd += ` \\\n  --quantization ${settings.quantization}`;
    }

    const kvPrecisionMap: Record<string, string> = {
      int8: "fp8",
    };

    if (settings.kvPrecision && kvPrecisionMap[settings.kvPrecision]) {
      cmd += ` \\\n  --kv-cache-dtype ${kvPrecisionMap[settings.kvPrecision]}`;
    }
    
    if (settings.enablePrefixCaching) {
      cmd += ` \\\n  --enable-prefix-caching`;
    }
    
    if (settings.blockSize && settings.blockSize !== 16) {
      cmd += ` \\\n  --block-size ${settings.blockSize}`;
    }
    
    if (settings.enableChunkedPrefill) {
      cmd += ` \\\n  --enable-chunked-prefill`;
    }
    
    if (settings.maxNumBatchedTokens) {
      cmd += ` \\\n  --max-num-batched-tokens ${settings.maxNumBatchedTokens}`;
    }

    cmd += ` \\\n  --trust-remote-code`;

    setCommand(cmd);
  }, [modelId, hfToken, gpuCount, settings, result, gpu]);

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy!", err);
    }
  };

  return (
    <div className="card fade-up" style={{ padding: "20px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
            <path d="M3 4h10M3 8h7M3 12h10" stroke="var(--accent-1)" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <span className="label-xs">Run Command</span>
        </div>
        <button className="btn-ghost" onClick={copyToClipboard} style={{ padding: "6px 12px" }}>
          {copied ? (
            <>
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
                <path d="M13 5L6 12l-3-3" stroke="var(--green)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <span style={{ color: "var(--green)" }}>Copied!</span>
            </>
          ) : (
            <>
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
                <path d="M6 6h6v6H6zM4 10H2V2h8v2" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/>
              </svg>
              Copy Code
            </>
          )}
        </button>
      </div>

      <textarea
        className="mono-textarea"
        value={command}
        onChange={(e) => setCommand(e.target.value)}
        spellCheck={false}
        style={{ height: 260 }}
      />
      
      <div style={{ marginTop: 12, fontSize: 11.5, color: "var(--text-muted)", lineHeight: 1.5 }}>
        Adjust <code>--gpu-memory-utilization</code>, <code>--quantization</code>, or <code>--enforce-eager</code> if needed for your specific deployment.
      </div>
    </div>
  );
}
