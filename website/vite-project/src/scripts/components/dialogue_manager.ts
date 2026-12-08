export interface DialogueData {
    id: string;
    startNode: string;
    nodes: Record<string, DNode>;
};
export interface Message {
    type: "message";
    character: string;
    text: string[] | string;
    next: string;
};
export interface Choice {
    type: "choice";
    options: Option[];
}
export interface Option {
    text: string[] | string;
    next: string;
}
export interface End {
    type: "end";
}
export type DNode = Message | Choice | End;

export class DialogueManager {

    private nodes: Record<string, DNode>;
    private currentNode: DNode;
    constructor(
        dialogue: DialogueData 
    ) {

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