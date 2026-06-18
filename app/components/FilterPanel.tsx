type FilterPanelProps = {
  habitableZoneOnly: boolean;
  onHabitableZoneChange: (enabled: boolean) => void;
  discoveryMethods: string[];
  enabledMethods: string[];
  onMethodToggle: (method: string) => void;
  yearMin: number;
  yearMax: number;
  selectedYearMin: number;
  selectedYearMax: number;
  onYearMinChange: (year: number) => void;
  onYearMaxChange: (year: number) => void;
  filteredCount: number;
  totalCount: number;
};

export default function FilterPanel({
  habitableZoneOnly,
  onHabitableZoneChange,
  discoveryMethods,
  enabledMethods,
  onMethodToggle,
  yearMin,
  yearMax,
  selectedYearMin,
  selectedYearMax,
  onYearMinChange,
  onYearMaxChange,
  filteredCount,
  totalCount,
}: FilterPanelProps) {
  return (
    <aside className="rounded-xl border border-slate-700 bg-slate-900 p-5">
      <h2 className="text-lg font-semibold text-slate-100">Filters</h2>
      <p className="mt-1 text-sm text-slate-400">
        Showing {filteredCount.toLocaleString()} of {totalCount.toLocaleString()} planets
      </p>

      {/* Rough habitable-zone filter: Earth-like sunlight + Earth-like size */}
      <label className="mt-5 flex cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          checked={habitableZoneOnly}
          onChange={(event) => onHabitableZoneChange(event.target.checked)}
          className="mt-1 h-4 w-4 rounded border-slate-600 bg-slate-800"
        />
        <span>
          <span className="block text-sm font-medium text-slate-200">
            Potentially Earth-like only
          </span>
          <span className="block text-xs text-slate-400">
            Insolation 0.25–1.75× Earth and radius 0.5–2.0× Earth
          </span>
        </span>
      </label>

      {/* Discovery year range — two sliders so min never crosses max */}
      <div className="mt-6">
        <p className="text-sm font-medium text-slate-200">Discovery year</p>
        <p className="mt-1 text-xs text-slate-400">
          {selectedYearMin} – {selectedYearMax}
        </p>
        <input
          type="range"
          min={yearMin}
          max={yearMax}
          value={selectedYearMin}
          onChange={(event) => onYearMinChange(Number(event.target.value))}
          className="mt-2 w-full accent-sky-400"
        />
        <input
          type="range"
          min={yearMin}
          max={yearMax}
          value={selectedYearMax}
          onChange={(event) => onYearMaxChange(Number(event.target.value))}
          className="mt-2 w-full accent-sky-400"
        />
      </div>

      {/* One checkbox per discovery method */}
      <div className="mt-6">
        <p className="text-sm font-medium text-slate-200">Discovery method</p>
        <div className="mt-2 max-h-48 space-y-2 overflow-y-auto pr-1">
          {discoveryMethods.map((method) => (
            <label key={method} className="flex cursor-pointer items-center gap-2 text-sm text-slate-300">
              <input
                type="checkbox"
                checked={enabledMethods.includes(method)}
                onChange={() => onMethodToggle(method)}
                className="h-4 w-4 rounded border-slate-600 bg-slate-800"
              />
              {method}
            </label>
          ))}
        </div>
      </div>
    </aside>
  );
}
