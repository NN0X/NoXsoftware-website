// The Hexagon Island on tag game. The game runs on its own address (server/hexisland/) and is only
// loaded once somebody asks for it, so a visit to the desktop costs it nothing.
import { el, gameUrl, t, type Win } from "../core";
import { kill, register } from "../wm";
import { renderBar } from "../bar";

const ASCII = [
        "       __        ",
        "    __/  \\__     ",
        " __/  \\__/  \\__  ",
        "/  \\__/  \\__/  \\ ",
        "\\__/  \\__/  \\__/ ",
        "/  \\__/  \\__/  \\ ",
        "\\__/  \\__/  \\__/ ",
        "   \\__/  \\__/    ",
        "      \\__/       "
];

function render(body: HTMLDivElement, w: Win): void
{
        body.classList.add("hx");
        w.title = () => "hexisland";
        let frame: HTMLIFrameElement | null = null;

        function button(label: string, click: () => void): HTMLButtonElement
        {
                const b = el("button", "", label);
                b.type = "button";
                b.addEventListener("click", click);
                return b;
        }

        function newTab(): HTMLAnchorElement
        {
                const a = el("a", "", t("hx.tab"));
                a.href = gameUrl();
                a.target = "_blank";
                a.rel = "noopener";
                return a;
        }

        // The start screen, which is all there is until somebody plays.
        function start(): void
        {
                frame = null;
                const box = el("div", "hx-start");
                const row = el("div", "hx-row");
                const play = button(t("hx.play"), () => w.play?.());
                play.classList.add("on");
                row.append(play, button(t("hx.rules"), () => w.play?.("rules")), newTab());
                box.append(el("pre", "p", ASCII.join("\n")), el("h2", "", "The Hexagon Island"), el("p", "", t("hx.about")), row, el("p", "f", t("hx.note")));
                body.replaceChildren(box);
        }

        w.play = (page?: string) =>
        {
                if (frame && !page)
                {
                        // already playing: leave the game alone
                        frame.focus();
                        return;
                }
                const bar = el("div", "hx-bar");
                bar.append(button(t("hx.quit"), () =>
                {
                        start();
                        renderBar();
                }), newTab(), el("span", "f", t("hx.seat")));
                frame = el("iframe");
                frame.src = gameUrl(page);
                frame.title = "The Hexagon Island";
                frame.allow = "clipboard-write; fullscreen";
                body.replaceChildren(bar, frame);
                frame.focus();
        };
        w.onLang = () =>
        {
                // a running game keeps its language: reloading it would interrupt the player
                if (!frame)
                {
                        start();
                }
        };
        body.addEventListener("keydown", (e) =>
        {
                if (e.key === "q")
                {
                        kill(w);
                        e.preventDefault();
                }
                else if (e.key === "Enter" && e.target === body)
                {
                        w.play?.();
                        e.preventDefault();
                }
        });
        body.tabIndex = -1;
        w.onFocus = () =>
        {
                if (!body.contains(document.activeElement))
                {
                        (frame ?? body).focus({ preventScroll: true });
                }
        };
        start();
}

register("hexisland", render);
