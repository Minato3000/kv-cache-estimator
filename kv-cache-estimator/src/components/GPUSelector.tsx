import type { GPU } from "../types";

type GPUSelectorProps = {
  gpus: GPU[];
  selectedGpu: GPU | null;
  onSelect: (gpu: GPU) => void;
};

export function GPUSelector({
  gpus,
  selectedGpu,
  onSelect,
}: GPUSelectorProps) {
  return (
    <div className="border border-slate-700 bg-slate-900 p-4 rounded-sm shadow-[4px_4px_0px_0px_rgba(15,23,42,1)]">
      <div className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
        GPU Selector
      </div>

      <select
        value={selectedGpu?.model ?? ""}
        onChange={(e) => {
          const next = gpus.find((gpu) => gpu.model === e.target.value);
          if (next) onSelect(next);
        }}
        className="w-full mt-3 bg-slate-950 border border-slate-700 px-3 py-2 rounded-sm text-slate-100 outline-none focus:border-blue-500"
      >
        {gpus.map((gpu) => (
          <option key={gpu.model} value={gpu.model}>
            {gpu.architecture} - {gpu.model} ({gpu.availableVRAMGB})
          </option>
        ))}
      </select>

      {selectedGpu ? (
        <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div className="border border-slate-700 p-3 rounded-sm bg-slate-950">
            <div className="text-slate-400">Memory Type</div>
            <div className="mt-1 text-slate-100 font-medium">{selectedGpu.memoryType}</div>
          </div>
          <div className="border border-slate-700 p-3 rounded-sm bg-slate-950">
            <div className="text-slate-400">Available VRAM</div>
            <div className="mt-1 text-slate-100 font-medium">{selectedGpu.availableVRAMGB}</div>
          </div>
        </div>
      ) : null}
    </div>
  );
}