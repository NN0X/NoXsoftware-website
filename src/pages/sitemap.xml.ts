// Every plain page in both languages, with hreflang alternates. The easter eggs stay out: they are secrets.
import type { APIRoute } from "astro";
import { LANGS, SITE_REPOS, SNAPSHOT, pathFor, slugOf } from "../data/site";

export const GET: APIRoute = ({ site }) =>
{
        const origin = (site?.toString() ?? "https://noxsoftware.pl/").replace(/\/$/, "");
        const pages: [string, string][] = [
                ["/", SNAPSHOT.generated],
                ["/projects/", SNAPSHOT.generated],
                ...Object.keys(SITE_REPOS).sort().map((repo): [string, string] => ["/projects/" + slugOf(repo) + "/", SITE_REPOS[repo]?.last ?? SNAPSHOT.generated])
        ];
        const urls = pages.flatMap(([path, lastmod]) => LANGS.map((lang) =>
                "  <url>\n    <loc>" + origin + pathFor(lang, path) + "</loc>\n    <lastmod>" + lastmod + "</lastmod>\n"
                + LANGS.map((alt) => "    <xhtml:link rel=\"alternate\" hreflang=\"" + alt + "\" href=\"" + origin + pathFor(alt, path) + "\"/>\n").join("")
                + "    <xhtml:link rel=\"alternate\" hreflang=\"x-default\" href=\"" + origin + path + "\"/>\n  </url>\n"));
        const xml = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\" xmlns:xhtml=\"http://www.w3.org/1999/xhtml\">\n" + urls.join("") + "</urlset>\n";
        return new Response(xml, { headers: { "Content-Type": "application/xml" } });
};
