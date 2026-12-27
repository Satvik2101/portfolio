import Link from "./Link";


interface Project {
    name: string;
    product?: string;
    role?: string;
    start?: string;
    end?: string;
    techstack: string[];
    links: Link[];
    points: string[];
    image?: string;
    image_alt?: string;
}

export default Project;