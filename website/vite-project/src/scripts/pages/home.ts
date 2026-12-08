import "../../styles/home.css";

import "../core/language_manager.ts"
import "../components/font-setter.ts";
import "../components/i18n_setter.ts";
import "../components/i18n_button.ts";

import { Navi } from "../animations/navi.ts";
import { generateBubble } from "../components/speech_bubble.ts";
import "../../styles/components/speech_bubble.css";

const navi = new Navi();
await navi.loadAllData();
navi.startAnimation(navi.createIdleAnimation());
const wind: HTMLElement = document.getElementById("character-window") as HTMLElement;
wind.append(navi.svg);

const contents = [
    "This is test content. First line can be long like this.",
    "You can add second line!",
    "Third line is also possible. This is a test for the speech bubble component.",
    "日本語にも対応しています。これはテストです。",
];
const testBubble = generateBubble(
    contents,
    3,
    50
);
wind.append(testBubble);