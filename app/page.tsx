"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import type { Data, Layout } from "plotly.js";
import FilterPanel from "./components/FilterPanel";
import PlanetSizeComparison from "./components/PlanetSizeComparison";

const Plot = dynamic(() => import("react-plotly.js"), { ssr: false });

type ExoplanetRecord = {
  pl_name: string | null;
  pl_rade: number | null;
  pl_orbper: number | null;
  pl_insol: number | null;
  disc_year: number | null;
  discoverymethod: string | null;
};

const METHOD_COLORS = [
  "#60a5fa",
  "#34d399",
  "#f59e0b",
  "#f472b6",
  "#a78bfa",
  "#f87171",
  "#22d3ee",
  "#fb7185",
];

// Rough "potentially Earth-like" check from project rules.
function isPotentiallyEarthLike(planet: ExoplanetRecord): boolean {
  const insol = planet.pl_insol;
  const radius = planet.pl_rade;
  if (typeof insol !== "number" || typeof radius !== "number") {
    return false;
  }
  return insol >= 0.25 && insol <= 1.75 && radius >= 0.5 && radius <= 2.0;
}

export default function Home() {
  const [rawPlanets, setRawPlanets] = useState<ExoplanetRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [habitableZoneOnly, setHabitableZoneOnly] = useState(false);
  const [userEnabledMethods, setUserEnabledMethods] = useState<string[] | null>(null);
  const [userYearRange, setUserYearRange] = useState<[number, number] | null>(null);

  const [selectedPlanet, setSelectedPlanet] = useState<{
    name: string;
    radius: number;
  } | null>(null);

  // Fetch NASA exoplanet data once on first page load.
  useEffect(() => {
    const controller = new AbortController();

    async function fetchPlanets() {
      try {
        setIsLoading(true);
        setErrorMessage(null);

        // Our own API route proxies NASA data server-side (avoids browser CORS block).
        const response = await fetch("/api/planets", {
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error(`NASA API failed with status ${response.status}`);
        }

        const payload = (await response.json()) as ExoplanetRecord[];
        setRawPlanets(payload);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setErrorMessage("Could not load exoplanet data. Please try again.");
      } finally {
        setIsLoading(false);
      }
    }

    fetchPlanets();

    return () => controller.abort();
  }, []);

  // Keep only rows that have all chart fields and positive values for log axes.
  const validPlanets = useMemo(() => {
    return rawPlanets.filter((planet) => {
      const hasName = typeof planet.pl_name === "string" && planet.pl_name.length > 0;
      const hasMethod =
        typeof planet.discoverymethod === "string" && planet.discoverymethod.length > 0;
      const validRadius = typeof planet.pl_rade === "number" && planet.pl_rade > 0;
      const validPeriod = typeof planet.pl_orbper === "number" && planet.pl_orbper > 0;
      return hasName && hasMethod && validRadius && validPeriod;
    });
  }, [rawPlanets]);

  // Set filter defaults once we know what discovery methods and years exist.
  const discoveryMethods = useMemo(() => {
    return [
      ...new Set(
        validPlanets
          .map((planet) => planet.discoverymethod)
          .filter((method): method is string => typeof method === "string"),
      ),
    ].sort();
  }, [validPlanets]);

  const { dataYearMin, dataYearMax } = useMemo(() => {
    const years = validPlanets
      .map((planet) => planet.disc_year)
      .filter((year): year is number => typeof year === "number");
    if (years.length === 0) {
      return { dataYearMin: 1990, dataYearMax: new Date().getFullYear() };
    }
    return { dataYearMin: Math.min(...years), dataYearMax: Math.max(...years) };
  }, [validPlanets]);

  const enabledMethods = userEnabledMethods ?? discoveryMethods;
  const selectedYearMin = userYearRange?.[0] ?? dataYearMin;
  const selectedYearMax = userYearRange?.[1] ?? dataYearMax;

  // Apply sidebar filters before drawing the chart.
  const filteredPlanets = useMemo(() => {
    return validPlanets.filter((planet) => {
      if (habitableZoneOnly && !isPotentiallyEarthLike(planet)) {
        return false;
      }

      if (!enabledMethods.includes(planet.discoverymethod as string)) {
        return false;
      }

      const year = planet.disc_year;
      if (typeof year === "number") {
        if (year < selectedYearMin || year > selectedYearMax) {
          return false;
        }
      }

      return true;
    });
  }, [
    validPlanets,
    habitableZoneOnly,
    enabledMethods,
    selectedYearMin,
    selectedYearMax,
  ]);

  // Build one trace per discovery method so Plotly gives us a legend automatically.
  const chartData = useMemo<Data[]>(() => {
    const byMethod = new Map<string, ExoplanetRecord[]>();
    for (const planet of filteredPlanets) {
      const method = planet.discoverymethod as string;
      const existing = byMethod.get(method) ?? [];
      existing.push(planet);
      byMethod.set(method, existing);
    }

    return Array.from(byMethod.entries())
      .sort((a, b) => b[1].length - a[1].length)
      .map(([method, planets], index) => ({
        type: "scattergl",
        mode: "markers",
        name: method,
        x: planets.map((planet) => planet.pl_orbper as number),
        y: planets.map((planet) => planet.pl_rade as number),
        text: planets.map((planet) => planet.pl_name as string),
        marker: {
          size: 6,
          opacity: 0.8,
          color: METHOD_COLORS[index % METHOD_COLORS.length],
        },
        hovertemplate:
          "<b>%{text}</b><br>" +
          "Orbital period: %{x:.2f} days<br>" +
          "Radius: %{y:.2f} Earth radii<br>" +
          "Discovery method: " +
          method +
          "<extra></extra>",
      }));
  }, [filteredPlanets]);

  const layout: Partial<Layout> = {
    paper_bgcolor: "#020617",
    plot_bgcolor: "#020617",
    font: { color: "#e2e8f0" },
    hoverlabel: { bgcolor: "#111827", font: { color: "#f8fafc" } },
    margin: { l: 70, r: 20, t: 25, b: 65 },
    xaxis: {
      type: "log",
      title: { text: "Orbital period (days, log scale)" },
      gridcolor: "#334155",
      zeroline: false,
    },
    yaxis: {
      type: "log",
      title: { text: "Planet radius (Earth radii, log scale)" },
      gridcolor: "#334155",
      zeroline: false,
    },
    legend: {
      title: { text: "Discovery Method" },
      orientation: "h",
      y: -0.2,
    },
  };

  function handleMethodToggle(method: string) {
    const current = userEnabledMethods ?? discoveryMethods;
    setUserEnabledMethods(
      current.includes(method)
        ? current.filter((item) => item !== method)
        : [...current, method],
    );
  }

  function handleYearMinChange(year: number) {
    const nextMin = Math.min(year, selectedYearMax);
    setUserYearRange([nextMin, selectedYearMax]);
  }

  function handleYearMaxChange(year: number) {
    const nextMax = Math.max(year, selectedYearMin);
    setUserYearRange([selectedYearMin, nextMax]);
  }

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-slate-100 sm:px-8">
      <section className="mx-auto max-w-7xl">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Exoplanet Explorer
        </h1>
        <p className="mt-3 max-w-2xl text-slate-300">
          Explore confirmed exoplanets from NASA. Use the filters to narrow the view,
          then click any point to compare that planet&apos;s size to Earth, Neptune, and Jupiter.
        </p>

        {isLoading ? (
          <div className="mt-8 rounded-xl border border-slate-700 bg-slate-900 p-6">
            Loading NASA exoplanet data...
          </div>
        ) : null}

        {errorMessage ? (
          <div className="mt-8 rounded-xl border border-red-700 bg-red-950/40 p-6 text-red-200">
            {errorMessage}
          </div>
        ) : null}

        {!isLoading && !errorMessage ? (
          <div className="mt-8 grid gap-6 lg:grid-cols-[280px_1fr]">
            <div className="space-y-6">
              <FilterPanel
                habitableZoneOnly={habitableZoneOnly}
                onHabitableZoneChange={setHabitableZoneOnly}
                discoveryMethods={discoveryMethods}
                enabledMethods={enabledMethods}
                onMethodToggle={handleMethodToggle}
                yearMin={dataYearMin}
                yearMax={dataYearMax}
                selectedYearMin={selectedYearMin}
                selectedYearMax={selectedYearMax}
                onYearMinChange={handleYearMinChange}
                onYearMaxChange={handleYearMaxChange}
                filteredCount={filteredPlanets.length}
                totalCount={validPlanets.length}
              />
              <PlanetSizeComparison
                planetName={selectedPlanet?.name ?? null}
                planetRadius={selectedPlanet?.radius ?? null}
              />
            </div>

            <div className="rounded-xl border border-slate-700 bg-slate-900 p-4 shadow-xl">
              <Plot
                data={chartData}
                layout={layout}
                useResizeHandler
                className="h-[70vh] w-full"
                config={{ displaylogo: false, responsive: true }}
                onClick={(event) => {
                  const point = event.points[0];
                  if (!point) {
                    return;
                  }
                  const name = String(point.text ?? "");
                  const radius = Number(point.y);
                  if (name && Number.isFinite(radius) && radius > 0) {
                    setSelectedPlanet({ name, radius });
                  }
                }}
              />
            </div>
          </div>
        ) : null}
      </section>
    </main>
  );
}
