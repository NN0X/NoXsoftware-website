// The bigger files the shell can show (dwm config, scripts, Advent of Code, Christmas trees), fetched on
// first use so they are not embedded in every page.
import type { APIRoute } from "astro";
import { SNAPSHOT } from "../../data/site";

export const GET: APIRoute = () => new Response(JSON.stringify(SNAPSHOT.extras ?? {}), { headers: { "Content-Type": "application/json" } });
