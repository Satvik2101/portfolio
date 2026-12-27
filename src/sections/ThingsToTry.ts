import { A, P, Span, Tag } from "@satvik2101/lucid";

class TryLink extends A {
    constructor(href: string, cliText: string, plainText: string) {
        super([
            new Span(cliText).class("cli-mode"),
            new Span(plainText).class("plain-mode")
        ]);
        this.href(href).target("_self");
    }
}

class ThingsToTry extends Tag {
    constructor() {
        super("section", [
            new P([
                new Span("# things to try: ").class("cli-mode"),
                new Span("Things to try: ").class("plain-mode"),
                new TryLink("./shell", "ssh satvikgupta.com", "Live Linux shell"),
                " · ",
                new TryLink("./lucid-playground", "./lucid-playground", "Lucid playground")
            ])
        ], { id: "things-to-try" });
    }
}

export default ThingsToTry;
