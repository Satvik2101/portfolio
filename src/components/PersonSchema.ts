import Script from "@satvik2101/lucid/tags/Script";
import { ProfileLinksData } from "./ProfileLinks";

const SITE_URL = "https://www.satvikgupta.com";

// schema.org Person structured data (JSON-LD) for the homepage.
// Tells search engines this site and the linked profiles are the same person.
const person = {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": `${SITE_URL}/#person`,
    name: "Satvik Gupta",
    url: SITE_URL,
    jobTitle: "Software Engineer",
    worksFor: { "@type": "Organization", name: "Salesforce", url: "https://www.salesforce.com" },
    alumniOf: { "@type": "CollegeOrUniversity", name: "Delhi Technological University" },
    sameAs: ProfileLinksData.filter((link) => link.isProfile).map((link) => link.href),
};

class PersonSchema extends Script {
    constructor() {
        // Escape "<" so the JSON can never close the script tag early.
        super(JSON.stringify(person).replace(/</g, "\\u003c"));
        this.type("application/ld+json");
    }
}

export default PersonSchema;
