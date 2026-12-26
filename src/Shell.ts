import { A, Button, Div, EnhancedDiv, Footer, H1, Header, P, Script, Tag } from "@satvik2101/lucid";
import { PortfolioHead } from "./components/PortfolioHead";

class Shell extends Tag {
    constructor() {
        super("html", [
            new PortfolioHead({
                title: "Live Shell | Satvik Gupta",
                description: "Browse my work, projects and notes as files on a real Linux system running in your browser.",
                image: "https://www.satvikgupta.com/assets/images/preview.png",
                url: "https://www.satvikgupta.com/shell",
                stylesheets: [
                    "https://cdn.jsdelivr.net/npm/@xterm/xterm@6.0.0/css/xterm.css",
                    "./styles.css",
                    "./styles/shell.css"
                ]
            }),
            new Tag("body", [
                new Header([
                    new H1("Live Shell"),
                    new P("My work, projects and notes, as files on a real Linux system running in your browser.")
                ]),
                new Tag("main", [
                    new Div().id("terminal"),
                    new EnhancedDiv({
                        id: "start-panel",
                        children: [
                            new Button("Start shell").id("start").class("toggle-button").type("button"),
                            new P("Downloads about 10 MB the first time.").id("status").role("status")
                        ]
                    })
                ]),
                new Footer([
                    new P([
                        "Runs ",
                        new A("unkernel").href("https://github.com/pithings/unkernel"),
                        " (Linux compiled to WebAssembly, GPL-2.0) with Alpine Linux. Prefer a normal page? See ",
                        new A("my work").href("./more").target("_self"),
                        " or ",
                        new A("my notes").href("./notes").target("_self"),
                        "."
                    ])
                ]),
                new Script().type("module").src("./scripts/shell.js")
            ]).class("dark-mode")
        ], { lang: "en" })
    }

    getStart(): string {
        return `<!DOCTYPE html>` + "\n" + super.getStart();
    }
}

export default Shell;
