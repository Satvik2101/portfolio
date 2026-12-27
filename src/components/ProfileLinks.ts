import EnhancedDiv from "@satvik2101/lucid/utils/EnhancedDiv";
import SimpleAnchor from "@satvik2101/lucid/utils/SimpleAnchor";
import Tag from "@satvik2101/lucid/utils/Tag";


interface ProfileLinkData {
    href: string;
    name: string;
    shortName: string;
    // A profile of mine on another site: gets rel="me" and goes into the Person schema's sameAs.
    isProfile?: boolean;
}

class ProfileLinkButton extends Tag {
    constructor(props: ProfileLinkData, separator: boolean) {

        super("span")
        super
            .class("profile_link_button")
            .id(`${props.shortName}_button`)
            .p([
                ProfileLinkButton.anchor(props, props.name).class("plain-mode"),
                ProfileLinkButton.anchor(props, props.shortName).class("cli-mode"),

                separator ? " | " : ""
            ])
    }

    private static anchor(props: ProfileLinkData, linkText: string): SimpleAnchor {
        const anchor = new SimpleAnchor({ href: props.href, linkText });
        // The site opens links in a new tab, which would leave a blank one behind for mailto.
        if (props.href.startsWith("mailto:")) anchor.target("_self");
        return props.isProfile ? anchor.rel("me") : anchor;
    }
}

const ProfileLinksData: ProfileLinkData[] = [
    {
        href: "https://github.com/Satvik2101",
        shortName: "github",
        name: "GitHub",
        isProfile: true,
    },
    {
        href: "https://www.linkedin.com/in/satvik-g/",
        shortName: "linkedin",
        name: "LinkedIn",
        isProfile: true,
    },
    {
        href: "https://www.satvikgupta.com/resume.pdf",
        shortName: "resume",
        name: "Resume",
    },
    {
        href: "mailto:me@satvikgupta.com",
        shortName: "email",
        name: "Email",
    }
]

class ProfileLinks extends EnhancedDiv {

    constructor() {
        super({
            id: "profile_links",
            children: ProfileLinksData.map((linkData, idx) => new ProfileLinkButton(linkData, idx != ProfileLinksData.length - 1),),
            class: "padded_centered"
        })
    }

}

export default ProfileLinks;
export { ProfileLinksData };