import type { InferenceSettings, Precision, Quantization } from "../types";

type InferenceControlsProps = {
  settings: InferenceSettings;
  onChange: (next: InferenceSettings) => void;
};

const precisionOptions: Precision[] = ["fp32", "fp16", "bf16", "int8", "int4"];
const quantizationOptions: Quantization[] = ["none", "awq", "gptq", "bitsandbytes", "marlin", "fp8"];

function ControlGroup({ label, children, tooltip }: { label: string; children: React.ReactNode, tooltip?: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <span className="label-xs" style={{ color: "var(--text-dim)" }}>{label}</span>
        {tooltip && (
          <span style={{ fontSize: 11, color: "var(--text-muted)", cursor: "help" }} title={tooltip}>
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
              <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.2" />
              <path d="M8 5v1.5M8 11v-2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
            </svg>
          </span>
        )}
      </div>
      {children}
    </div>
  );
}

export function InferenceControls({ settings, onChange }: InferenceControlsProps) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24, paddingBottom: 24 }}>
      <div className="divider" />
      
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
          <circle cx="8" cy="8" r="6" stroke="var(--accent-2)" strokeWidth="1.5" strokeDasharray="2 2"/>
          <circle cx="8" cy="8" r="2" fill="var(--accent-2)"/>
        </svg>
        <span className="label-xs">Inference Options</span>
      </div>

      <ControlGroup label="Model Precision" tooltip="Compute/weight precision (Use bfloat16 on Ampere+/Hopper)">
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {precisionOptions.map((opt) => (
            <button
              key={`model-${opt}`}
              className={`pill ${settings.precision === opt ? "active" : ""}`}
              onClick={() => onChange({ ...settings, precision: opt })}
            >
              {opt}
            </button>
          ))}
        </div>
      </ControlGroup>

      <ControlGroup label="KV Cache Precision" tooltip="Precision of KV cache. Reduced precision limits memory overhead.">
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {precisionOptions.map((opt) => (
            <button
              key={`kv-${opt}`}
              className={`pill ${(settings.kvPrecision ?? settings.precision) === opt ? "active" : ""}`}
              onClick={() => onChange({ ...settings, kvPrecision: opt })}
            >
              {opt}
            </button>
          ))}
        </div>
      </ControlGroup>

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <div style={{ flex: "1 1 120px" }}>
          <ControlGroup label="Quantization" tooltip="Loads weights in compressed format">
            <select
              className="input select"
              value={settings.quantization ?? "none"}
              onChange={(e) => onChange({ ...settings, quantization: e.target.value as Quantization })}
            >
              {quantizationOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt === "none" ? "None" : opt.toUpperCase()}
                </option>
              ))}
            </select>
          </ControlGroup>
        </div>
        <div style={{ flex: "1 1 120px" }}>
          <ControlGroup label="GPU Memory Util" tooltip="Fraction of GPU VRAM allocated. Auto calculates required ratio dynamically.">
            <select
              className="input select"
              value={settings.gpuMemoryUtilization?.toString() ?? "auto"}
              onChange={(e) => {
                const val = e.target.value;
                onChange({ ...settings, gpuMemoryUtilization: val === "auto" ? "auto" : Number(val) });
              }}
            >
              <option value="auto">Auto (Calculated)</option>
              {[0.5, 0.6, 0.7, 0.8, 0.9, 0.95].map((v) => (
                <option key={v} value={v}>{v * 100}%</option>
              ))}
            </select>
          </ControlGroup>
        </div>
      </div>

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <div style={{ flex: "1 1 120px" }}>
          <ControlGroup label="Max Model Len" tooltip="Maximum context length">
            <input
              type="number"
              min={1}
              className="input"
              value={settings.maxModelLen ?? ""}
              onChange={(e) => onChange({ ...settings, maxModelLen: Number(e.target.value) || undefined })}
            />
          </ControlGroup>
        </div>
        <div style={{ flex: "1 1 120px" }}>
          <ControlGroup label="Concurrent Users" tooltip="Max concurrent sequences processed in one batch (max_num_seqs)">
            <input
              type="number"
              min={1}
              className="input"
              value={settings.concurrentUsers}
              onChange={(e) => onChange({ ...settings, concurrentUsers: Number(e.target.value) || 1 })}
            />
          </ControlGroup>
        </div>
      </div>

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <div style={{ flex: "1 1 120px" }}>
          <ControlGroup label="Max Batched Tokens" tooltip="Max tokens allowed in a single forward pass">
            <input
              type="number"
              min={1}
              className="input"
              value={settings.maxNumBatchedTokens ?? 2048}
              onChange={(e) => onChange({ ...settings, maxNumBatchedTokens: Number(e.target.value) || undefined })}
            />
          </ControlGroup>
        </div>
        <div style={{ flex: "1 1 120px" }}>
          <ControlGroup label="Block Size" tooltip="PagedAttention block granularity (typically 16, 32, or 64)">
            <select
              className="input select"
              value={settings.blockSize ?? 16}
              onChange={(e) => onChange({ ...settings, blockSize: Number(e.target.value) })}
            >
              {[16, 32, 64].map((v) => (
                <option key={v} value={v}>{v}</option>
              ))}
            </select>
          </ControlGroup>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 8, padding: "16px", background: "var(--bg-2)", border: "1px solid var(--border)", borderRadius: "var(--radius)" }}>
        <label className="checkbox-label" style={{ display: "flex", alignItems: "flex-start", gap: 12, cursor: "pointer" }}>
          <input
            type="checkbox"
            checked={settings.enablePrefixCaching ?? false}
            onChange={(e) => onChange({ ...settings, enablePrefixCaching: e.target.checked })}
            className="custom-checkbox"
          />
          <div style={{ display: "flex", flexDirection: "column", gap: 2, paddingTop: 1 }}>
            <span style={{ fontSize: 13, fontWeight: 500, color: "var(--text)" }}>Enable Prefix Caching</span>
            <span style={{ fontSize: 11, color: "var(--text-muted)", lineHeight: 1.4 }}>Reuses cached KV states for identical prompt prefixes. Best for RAG or system prompts.</span>
          </div>
        </label>

        <label className="checkbox-label" style={{ display: "flex", alignItems: "flex-start", gap: 12, cursor: "pointer" }}>
          <input
            type="checkbox"
            checked={settings.enableChunkedPrefill ?? false}
            onChange={(e) => onChange({ ...settings, enableChunkedPrefill: e.target.checked })}
            className="custom-checkbox"
          />
          <div style={{ display: "flex", flexDirection: "column", gap: 2, paddingTop: 1 }}>
            <span style={{ fontSize: 13, fontWeight: 500, color: "var(--text)" }}>Enable Chunked Prefill</span>
            <span style={{ fontSize: 11, color: "var(--text-muted)", lineHeight: 1.4 }}>Splits long prefill into smaller chunks. Smoothes latency spikes.</span>
          </div>
        </label>
      </div>
    </div>
  );
}