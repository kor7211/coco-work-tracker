import "../../styles/home.css";

import "../core/language_manager.ts"
import "../components/font-setter.ts";
import "../components/i18n_setter.ts";
import "../components/i18n_button.ts";
import "../components/logo.ts";

// import testDialogueJson from "../../assets/dialogue-data/test-dialogue.json" with { type: "json" };
// import { DialogueManager, type DialogueData } from "../components/dialogue_manager.ts";

// // const testDialogue: DialogueData = testDialogueJson as DialogueData;
// // const dialogueManager = new DialogueManager(testDialogue);
// // let current: any = dialogueManager.initialize();
// // console.log(current);
// // document.addEventListener("click", ()=> {
// //     if (current === null) return;
// //     current = dialogueManager.next(
// //         current.type === "choice"? current.options[1] : null
// //     );
// //     console.log(current);
// // })