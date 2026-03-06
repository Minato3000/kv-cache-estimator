import type { GPU, MemoryBreakdown } from "../types";

type MemoryBarChartProps = {
  result: MemoryBreakdown | null;
  gpu: GPU | null;
  modelPrecision?: string;
  kvPrecision?: string;
};

function getStatusClasses(status: MemoryBreakdown["status"]) {
  switch (status) {
    case "feasible":
      return "border-green-500 bg-green-600 text-white";
    case "risky":
      return "border-yellow-500 bg-yellow-500 text-slate-950";
    case "incompatible":
      return "border-red-500 bg-red-600 text-white";
    default:
      return "border-slate-700 bg-slate-900 text-slate-100";
  }
}

export function MemoryBarChart({
  result,
  gpu,
  modelPrecision,
  kvPrecision,
}: MemoryBarChartProps) {
  if (!result || !gpu) {
    return (
      <div className="border border-dashed border-slate-700 bg-slate-900 p-6 rounded-sm text-slate-400">
        Select a GPU and load a model to view the VRAM breakdown.
      </div>
    );
  }

  const capacityMB = gpu.availableVRAMMB;
  const weightsPct = Math.max(0, Math.min(100, (result.weightsMB / capacityMB) * 100));
  const kvPct = Math.max(0, Math.min(100 - weightsPct, (result.kvCacheMB / capacityMB) * 100));
  const usedPct = Math.max(0, Math.min(100, (result.totalMB / capacityMB) * 100));
  const freePct = Math.max(0, 100 - usedPct);

  return (
    <div className="border border-slate-700 bg-slate-900 p-4 rounded-sm shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
            VRAM Utilization
          </div>
          <div className="mt-1 text-lg font-medium text-slate-100">
            {gpu.model}
          </div>
        </div>

        <div
          className={`px-3 py-1 rounded-sm border text-xs font-semibold uppercase ${getStatusClasses(
            result.status
          )}`}
        >
          {result.status}
        </div>
      </div>

      <div className="w-full h-8 border border-slate-700 rounded-sm overflow-hidden bg-slate-950 flex">
        <div
          className="h-full bg-blue-600"
          style={{ width: `${weightsPct}%` }}
          title={`Weights: ${result.weightsGB.toFixed(2)} GB`}
        />
        <div
          className="h-full bg-cyan-400"
          style={{ width: `${kvPct}%` }}
          title={`KV Cache: ${result.kvCacheGB.toFixed(2)} GB`}
        />
        <div
          className="h-full bg-slate-800"
          style={{ width: `${freePct}%` }}
          title={`Free: ${Math.max(0, result.remainingGB).toFixed(2)} GB`}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-sm">
        <div className="border border-slate-700 p-3 rounded-sm bg-slate-950">
          <div className="text-slate-400">Weights</div>
          <div className="mt-1 text-slate-100 font-medium">
            {result.weightsGB.toFixed(2)} GB
          </div>
        </div>

        <div className="border border-slate-700 p-3 rounded-sm bg-slate-950">
          <div className="text-slate-400">KV Cache</div>
          <div className="mt-1 text-slate-100 font-medium">
            {result.kvCacheGB.toFixed(2)} GB
          </div>
        </div>

        <div className="border border-slate-700 p-3 rounded-sm bg-slate-950">
          <div className="text-slate-400">Total</div>
          <div className="mt-1 text-slate-100 font-medium">
            {result.totalGB.toFixed(2)} GB
          </div>
        </div>

        <div className="border border-slate-700 p-3 rounded-sm bg-slate-950">
          <div className="text-slate-400">Remaining</div>
          <div className="mt-1 text-slate-100 font-medium">
            {result.remainingGB.toFixed(2)} GB
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
        <div className="border border-slate-700 p-3 rounded-sm bg-slate-950">
          <div className="text-slate-400">Model Precision</div>
          <div className="mt-1 text-slate-100 font-medium">
            {modelPrecision ?? "N/A"}
          </div>
        </div>
        <div className="border border-slate-700 p-3 rounded-sm bg-slate-950">
          <div className="text-slate-400">KV Precision</div>
          <div className="mt-1 text-slate-100 font-medium">
            {kvPrecision ?? modelPrecision ?? "N/A"}
          </div>
        </div>
      </div>

      {result.warnings.length > 0 ? (
        <div className="border border-yellow-700 bg-yellow-950 p-3 rounded-sm">
          <div className="text-xs uppercase tracking-wider text-yellow-300 font-semibold">
            Warnings
          </div>
          <ul className="mt-2 space-y-1 text-sm text-yellow-200">
            {result.warnings.map((warning) => (
              <li key={warning}>• {warning}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}