interface DialogueData {
    id: string;
    startNode: string;
    nodes: Record<string, DNode>;
};
interface Message {
    type: "message";
    character: string;
    text: string[] | string;
    next: string;
};
interface Choice {
    type: "choice";
    options: Option[];
}
interface Option {
    text: string[] | string;
    next: string;
}
interface End {
    type: "end";
}
type DNode = Message | Choice | End;

export class DialogueManager {

    private nodes: Record<string, DNode>;
    private currentNode: DNode;
    constructor(
        dialogueJson: object 
    ) {
        const dialogue = convertDialogue(dialogueJson);

        this.nodes = dialogue.nodes;
        this.currentNode = getNextNode(this.nodes, dialogue.startNode);
    };

    initialize(): DNode {
        return this.currentNode;
    }

    /**
     * 
     * @param selectedOption Selected option object if current node is Choice.
     * @returns Next node. null if current node is End.
     */
    next(
        selectedOption: Option | null = null
    ): DNode | null {
        const current = this.currentNode;
        if (current.type === "message") {
            this.currentNode = getNextNode(this.nodes, current.next);
        } else if (current.type === "choice") {
            if (selectedOption === null) {
                throw new Error("Option not selected.");
            }
            if (!current.options.includes(selectedOption)) {
                throw new Error("Invalid option selected.");
            }
            this.currentNode = getNextNode(this.nodes, selectedOption.next);
        } else if (current.type === "end") {
            return null;
        }
        return this.currentNode;
    }
}

function getNextNode(
    nodes: Record<string, DNode>,
    key: string
): DNode {
    const next: DNode | undefined = nodes[key];
    if (!next) {
        throw new Error(`Next dialog node not found: ${key}`);
    }
    return next;
}

function convertDialogue(
    jsonObj: object
): DialogueData {
    const converted: DialogueData = jsonObj as DialogueData;

    return converted;
}