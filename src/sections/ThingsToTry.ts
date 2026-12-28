import { EnhancedDiv, P, SimpleAnchor, Tag } from "@satvik2101/lucid";

class ThingsToTry extends Tag {
    constructor() {
        super("section", [
            new P([
                "Things to try: ",
                new SimpleAnchor({ href: "./shell", linkText: "Live Linux shell" }).target("_self"),
                " · ",
                new SimpleAnchor({ href: "./lucid-playground", linkText: "Lucid playground" }).target("_self")
            ]).class("plain-mode"),
            new EnhancedDiv({
                class: "cli-mode",
                children: [
                    new P("# things to try"),
                    new P(new SimpleAnchor({ href: "./shell", linkText: "~$ ssh satvikgupta.com" }).target("_self")),
                    new P(new SimpleAnchor({ href: "./lucid-playground", linkText: "~$ ./lucid-playground" }).target("_self"))
                ]
            })
        ], { id: "things-to-try" });
    }
}

export default ThingsToTry;
