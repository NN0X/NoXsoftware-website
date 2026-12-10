// /desktop/extras.json, fetched once, the first time a command needs it.
import type { Extras } from "../../data/types";

let pending: Promise<Extras> | null = null;

export function loadExtras(): Promise<Extras>
{
        if (!pending)
        {
                pending = fetch("/desktop/extras.json").then((r) =>
                {
                        if (!r.ok)
                        {
                                throw new Error("HTTP " + r.status);
                        }
                        return r.json() as Promise<Extras>;
                });
                pending.catch(() =>
                {
                        pending = null;
                });
        }
        return pending;
}
