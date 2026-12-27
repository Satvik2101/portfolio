import Script from "@satvik2101/lucid/tags/Script";
import Header from "@satvik2101/lucid/tags/Header"

import Tag from "@satvik2101/lucid/utils/Tag";
import { DefaultHeader } from "./components/PortfolioHead";
import { BuildFooter, BuildInfo } from "./components/BuildFooter";
import Button from "@satvik2101/lucid/tags/Button";
import H1 from "@satvik2101/lucid/tags/H1";
import Br from "@satvik2101/lucid/tags/Br";

// Import sections
import WorkExpSection from "./sections/WorkExpSection";
import ProjectsSection from "./sections/ProjectsSection";

class More extends Tag {
    constructor(rawData: { [key: string]: any }, buildInfo: BuildInfo) {
        super("html", [

            new DefaultHeader(),
            new Tag("body", [
                new Header([
                    Button.withAttributes({ id: "modeToggle", class: "toggle-button" }, "Developer Mode"),
                    Button.withAttributes({ id: "themeToggle", class: "toggle-button" }, "Dark Mode")
                ]),
                new H1("Satvik Gupta"),
                new WorkExpSection(rawData.workexp),
                new ProjectsSection([...rawData.projects]),
                new BuildFooter(buildInfo),

            ]),
            new Br(),
            new Script().src("./scripts/toggle.js"),
        ], { lang: "en", ontouchmove: "" })
    }

    getStart(): string {
        return `<!DOCTYPE html>` + "\n" + super.getStart();
    }
}

export default More;