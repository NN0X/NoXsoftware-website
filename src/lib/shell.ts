// Small pure helpers behind a few shell commands, kept here so they can be tested.
import type { Repo } from "../data/types";

// A shuffled deck: every item comes up once before any repeats, and a new round never starts
// with the item the last one ended on.
export function bag<T>(items: readonly T[], random: () => number = Math.random): () => T
{
        let deck: T[] = [];
        let last: T | undefined;
        return () =>
        {
                if (!deck.length)
                {
                        deck = [...items];
                        for (let i = deck.length - 1; i > 0; i--)
                        {
                                const j = Math.floor(random() * (i + 1));
                                [deck[i], deck[j]] = [deck[j]!, deck[i]!];
                        }
                        if (deck.length > 1 && deck[deck.length - 1] === last)
                        {
                                [deck[0], deck[deck.length - 1]] = [deck[deck.length - 1]!, deck[0]!];
                        }
                }
                last = deck.pop()!;
                return last;
        };
}

const BORING = /^(merge|update|updated|create|delete|deleted|rename|revert|initial commit|first commit|add files via upload|wip)\b/i;

// Commit messages worth quoting in `fortune`, as [message, "Repo@hash"].
export function commitFortunes(repos: Record<string, Repo>): [string, string][]
{
        const seen = new Set<string>();
        const out: [string, string][] = [];
        for (const [name, repo] of Object.entries(repos))
        {
                for (const [hash, , message] of repo.log)
                {
                        const text = message.trim();
                        if (text.length < 12 || text.length > 90 || BORING.test(text) || seen.has(text.toLowerCase()))
                        {
                                continue;
                        }
                        seen.add(text.toLowerCase());
                        out.push([text, name + "@" + hash]);
                }
        }
        return out;
}

// "task1: 0,00s user 0,00s system 45% cpu 0,002 total" -> "0,002 s"
export function aocTime(note: string): string | null
{
        const m = note.match(/([\d.,]+)\s*total\b/);
        return m ? m[1] + " s" : null;
}

// tree.py's animate(): red and blue trade places, and so do magenta and cyan.
const SWAP: Record<string, string> = { r: "bl", bl: "r", p: "c", c: "p" };

export function swapTreeColours(runs: [string, string][]): [string, string][]
{
        return runs.map(([cls, text]) => [SWAP[cls] ?? cls, text]);
}
