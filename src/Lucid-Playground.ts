import { A, Button, Div, EnhancedDiv, H1, Header, P, Pre, Script, Section, Tag } from "@satvik2101/lucid";
import { PortfolioHead } from "./components/PortfolioHead";

class TabButton extends Button {
    constructor(props: { id: string, panelId: string, text: string, selected: boolean }) {
        super(props.text);
        this.id(props.id)
            .class("tab")
            .type("button")
            .role("tab")
            .setAttr("aria-controls", props.panelId)
            .setAttr("aria-selected", String(props.selected));
    }
}

class LucidPlayground extends Tag {
    constructor() {
        super("html", [
            new PortfolioHead({
                title: "Lucid Playground",
                description: "Write Lucid code in the browser and see the HTML it generates, with autocomplete.",
                image: "https://www.satvikgupta.com/assets/images/preview.png",
                url: "https://www.satvikgupta.com/lucid-playground",
                stylesheets: [
                    "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css",
                    "./styles.css",
                    "./styles/lucid-playground.css"
                ]
            }),
            new Tag("body", [
                new Header([
                    new Div([
                        new H1("Lucid Playground"),
                        new P([
                            new A("Lucid").href("https://github.com/Satvik2101/lucid"),
                            " is a way to write HTML in TypeScript. Export a tag as default to render it."
                        ])
                    ]),
                    new EnhancedDiv({
                        class: "actions",
                        children: [
                            new Button("Reset").id("reset").class("toggle-button").type("button"),
                            new Button("Dark Mode").id("themeToggle").class("toggle-button").type("button")
                                .setAttr("aria-label", "Toggle dark mode")
                        ]
                    })
                ]),
                new Tag("main", [
                    new Section([
                        new EnhancedDiv({ class: "pane-bar", children: "playground.ts" }),
                        new EnhancedDiv({ id: "editor", class: "pane-content", children: "Loading editor..." })
                    ]).class("pane").setAttr("aria-label", "Code"),
                    new Section([
                        new Div([
                            new TabButton({ id: "preview-tab", panelId: "preview-panel", text: "Preview", selected: true }),
                            new TabButton({ id: "html-tab", panelId: "html-panel", text: "HTML (formatted)", selected: false })
                        ]).class("pane-bar").role("tablist"),
                        new EnhancedDiv({ id: "preview-panel", class: "pane-content" })
                            .role("tabpanel").setAttr("aria-labelledby", "preview-tab"),
                        new EnhancedDiv({ id: "html-panel", class: "pane-content" })
                            .role("tabpanel").setAttr("aria-labelledby", "html-tab").hidden(),
                        new Pre().id("error").role("alert").hidden(),
                        new Pre().id("console").setAttr("aria-label", "Console output").hidden()
                    ]).class("pane").setAttr("aria-label", "Output")
                ]),
                new Script().src("./scripts/toggle.js"),
                new Script().type("module").src("./scripts/lucid-playground.js")
            ])
        ], { lang: "en" })
    }

    getStart(): string {
        return `<!DOCTYPE html>` + "\n" + super.getStart();
    }
}

export default LucidPlayground;
