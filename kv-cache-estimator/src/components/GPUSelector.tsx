import type { GPU } from "../types";

type GPUSelectorProps = {
  gpus: GPU[];
  selectedGpu: GPU | null;
  onSelect: (gpu: GPU) => void;
  gpuCount: number;
  onCountChange: (count: number) => void;
};

export function GPUSelector({
  gpus,
  selectedGpu,
  onSelect,
  gpuCount,
  onCountChange,
}: GPUSelectorProps) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
          <path d="M3 4h10a1 1 0 011 1v6a1 1 0 01-1 1H3a1 1 0 01-1-1V5a1 1 0 011-1z" stroke="var(--accent-1)" strokeWidth="1.5" />
          <path d="M6 7h4v2H6z" stroke="var(--accent-1)" strokeWidth="1.5" />
        </svg>
        <span className="label-xs">Hardware Setup</span>
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <select
          className="input select"
          style={{ flex: "1 1 150px" }}
          value={selectedGpu?.model ?? ""}
          onChange={(e) => {
            const next = gpus.find((gpu) => gpu.model === e.target.value);
            if (next) onSelect(next);
          }}
        >
          {gpus.map((gpu) => (
            <option key={gpu.model} value={gpu.model}>
              {gpu.architecture} - {gpu.model} ({gpu.availableVRAMGB})
            </option>
          ))}
        </select>

        <select
          className="input select"
          style={{ width: 80, flex: "0 0 80px", paddingLeft: 12 }}
          value={gpuCount}
          onChange={(e) => onCountChange(Number(e.target.value))}
        >
          {[1, 2, 4, 8].map((c) => <option key={c} value={c}>x{c}</option>)}
        </select>
      </div>

      {selectedGpu && (
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <div className="stat-chip" style={{ flex: "1 1 100px", padding: "10px 12px" }}>
            <div className="chip-label">Memory</div>
            <div className="chip-value" style={{ fontSize: 13 }}>{selectedGpu.memoryType}</div>
          </div>
          <div className="stat-chip" style={{ flex: "1 1 100px", padding: "10px 12px" }}>
            <div className="chip-label">Total VRAM</div>
            <div className="chip-value" style={{ fontSize: 13, color: "var(--accent-3)" }}>
              {(parseFloat(selectedGpu.availableVRAMGB) * gpuCount).toFixed(2)}GB
            </div>
          </div>
        </div>
      )}
    </div>
  );
}