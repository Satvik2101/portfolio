import H2 from "@satvik2101/lucid/tags/H2";
import P from "@satvik2101/lucid/tags/P";
import Tag from "@satvik2101/lucid/utils/Tag";

class TerminalIntro extends Tag {
    constructor() {
        const date = new Date();
        const formatted = date.toString().slice(0, 24);
        super("section", [
            new H2("satvik@localhost:~$ ssh satvik.dev"),
            new P("Welcome to Satvik Gupta's personal server."),
            new P(`Last login: ${formatted} from 192.0.2.1`),
            new P("satvik@portfolio | INSERT MODE | 100% clean")

        ], { class: "terminal-intro cli-mode" })
    }
}

export default TerminalIntro; 