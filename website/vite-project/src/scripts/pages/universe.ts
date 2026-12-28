// Import styles
import "../../styles/universe.css";

// Import scripts
import "../components/font-setter.ts";
import "../components/i18n_setter.ts";
import "../components/i18n_button.ts";
import "../components/logo.ts";

import { History } from "../models/history.ts";
import { WorkType } from  "../models/work_type.ts";
import { Planet, type Option } from "../components/planet.ts";
import { getHistories, getTypes } from "../services/supabase_service.ts";
import { Navi } from "../animations/navi.ts";
import { generateBubble } from "../components/speech_bubble.ts";
import { getCurrentLanguage, registerLanguageChangeCallback } from "../core/language_manager.ts";

// Global Variables
let oldestRow: HTMLTableRowElement | null = null; // Row which contains oldest date.
let startOfOldestRow: Date | null = null; // Start date in oldest row. Expected Sunday.

const LIMIT = 30;
let before: Date | null = null;
let beforeId: bigint | null = null;
let isLoading: boolean = false;
let hasMore: boolean = true; // flase as Debug mode -> stop API connection

const TWELVE_HOURS = 60 * 12; // 12 hours in mins

// Query elements
const tbody = document.getElementById("history-table-body");
if (!(tbody instanceof HTMLTableSectionElement)) {
    throw new Error("History table body was not found.");
}

// Functions
/**
 * Load more history and generate planet to display in table.
 */
async function loadMore() : Promise<void> {
    if (isLoading || !hasMore) return;

    isLoading = true;

    const response = await getHistories(LIMIT, before, beforeId);

    for (const historyJson of response) {
        const historyInstance = History.fromJson(historyJson);
        before = historyInstance.started;
        beforeId = historyInstance.id;

        addPlanet(historyInstance);
    }

    hasMore = response.length === LIMIT;

    if (oldestRow) {
        updateObserverTarget(oldestRow);
    }

    isLoading = false;
}

/**
 * Generate and add planet elements to table. Planet represent gicen history record.
 * @param history 
 * @returns 
 */
function addPlanet(history: History): void {
    const maxRadius = 15
    const radius = Math.min(50, Math.round((history.duration_minutes - history.break_minutes) / TWELVE_HOURS * maxRadius)); // 0 - maxRadius | actual duration per 12hours
    const option = {
        core: {
            radius: radius,
            color: `hsl(0, 0%, ${100 - ((maxRadius - radius) * 4)}%)`
        },
        light: {
            minRadius: Math.min(radius + 10, 50),
            maxRadius: Math.min(radius + 20, 50),
            color: `hsl(0, 0%, ${100 - ((maxRadius - radius) * 3)}%)`
        }
    } as Option;
    const [planetDiv, planet] = Planet.generatePlanet(history, option);

    let counter = 100;

    while (isNewRowNeeded(history.started)) {
        if (--counter < 0) {
            throw new Error("Too many rows generated.");
        }

        addNewRow();
    }

    if (!oldestRow || !startOfOldestRow) {
        throw new Error("Oldest row has not been initialized.");
    }

    const cells = oldestRow.querySelectorAll<HTMLTableCellElement>(
        "[data-date]"
    );

    const targetDate = formatDateKey(history.started);

    for (const cell of cells) {
        if (cell.dataset.date === targetDate) {
            cell.append(planetDiv);
            cell.classList.remove("empty");

            cell.addEventListener("click", ()=> {
                const history: History | null = Planet.getHistoryFromPlanet(planet);

                if (history) {
                    onClickPlanet(history);
                } else if (history === null) {
                    console.error("null history detected");
                }
            });

            const tag = document.createElement("p");
            tag.classList.add("day-tag");
            tag.textContent = targetDate;
            cell.append(tag);

            return;
        }
    }

    console.error("Planet could not be appended.");
}

function onClickPlanet(history: History) {
    // const bubble = generateBubble(
    //     {
    //         en: history.titles.en,
    //         ja: history.titles.ja
    //     }
    // );
    // speechWindow.replaceChildren(bubble);
    setPlanetDetail(history);
    displayPlanetDetail();
}

/**
 * Add new row(week) to tbody. Row contains 7 columns which represent Sunday to Satuday.
 * Each cell in row has data-date which is string parsed number representing date.
 * 
 * Sideeffect: Update oldestRow. Update startOfOldestRow.
 */
