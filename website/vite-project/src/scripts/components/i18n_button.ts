import { 
    getCurrentLanguage, 
    setCurrentLanguage,
    registerLanguageChangeCallback
} from "../core/language_manager.ts";

let currentLanguage = getCurrentLanguage();

const buttons = document.querySelectorAll(".i18n-button");
buttons.forEach(button => {
    button.addEventListener("click", () => {
        if (currentLanguage == "en") {
            currentLanguage = "ja";
        } else {
            currentLanguage = "en";
        }
        setCurrentLanguage(currentLanguage);
    })
})

registerLanguageChangeCallback((newLang: string) => {
    currentLanguage = newLang;
    updateUi(currentLanguage);
})

const jaSpans: Array<HTMLSpanElement> = [];
buttons.forEach(btn => {
    const spanOrNull = btn.querySelector("#ja");
    if (spanOrNull == null) {
        console.error(`element not found: #ja parent: ${btn}`);
    } else {
        jaSpans.push(spanOrNull as HTMLSpanElement);
    }
});
const enSpans: Array<HTMLSpanElement> = [];
buttons.forEach(btn => {
    const spanOrNull = btn.querySelector("#en");
    if (spanOrNull == null) {
        console.error(`element not found: #en parent: ${btn}`);
    } else {
        enSpans.push(spanOrNull as HTMLSpanElement);
    }
});

function updateUi(lang: string): void {
    if (lang === "ja") {
        jaSpans.forEach(span => {
            span.classList.add("selected");
        });
        enSpans.forEach(span => {
            span.classList.remove("selected");
        });
    } else if (lang === "en") {
        enSpans.forEach(span => {
            span.classList.add("selected");
        });
        jaSpans.forEach(span => {
            span.classList.remove("selected");
        });
    } else {
        console.error(`invalid language detected: ${lang}`);
    }
}

//Initialize
updateUi(currentLanguage);