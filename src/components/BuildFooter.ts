import A from "@satvik2101/lucid/tags/A";
import Footer from "@satvik2101/lucid/tags/Footer";
import Time from "@satvik2101/lucid/tags/Time";

interface BuildInfo {
    commit: string;
    deployedAt: Date;
}

/** Shows which commit the page was built from, and when it was deployed. */
class BuildFooter extends Footer {
    constructor({ commit, deployedAt }: BuildInfo) {
        const iso = deployedAt.toISOString();

        super([
            "Commit ",
            new A(commit.slice(0, 7)).href(`https://github.com/Satvik2101/portfolio/commit/${commit}`),
            " · Deployed ",
            // e.g. 2026-01-31 09:30 UTC
            new Time(`${iso.slice(0, 16).replace("T", " ")} UTC`).datetime(iso)
        ]);
        this.class("build-footer");
    }
}

export { BuildFooter, BuildInfo };
