import P from "@satvik2101/lucid/tags/P";
import Span from "@satvik2101/lucid/tags/Span";
import Tag from "@satvik2101/lucid/utils/Tag";
import { AdaptiveHeading } from "../components/AdaptiveHeading";

class HeroSection extends Tag {
    constructor() {
        super("section", [
            new AdaptiveHeading("whoami", "Who am I?"),
            new P([
                "Member of Technical Staff at Salesforce. I build Salesforce Workspaces, cloud dev environments, and the platform behind them: Kubernetes, AWS, auth.",
                Span.withAttributes({ class: "cursor" }, "|")
            ])
        ])
    }
}

export default HeroSection; 