function addNewRow(): void {
    const row = document.createElement("tr");
    row.classList.add("history-row", "oldest");

    oldestRow?.classList.remove("oldest");

    const newStart = startOfOldestRow
        ? new Date(startOfOldestRow)
        : getStartOfWeek(new Date());

    if (startOfOldestRow) {
        newStart.setDate(newStart.getDate() - 7);
    }

    startOfOldestRow = newStart;

    let isMarkerNeeded: Boolean = false; // This flag represents if this row is begining of month
    let marker: string= "";

    for (let dayIndex = 0; dayIndex < 7; dayIndex++) {
        const cell = document.createElement("td");
        cell.classList.add("history-cell", "empty");

        const cellDate = new Date(newStart);
        if (cellDate.getDate() === 1) {
            isMarkerNeeded = true;
            marker = `~${cellDate.getMonth() + 1}/1`;
        }
        cellDate.setDate(cellDate.getDate() + dayIndex);

        cell.dataset.date = formatDateKey(cellDate);

        row.appendChild(cell);
    }

    if (isMarkerNeeded) {
        const p = document.createElement("p");
        p.textContent = marker;
        p.classList.add("month-marker");
        
        row.append(p);
    } else {
        const span = document.createElement("span");
        span.classList.add("brank-marker");

        row.append(span);
    }

    oldestRow = row;
    tbody?.appendChild(row);
}

/**
 * Format given Date object to string style.
 * @param date Date object
 * @returns yyyy-mm-dd formatted string
 */
function formatDateKey(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

/**
 * Check if date is in oldest row.
 * Expected startOfOldestRow is Sunday of oldest week.
 * 
 * Row is expected to start on Sunday and end on Saturday. If the oldest date is in the middle of the week, the row will still be considered to end on Saturday.
 * @param newDate Target date compared to oldest date
 * @returns Returns true if date is in older week, false if in same week.
 */
function isNewRowNeeded(newDate: Date): boolean {
    if (!startOfOldestRow) return true;

    return getStartOfWeek(newDate) < startOfOldestRow;
}

/**
 * Return start(Sunday) of target week.
 * @param dateInWeek Date which is in target week.
 * @returns Set hours to 00:00 am
 */
function getStartOfWeek(dateInWeek: Date): Date {
    const startOfWeek = new Date(dateInWeek);

    startOfWeek.setDate(dateInWeek.getDate() - dateInWeek.getDay());
    startOfWeek.setHours(0, 0, 0, 0);

    return startOfWeek;
}

// Obserb element intersection to load more.
const observer = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) {
        void loadMore();
    }
});
let currentTarget: HTMLElement | null = null;
function updateObserverTarget(element: HTMLElement): void {
    if (currentTarget) {
        observer.unobserve(currentTarget);
    }
    currentTarget = element;
    observer.observe(element);
}

const loaderContainerOrNull = document.getElementById('loader-container');
if (loaderContainerOrNull === null) {
    console.error("necessary element not found: loader-container");
}
const loaderContainer = loaderContainerOrNull as HTMLDivElement;
const historyTableContainerOrNull = document.getElementById('history-table-container');
if (historyTableContainerOrNull === null) {
    console.error("necessary element not found: history-table-container");
}
const historyTableContainer = historyTableContainerOrNull as HTMLDivElement;
const detailContainerOrNull = document.getElementById('planet-detail-container');
if (detailContainerOrNull === null) {
    console.error("necessary element not found: planet-detail-container");
}
const detailContainer = detailContainerOrNull as HTMLDivElement;
/**
 * Display history table in center area and hide detail container.
 */
function displayLoader(): void {
    loaderContainer.classList.remove("hidden");
    historyTableContainer.classList.add("hidden");
    detailContainer.classList.add("hidden");
}
/**
 * Display history table in center area and hide detail container.
 */
function displayHistoryTable(): void {
    loaderContainer.classList.add("hidden");
    historyTableContainer.classList.remove("hidden");
    detailContainer.classList.add("hidden");
}
/**
 * Display planet detail in center area and hide history table.
 */
function displayPlanetDetail(): void {
    loaderContainer.classList.add("hidden");
    historyTableContainer.classList.add("hidden");
    detailContainer.classList.remove("hidden");
}
let currentHistory: History | null = null;
/**
 * Set propaty of history to detail container.
 * Better called before displayed.
 * @param history History object of target planet.
 */
