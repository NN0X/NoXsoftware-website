import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import projects from "../src/data/projects.json";
import snapshot from "../src/data/repos.json";
import type { ProjectConfig, Repo } from "../src/data/types";

const PROJECTS = projects.projects as ProjectConfig[];
const REPOS = snapshot.repos as unknown as Record<string, Repo>;

describe("private projects", () =>
{
        it("publish nothing about their code, commits or files", () =>
        {
                const hidden = PROJECTS.filter((p) => p.private);
                expect(hidden.map((p) => p.slug)).toContain("hexisland");
                for (const p of hidden)
                {
                        const r = REPOS[p.repo]!;
                        expect(p.excerpt).toBeUndefined();
                        expect(r.excerpt).toBeUndefined();
                        expect([r.log, r.tree, Object.keys(r.activity)]).toEqual([[], [], []]);
                }
        });
});

describe("The Hexagon Island", () =>
{
        it("is played over https on a subdomain of this site, as the server setup says", () =>
        {
                const play = PROJECTS.find((p) => p.slug === "hexisland")!.play!;
                expect(play).toMatch(/^https:\/\/[a-z]+\.noxsoftware\.pl$/);
                expect(readFileSync("server/README.md", "utf8")).toContain("ServerName " + new URL(play).host);
        });
        it("listens where Apache and the updater look for it, and lets this site frame it", () =>
        {
                const unit = readFileSync("server/systemd/noxsoftware-hexisland.service", "utf8");
                expect(unit).toContain("-addr 127.0.0.1:8090");
                expect(unit).toContain("-embed-from https://noxsoftware.pl");
                expect(readFileSync("server/README.md", "utf8")).toContain("ProxyPass / http://127.0.0.1:8090/");
                expect(readFileSync("server/hexisland/pull.sh", "utf8")).toContain("http://127.0.0.1:8090/healthz");
        });
});

describe("project keys on the nvim dashboard", () =>
{
        it("are unique", () =>
        {
                const keys = PROJECTS.map((p) => p.key);
                expect(new Set(keys).size).toBe(keys.length);
        });
});
