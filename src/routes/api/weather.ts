import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/weather")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const latitude = url.searchParams.get("lat") || "51.5074";
        const longitude = url.searchParams.get("lon") || "-0.1278";
        try {
          const response = await fetch(
            `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(latitude)}&longitude=${encodeURIComponent(longitude)}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m&timezone=auto`,
          );
          if (!response.ok) throw new Error("Weather provider request failed.");
          return new Response(await response.text(), {
            status: 200,
            headers: { "Content-Type": "application/json", "Cache-Control": "max-age=300" },
          });
        } catch (error) {
          return Response.json(
            { error: error instanceof Error ? error.message : "Weather request failed." },
            { status: 502 },
          );
        }
      },
    },
  },
});
