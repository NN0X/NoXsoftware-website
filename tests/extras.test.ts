import { describe, expect, it } from "vitest";
import { ansiRuns, isStub, parseAoc } from "../scripts/extras.mjs";
import { aocTime, bag, commitFortunes, swapTreeColours } from "../src/lib/shell";
import { addExtraFiles, isDir, isFile, listDir } from "../src/scripts/desktop/fs";
import type { Repo } from "../src/data/types";

describe("build-time extras", () =>
{
        it("reads the days, languages and timings out of the Advent of Code README", () =>
        {
                const readme = "# Advent of Code 2025\n\n## Plan\n\n### Day 1 - C \\[DONE\\]\n\n- task1: 0,00s user 0,00s system 45% cpu 0,002 total\n- task2: 0,01s user\n\n### Day 4 - Linux x86-64 NASM Assembly - instead of Zig \\[DONE\\]\n### Day 13 - Zig\n\n## Notes\n- not a day\n";
                expect(parseAoc(readme)).toEqual([
                        { day: 1, lang: "C", done: true, notes: ["task1: 0,00s user 0,00s system 45% cpu 0,002 total", "task2: 0,01s user"] },
                        { day: 4, lang: "Linux x86-64 NASM Assembly - instead of Zig", done: true, notes: [] },
                        { day: 13, lang: "Zig", done: false, notes: [] }
                ]);
                expect(aocTime("task1: 0,00s user 0,00s system 45% cpu 0,002 total")).toBe("0,002 s");
                expect(aocTime("task2: 0,01s user")).toBeNull();
        });

        it("leaves out placeholder scripts", () =>
        {
                expect(isStub("#!/bin/bash\n\necho \"WiP\"\n\n# get CPU usage\n# get GPU usage\n")).toBe(true);
                expect(isStub("#!/bin/bash\namixer -D pulse sset Master 5%+ > /dev/null\n")).toBe(false);
        });

        it("turns tree.py's colour codes into runs, and animates like animate()", () =>
        {
                const runs = ansiRuns("\x1b[32m #\x1b[91m@\x1b[32m#\n\x1b[33m||\x1b[0m");
                expect(runs).toEqual([["g", " #"], ["r", "@"], ["g", "#\n"], ["tr", "||"]]);
                expect(swapTreeColours([["r", "@"], ["bl", "O"], ["p", "+"], ["c", "x"], ["g", "#"]])).toEqual([["bl", "@"], ["r", "O"], ["c", "+"], ["p", "x"], ["g", "#"]]);
        });
});

describe("shell helpers", () =>
{
        it("deals every item once before repeating, and never twice in a row", () =>
        {
                let seed = 1;
                const random = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
                const next = bag(["a", "b", "c", "d"], random);
                let previous = "";
                for (let round = 0; round < 50; round++)
                {
                        const seen = new Set<string>();
                        for (let i = 0; i < 4; i++)
                        {
                                const item = next();
                                expect(item).not.toBe(previous);
                                seen.add(item);
                                previous = item;
                        }
                        expect(seen.size).toBe(4);
                }
        });

        it("quotes commit messages but skips the boring ones and duplicates", () =>
        {
                const repo = (log: [string, string, string][]): Repo => ({ description: "", lang: "C", archived: false, branch: "master", last: "", activity: {}, log, tree: [] });
                const quotes = commitFortunes({
                        F1Ratings: repo([["9d64dcf", "2025-07-07", "major fix to driver ratings computations. Fangio is the GOAT"], ["aaaaaaa", "2025-07-06", "Update README.md"]]),
                        Other: repo([["bbbbbbb", "2025-01-01", "Merge pull request #4 from NN0X/x"], ["ccccccc", "2025-01-01", "fix"], ["ddddddd", "2025-01-01", "Major fix to driver ratings computations. Fangio is the GOAT"]])
                });
                expect(quotes).toEqual([["major fix to driver ratings computations. Fangio is the GOAT", "F1Ratings@9d64dcf"]]);
        });

        it("adds the real dwm config and scripts to the filesystem", () =>
        {
                addExtraFiles({ scripts: ["get_weather.sh"], dwm: true });
                addExtraFiles({ scripts: ["get_weather.sh"], dwm: true });
                expect(listDir("~", {}).filter((f) => f === "Scripts/" || f === ".config/")).toEqual(["Scripts/", ".config/"]);
                expect(isDir("~/.config/dwm", {})).toBe(true);
                expect(isFile("~/.config/dwm/config.h", {})).toBe(true);
                expect(isFile("~/Scripts/get_weather.sh", {})).toBe(true);
                expect(isFile("~/Scripts/status_bar.sh", {})).toBe(false);
        });
});
