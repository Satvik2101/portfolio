import Script from "@satvik2101/lucid/tags/Script";
import { ProfileLinksData } from "./ProfileLinks";

const SITE_URL = "https://www.satvikgupta.com";

// schema.org structured data (JSON-LD) for the homepage: a ProfilePage whose
// main entity is me. Tells search engines this site and the linked profiles are
// the same person. ProfilePage (not a bare Person) is what Google's Rich Results
// Test recognises.
const person = {
    "@type": "Person",
    "@id": `${SITE_URL}/#person`,
    name: "Satvik Gupta",
    url: SITE_URL,
    jobTitle: "Software Engineer",
    worksFor: { "@type": "Organization", name: "Salesforce", url: "https://www.salesforce.com" },
    alumniOf: { "@type": "CollegeOrUniversity", name: "Delhi Technological University" },
    sameAs: ProfileLinksData.filter((link) => link.isProfile).map((link) => link.href),
};

const profilePage = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    "@id": `${SITE_URL}/#profilepage`,
    url: SITE_URL,
    name: "Satvik Gupta",
    mainEntity: person,
};

class PersonSchema extends Script {
    constructor() {
        // Escape "<" so the JSON can never close the script tag early.
        super(JSON.stringify(profilePage).replace(/</g, "\\u003c"));
        this.type("application/ld+json");
    }
}

export default PersonSchema;
