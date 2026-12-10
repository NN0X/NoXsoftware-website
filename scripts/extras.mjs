// Content from a few repos that the desktop shell shows as files and commands (see "extras" in
// src/data/projects.json). Read at build time by fetch-repos.mjs, like everything else about the repos.
// The parsers are pure so tests/extras.test.ts can check them without git or network.

import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const TREES = 4;

// "### Day 4 - Linux x86-64 NASM Assembly - instead of Zig \[DONE\]" plus the "- task1: ..." lines under it
export function parseAoc(readme)
{
        const days = [];
        let day = null;
        for (const line of readme.split("\n"))
        {
                const head = line.match(/^###\s+Day\s+(\d+)\s+-\s+(.+?)\s*(?:\\?\[([^\]\\]*)\\?\])?\s*$/);
                if (head)
                {
                        day = { day: Number(head[1]), lang: head[2].trim(), done: /^done$/i.test(head[3] ?? ""), notes: [] };
                        days.push(day);
                }
                else if (/^#{1,3}\s/.test(line))
                {
                        day = null;
                }
                else if (day && /^\s*-\s+\S/.test(line))
                {
                        day.notes.push(line.replace(/^\s*-\s+/, "").trim());
                }
        }
        return days;
}

// A script whose only command is `echo "WiP"` is a placeholder, not something to show off.
export function isStub(source)
{
        const commands = source.split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
        return commands.every((l) => /^echo\s+["']?wip["']?;?$/i.test(l));
}

const ANSI = { 0: "", 32: "g", 33: "tr", 91: "r", 93: "y", 94: "bl", 95: "p", 96: "c" };

// Terminal colour codes to [class, text] runs, which the shell turns into spans.
export function ansiRuns(text)
{
        const runs = [];
        let cls = "";
        for (const part of text.split(/(\x1b\[[0-9;]*m)/))
        {
                const code = part.match(/^\x1b\[([0-9;]*)m$/);
                if (code)
                {
                        cls = ANSI[Number(code[1] || 0)] ?? "";
                }
                else if (part)
                {
                        const last = runs[runs.length - 1];
                        if (last && last[0] === cls)
                        {
                                last[1] += part;
                        }
                        else
                        {
                                runs.push([cls, part]);
                        }
                }
        }
        return runs;
}

// Runs the real tree.py (gentree + decorate, default arguments) a few times. The animation step,
// which only swaps colours, is done by the shell. Returns null when no Python 3 is available.
export function christmasTrees(source)
{
        const dir = mkdtempSync(join(tmpdir(), "nox-tree-"));
        try
        {
                writeFileSync(join(dir, "tree.py"), source);
                const driver = "import importlib.util, json, sys\n"
                        + "spec = importlib.util.spec_from_file_location('tree', sys.argv[1])\n"
                        + "tree = importlib.util.module_from_spec(spec)\n"
                        + "spec.loader.exec_module(tree)\n"
                        + "print(json.dumps([tree.decorate(tree.gentree()) for _ in range(int(sys.argv[2]))]))\n";
                const out = execFileSync("python3", ["-I", "-c", driver, join(dir, "tree.py"), String(TREES)], { encoding: "utf8", timeout: 20000 });
                return JSON.parse(out).map(ansiRuns);
        }
        catch (err)
        {
                console.warn("tree.py did not run (" + err.message.split("\n")[0] + "), keeping the previous trees");
                return null;
        }
        finally
        {
                rmSync(dir, { recursive: true, force: true });
        }
}
