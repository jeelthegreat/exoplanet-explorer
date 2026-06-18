// Reference sizes in Earth radii — used as visual yardsticks.
const REFERENCE_BODIES = [
  { name: "Earth", radius: 1, color: "#3b82f6" },
  { name: "Neptune", radius: 3.88, color: "#6366f1" },
  { name: "Jupiter", radius: 10.97, color: "#f59e0b" },
] as const;

type PlanetSizeComparisonProps = {
  planetName: string | null;
  planetRadius: number | null;
};

export default function PlanetSizeComparison({
  planetName,
  planetRadius,
}: PlanetSizeComparisonProps) {
  // Scale circles so the largest body fits the row width.
  const allRadii = [
    ...REFERENCE_BODIES.map((body) => body.radius),
    ...(planetRadius && planetRadius > 0 ? [planetRadius] : []),
  ];
  const maxRadius = Math.max(...allRadii, 1);

  const bodies = planetName && planetRadius && planetRadius > 0
    ? [
        ...REFERENCE_BODIES,
        { name: planetName, radius: planetRadius, color: "#34d399" },
      ]
    : REFERENCE_BODIES;

  return (
    <section className="rounded-xl border border-slate-700 bg-slate-900 p-5">
      <h2 className="text-lg font-semibold text-slate-100">Planet size comparison</h2>
      <p className="mt-1 text-sm text-slate-400">
        {planetName
          ? `How ${planetName} compares to familiar worlds (radius in Earth radii).`
          : "Click a point on the chart to compare a planet to Earth, Neptune, and Jupiter."}
      </p>

      <div className="mt-6 flex flex-wrap items-end justify-center gap-6 sm:gap-10">
        {bodies.map((body) => {
          const sizePx = Math.max(24, (body.radius / maxRadius) * 120);

          return (
            <div key={body.name} className="flex flex-col items-center gap-2">
              <div
                className="rounded-full border border-slate-600"
                style={{
                  width: sizePx,
                  height: sizePx,
                  backgroundColor: body.color,
                  opacity: 0.85,
                }}
                title={`${body.radius.toFixed(2)} Earth radii`}
              />
              <p className="max-w-[100px] truncate text-center text-xs text-slate-300">
                {body.name}
              </p>
              <p className="text-xs text-slate-500">{body.radius.toFixed(2)} R⊕</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
