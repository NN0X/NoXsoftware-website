// Shapes of the generated data (src/data/repos.json) and the project config (src/data/projects.json).

export type Lang = "en" | "pl";

export interface Excerpt
{
        path: string;
        from: number;
        lang: string;
        code: string;
}

export interface Repo
{
        description: string;
        lang: string;
        archived: boolean;
        branch: string;
        last: string;
        activity: Record<string, number>;
        log: [string, string, string][];
        tree: [string, boolean][];
        excerpt?: Excerpt;
}

export interface AocDay
{
        day: number;
        lang: string;
        done: boolean;
        notes: string[];
}

// Files and data from a few repos that the shell shows; generated with repos.json, served as /desktop/extras.json.
export interface Extras
{
        dwm?: { repo: string; path: string; code: string };
        scripts?: { repo: string; files: [string, string][] };
        aoc?: { repo: string; days: AocDay[] };
        tree?: { repo: string; frames: [string, string][][] };
}

export interface RepoSnapshot
{
        generated: string;
        user: string;
        repos: Record<string, Repo>;
        extras?: Extras;
}

export interface ProjectConfig
{
        slug: string;
        repo: string;
        name: string;
        key: string;
        license?: string;
        authors?: string;
        demo?: string;
        excerpt?: { path: string; from: number; to: number; lang: string };
        // The repository is not public: its page links to no code or commits, and its entry in
        // repos.json is written by hand (the refresh keeps it). Drop this once it is public.
        private?: boolean;
        // Where it can be played or used; also opened by the game window.
        play?: string;
}

export interface ProjectText
{
        sub: string;
        html: string;
}

// Everything the desktop needs, embedded once per page as JSON.
export interface DesktopData
{
        lang: Lang;
        generated: string;
        user: string;
        repos: Record<string, Repo>;
        projects: (ProjectConfig & { text: Record<Lang, ProjectText> })[];
        open?: string;
        focus?: string;
        // a noxsoftware.pl address to open in Firefox at boot (the easter-egg pages)
        url?: string;
        notFound?: boolean;
        forbidden?: boolean;
        // names only; contents are fetched from /desktop/extras.json when a command needs them
        files: { scripts: string[]; dwm: boolean };
}
