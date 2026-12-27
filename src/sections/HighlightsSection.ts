import { A, Li, Tag, Ul } from "@satvik2101/lucid";
import { AdaptiveHeading } from "../components/AdaptiveHeading";

// "#id:~:text=..." scrolls to that text on /more, or to the section in browsers without text fragments.
const highlights = [
    [
        new A("Designed keyless SSH for service accounts").href("./more#workexp:~:text=keyless%20SSH").target("_self"),
        " using AWS STS (no keys to manage)"
    ],
    [
        new A("Platform features used by 2,000+ developers a month").href("./more#workexp:~:text=2%2C000%20MAU").target("_self")
    ],
    [
        new A("Built Lucid, my own TypeScript site engine").href("./more#projects").target("_self"),
        ", which runs this site (",
        new A("try it ↗").href("./lucid-playground"),
        ")"
    ]
];

class HighlightsSection extends Tag {
    constructor() {
        super("section", [
            new AdaptiveHeading("cat highlights.txt", "Highlights"),
            new Ul(highlights.map((highlight) => new Li(highlight))).class("highlights")
        ], { id: "highlights" });
    }
}

export default HighlightsSection;
