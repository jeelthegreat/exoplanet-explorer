import { NextResponse } from "next/server";

// NASA TAP endpoint — fetched server-side because the archive does not allow browser CORS.
const NASA_EXOPLANET_URL =
  "https://exoplanetarchive.ipac.caltech.edu/TAP/sync?query=select+pl_name,pl_rade,pl_orbper,pl_insol,disc_year,discoverymethod+from+ps+where+default_flag=1&format=json";

export async function GET() {
  try {
    const response = await fetch(NASA_EXOPLANET_URL, {
      next: { revalidate: 3600 },
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: "NASA API request failed" },
        { status: response.status },
      );
    }

    const planets = await response.json();
    return NextResponse.json(planets);
  } catch {
    return NextResponse.json(
      { error: "Could not reach NASA Exoplanet Archive" },
      { status: 502 },
    );
  }
}
