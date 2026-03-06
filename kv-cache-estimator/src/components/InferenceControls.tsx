import type { InferenceSettings, Precision } from "../types";

type InferenceControlsProps = {
  settings: InferenceSettings;
  onChange: (next: InferenceSettings) => void;
};

const precisionOptions: Precision[] = ["fp32", "fp16", "bf16", "int8", "int4"];

function PrecisionButton({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: Precision;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "px-3 py-2 border rounded-sm text-sm font-medium uppercase transition-colors",
        active
          ? "border-blue-500 bg-blue-600 text-white"
          : "border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800",
      ].join(" ")}
    >
      {label}
    </button>
  );
}

export function InferenceControls({
  settings,
  onChange,
}: InferenceControlsProps) {
  return (
    <div className="border border-slate-700 bg-slate-900 p-4 rounded-sm shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] space-y-5">
      <div>
        <div className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
          Model Precision
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {precisionOptions.map((option) => (
            <PrecisionButton
              key={`model-${option}`}
              label={option}
              active={settings.precision === option}
              onClick={() =>
                onChange({
                  ...settings,
                  precision: option,
                })
              }
            />
          ))}
        </div>
      </div>

      <div>
        <div className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
          KV Cache Precision
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {precisionOptions.map((option) => (
            <PrecisionButton
              key={`kv-${option}`}
              label={option}
              active={(settings.kvPrecision ?? settings.precision) === option}
              onClick={() =>
                onChange({
                  ...settings,
                  kvPrecision: option,
                })
              }
            />
          ))}
        </div>
      </div>

      <div>
        <label className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
          Max Model Len
        </label>
        <input
          type="number"
          min={1}
          value={settings.maxModelLen ?? ""}
          onChange={(e) =>
            onChange({
              ...settings,
              maxModelLen: Number(e.target.value) || undefined,
            })
          }
          className="w-full mt-2 bg-slate-950 border border-slate-700 px-3 py-2 rounded-sm text-slate-100 outline-none focus:border-blue-500"
        />
      </div>

      <div>
        <label className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
          Max Concurrent Users
        </label>
        <input
          type="number"
          min={1}
          value={settings.concurrentUsers}
          onChange={(e) =>
            onChange({
              ...settings,
              concurrentUsers: Number(e.target.value) || 1,
            })
          }
          className="w-full mt-2 bg-slate-950 border border-slate-700 px-3 py-2 rounded-sm text-slate-100 outline-none focus:border-blue-500"
        />
      </div>

      <div>
        <label className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
          Extra Buffer Ratio
        </label>
        <input
          type="number"
          min={1}
          step={0.01}
          value={settings.extraBufferRatio ?? 1.0}
          onChange={(e) =>
            onChange({
              ...settings,
              extraBufferRatio: Number(e.target.value) || 1.0,
            })
          }
          className="w-full mt-2 bg-slate-950 border border-slate-700 px-3 py-2 rounded-sm text-slate-100 outline-none focus:border-blue-500"
        />
      </div>
    </div>
  );
}