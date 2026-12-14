
import EnhancedDiv from "@satvik2101/lucid/utils/EnhancedDiv";
import Tag from "@satvik2101/lucid/utils/Tag";

class MarkdownText extends EnhancedDiv {
    constructor(props: { text: string, class?: string }) {
        const { text, class: className } = props;
        const parts = text.split(/(\*\*.*?\*\*)/g);
        const children = parts.map(part => {
            if (part.startsWith("**") && part.endsWith("**")) {
                return new Tag("strong", [
                    part.slice(2, -2)
                ]);
            }

            return part;
        });
        super({
            class: className || "markdown-text",
            children: children
        });
    }
}

export default MarkdownText;