function setPlanetDetail(history: History): void {
    currentHistory = history;
    const currentLang = getCurrentLanguage(); //"en" or "ja"

    const durationMinutes = history.duration_minutes;
    setDuration(durationMinutes);
    const breakMinutes = history.break_minutes;
    setBreak(breakMinutes);

    setImages(history.images);
    
    onLangUpdated(currentHistory, currentLang);
}
function onLangUpdated(history: History, lang: string): void {
    if (lang !== "en" && lang !== "ja") {
        console.error(`invalid lang deteceted: ${lang}`);
        return;
    }
    const workTypeObj = WorkType.getWorkType(history.type_id);
    if (workTypeObj === undefined) {
        console.warn(`Work type not found: ${history.type_id}`);
    }
    const workType = workTypeObj? lang === "ja"? workTypeObj.names.ja: workTypeObj.names.en : ""; // If work type not found, empty will be displayed.

    const title = lang === "ja"? history.titles.ja : history.titles.en;
    const comment = lang === "ja"? history.comments.ja : history.comments.en;
    const elementMap: Record<string, string> = {
        "work-type": workType,
        "title": title,
        "comment": comment
    }
    for (const [elId, content] of Object.entries(elementMap)) {
        const el = detailContainer.querySelector("#" + elId);
        if (el === null) {
            console.error(`element not found: ${elId}`);
        } else {
            el.textContent = content;
        }
    }
} 
function setDuration(minutes: number) {
    const durationEl = detailContainer.querySelector('#duration');
    if (durationEl === null) {
        console.error("element not found: duration");
    } else {
        const hour = Math.round(minutes / 6) / 10;
        durationEl.textContent = `${hour}h`;
    }
    
    const percent = Math.min(Math.round(minutes / TWELVE_HOURS * 100), 100); // max 100%
    const bar = detailContainer.querySelector('#duration-bar');
    if (bar === null) {
        console.error("element not found: duration-bar");
        return;
    }
    bar.setAttribute("width", percent.toString());
}
function setBreak(minutes: number) {
    const breakEl = detailContainer.querySelector('#break');
    if (breakEl === null) {
        console.error("element not found: break");
    } else {
        const hour = Math.round(minutes / 6) / 10;
        breakEl.textContent = `${hour}h`;
    }
    const percent = Math.min(Math.round(minutes / TWELVE_HOURS * 100), 100); // max 100%
    const bar = detailContainer.querySelector('#break-bar');
    if (bar === null) {
        console.error("element not found: break-bar");
        return;
    }
    bar.setAttribute("width", percent.toString());
}
function setImages(imagesUrl: string[]): void {
    const imageContainer = detailContainer.querySelector('#image-container');
    if (imageContainer === null) {
        console.error("element not found: image-container");
        return;
    }

    imageContainer.replaceChildren();
    for (const url of imagesUrl) {
        const img = document.createElement("img") as HTMLImageElement;
        img.setAttribute(
            "src",
            url
        );
        img.setAttribute(
            "alt",
            "Image attached history"
        );
        img.classList.add("history-image");
        imageContainer.append(img);
    }

    // reset classes
    imageContainer.classList.remove("multi");
    imageContainer.classList.remove("single");
    imageContainer.classList.remove("empty");
    
    if (imagesUrl.length > 1) {
        imageContainer.classList.add("multi");
    } else if (imagesUrl.length == 1) {
        imageContainer.classList.add("single");
    } else {
        imageContainer.classList.add("empty");
    }
}




// Initialize
// Display loader
displayLoader();

// Load work types
const response = await getTypes();
for (const type_json of response) {
    WorkType.fromJson(type_json);
}

// Load initial histories
await loadMore();

// Regist detail call back
registerLanguageChangeCallback((lang) => {
    if (currentHistory !== null) {
        onLangUpdated(currentHistory, lang);
    }
});
// Add event listner to back to display planets
const backArrow = detailContainer.querySelector('#back-arrow-container');
if (backArrow) {
    backArrow.addEventListener("click", ()=> {
        displayHistoryTable();
    })
} else {
    console.error("element not found: back-arrow-container");
}

// Navi
const navi = new Navi();
await navi.loadAllData(); // Load necessary data
navi.startAnimation(navi.createIdleAnimation()); // Give an Idle animation instance to navi to start annimation 
const characterWindow = document.querySelector("#character-window") as HTMLDivElement; // Query window
characterWindow.append(navi.svg);

// Speech bubble
const speechWindow: HTMLDivElement = document.getElementById("speech-window") as HTMLDivElement;
const testDialogue = [
    "Hello!",
    "Click a star!"
];
const testBubble = generateBubble(testDialogue, 3, 50);
speechWindow.append(testBubble);

// Display history
displayHistoryTable();