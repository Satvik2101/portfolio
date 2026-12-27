import A from "@satvik2101/lucid/tags/A";
import Footer from "@satvik2101/lucid/tags/Footer";
import Time from "@satvik2101/lucid/tags/Time";

const REPO_URL = "https://github.com/Satvik2101/portfolio";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export interface BuildInfo {
    // Full commit SHA, or "" if unknown.
    commit: string;
    deployedAt: Date;
}

// e.g. "26 Dec 2026, 14:05 UTC"
function formatUtc(date: Date): string {
    const time = date.toISOString().slice(11, 16);
    return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}, ${time} UTC`;
}

class SiteFooter extends Footer {
    // helpers/gen.js sets this once, before rendering any page.
    static buildInfo: BuildInfo;

    constructor() {
        if (!SiteFooter.buildInfo) {
            throw new Error("Set SiteFooter.buildInfo before rendering a page");
        }
        const { commit, deployedAt } = SiteFooter.buildInfo;
        super([
            ...(commit ? [
                "Commit ",
                new A(commit.slice(0, 7)).href(`${REPO_URL}/commit/${commit}`),
                " · "
            ] : []),
            "Deployed ",
            new Time(formatUtc(deployedAt)).datetime(deployedAt.toISOString())
        ]);
        this.class("site-footer");
    }
}

export default SiteFooter;
