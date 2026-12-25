import { registerLanguageChangeCallback, getCurrentLanguage } from "../core/language_manager";

const SVG_NS = "http://www.w3.org/2000/svg"; // SVG namespace.
type direction = 0 | 90 | 180 | 270; // Direction of the edge or corner. 0 is top, 90 is right, 180 is bottom, 270 is left.
/**
 * Generates a speech bubble element with the given contents.
 * @param contents Array of strings or string to be displayed in the speech bubble for each lanuage ja and en. In case of lacking one of those, use another one as all lanuage and trigger console warn.
 * @param strokeWidth Width of the stroke in pixels. Default is 1.
 * @param cornerRadius Radius of the corners in pixels. Default is 20.
 * @returns HTMLDivElement containing the speech bubble.
 */
export function generateBubble(
    contents: {
        en: string[] | string,
        ja: string[] | string
    } | string[] | string,
    strokeWidth: number = 1,
    cornerRadius: number = 20,
): HTMLDivElement {
    // Parent container for speech bubble. Contains background and dialogue.
    const container = document.createElement(
        "div"
    ) as HTMLDivElement;
    container.classList.add("speech-bubble-container");

    /**
     *  Background for speech bubble. Contains 9 sliced SVGs for rounded rectangle.
     * |-----------------|
     * |area1|area2|area3|
     * |-----------------|
     * |area4|area5|area6|
     * |-----------------|
     * |area7|area8|area9|
     * |-----------------|
    */ 
    const background = document.createElement(
        "div"
    ) as HTMLDivElement;
    background.classList.add("speech-bubble-background");
    background.style.setProperty(
        "--corner-radius",
        `${cornerRadius}px`
    );

    const area1 = createCorner(
        cornerRadius,
        strokeWidth,
        0
    );
    const area2 = createEdge(
        cornerRadius,
        strokeWidth,
        0
    );
    const area3 = createCorner(
        cornerRadius,
        strokeWidth,
        90
    );
    const area4 = createEdge(
        cornerRadius,
        strokeWidth,
        270
    );
    const area5 = createCenter();
    const area6 = createEdge(
        cornerRadius,
        strokeWidth,
        90
    );
    const area7 = createCorner(
        cornerRadius,
        strokeWidth,
        270
    );
    const area8 = createEdge(
        cornerRadius,
        strokeWidth,
        180
    );
    const area9 = createCorner(
        cornerRadius,
        strokeWidth,
        180
    );
    background.append(
        area1,
        area2,
        area3,
        area4,
        area5,
        area6,
        area7,
        area8,
        area9
    );

    const dialogue = document.createElement(
        "div"
    ) as HTMLDivElement;
    dialogue.classList.add("dialogue");

    let contentsArrayJa: string[] = [] as string[];
    let contentsArrayEn: string[] = [] as string[];
    if (typeof(contents) === "string" || 
    Array.isArray(contents)) {
        console.warn("Lack of contents for ja | en.");
        contentsArrayEn = Array.isArray(contents)? contents : [contents];
        contentsArrayJa = Array.isArray(contents)? contents : [contents];
    } else {
        contentsArrayJa = Array.isArray(contents.ja)? contents.ja : [contents.ja];
        contentsArrayEn = Array.isArray(contents.en)? contents.en : [contents.en];
    }

    const currentLang = getCurrentLanguage(); //"en" or "ja"

    function updateContent(contentArray: string[]) {
        dialogue.replaceChildren();
        for(const content of contentArray) {
            const contentLine = document.createElement(
                "p"
            ) as HTMLParagraphElement; 
            contentLine.textContent = content;
            contentLine.classList.add("dialogue-content");

            dialogue.append(contentLine);
        }
    }

    updateContent(currentLang === "ja"? contentsArrayJa : contentsArrayEn);
    registerLanguageChangeCallback((lang) => {
        updateContent(lang === "ja"? contentsArrayJa : contentsArrayEn);
    })

    container.append(
        background,
        dialogue
    );
    return container;
}

/**
 * Creates a corner element for the speech bubble. 
 * @param cornerRadius Viewbox size.
 * @param strokeWidth Width of the stroke in pixels.
 * @param rotation Rotation of the corner in degrees. 0 is top left, 90 is top right, 180 is bottom right, 270 is bottom left.
 * @returns 
 */
function createCorner(
    cornerRadius: number,
    strokeWidth: number = 1,
    rotation: direction = 0
): SVGElement {
    const corner = document.createElementNS(
        SVG_NS,
        "svg"
    ) as SVGElement;
    corner.setAttribute(
        "viewBox",
        `0 0 ${cornerRadius} ${cornerRadius}`
    );
    corner.setAttribute(
        "width",
        `${cornerRadius}px`
    );
    corner.setAttribute(
        "height",
        `${cornerRadius}px`
    );

    const space = strokeWidth / 2;

    const path = document.createElementNS(
        SVG_NS,
        "path"
    );
    path.setAttribute(
        "stroke-width",
        `${strokeWidth}`
    );
    path.setAttribute(
        "d",
        `M ${space} ${cornerRadius} Q ${space} ${space} ${cornerRadius} ${space}`
    );
    path.setAttribute(
        "transform",
        `rotate(${rotation} ${cornerRadius / 2} ${cornerRadius / 2})`
    );

    const triangle = document.createElementNS(
        SVG_NS,
        "path"
    );
    triangle.setAttribute(
        "d",
        `M 0 ${cornerRadius} L ${cornerRadius} 0 L ${cornerRadius} ${cornerRadius} Z`
    );
    triangle.setAttribute(
        "stroke",
        "none"
    );
    triangle.setAttribute(
        "transform",
        `rotate(${rotation} ${cornerRadius / 2} ${cornerRadius / 2})`
    );

    corner.append(
        triangle,
        path
    );
    return corner;
}

/**
 * Creates an edge element for the speech bubble.
 * @param size Viewbox size.
 * @param strokeWidth Width of the stroke in pixels.
 * @param rotation Rotation of the edge in degrees. 0 is top, 90 is right, 180 is bottom, 270 is left.
 * @returns 
 */
function createEdge(
    size: number,
    strokeWidth: number = 1,
    rotation: direction = 0
): SVGElement {
    let width: number = 1;
    let height: number = 1;
    if(rotation === 0 || rotation === 180) {
        width = 1;
        height = size;
    } else if (rotation === 90 || rotation === 270) {
        width = size;
        height = 1;
    }

    const edge = document.createElementNS(
        SVG_NS,
        "svg"
    ) as SVGElement;
    edge.setAttribute(
        "viewBox",
        `0 0 ${width} ${height}`
    );
    edge.setAttribute(
        "preserveAspectRatio",
        "none"
    );

    const space = strokeWidth / 2;

    const path = document.createElementNS(
        SVG_NS,
        "path"
    );
    if(rotation === 0 || rotation === 180) {
        path.setAttribute(
            "d",
            `M 0 ${space} H 1`
        );
    } else if (rotation === 90 || rotation === 270) {
        path.setAttribute(
            "d",
            `M ${space} 0 V 1`
        );
    }
    path.setAttribute(
        "stroke-width",
        `${strokeWidth}`
    );    
    path.setAttribute(
        "vector-effect",
        "non-scaling-stroke"
    );
    if (rotation === 0 || rotation === 180) {
        path.setAttribute(
            "transform",
            `rotate(${rotation} 0.5 ${height / 2})`
        );
    } else if (rotation === 90 || rotation === 270) {
        path.setAttribute(
            "transform",
            `rotate(${270 - rotation} ${width / 2} 0.5)`
        );
    }

    const rect = document.createElementNS(
        SVG_NS,
        "rect"
    );
    rect.setAttribute(
        "width",
        `${width}`
    );
    rect.setAttribute(
        "height",
        `${height}`
    );
    rect.setAttribute(
        "stroke",
        "none"
    );

    edge.append(
        rect,
        path
    );
    return edge;
}

function createCenter() {
    const center = document.createElementNS(
        SVG_NS,
        "svg"
    ) as SVGElement;
    center.setAttribute(
        "viewBox",
        `0 0 1 1`
    );
    center.setAttribute(
        "preserveAspectRatio",
        "none"
    );

    const rect = document.createElementNS(
        SVG_NS,
        "rect"
    );
    rect.setAttribute(
        "width",
        "1"
    );
    rect.setAttribute(
        "height",
        "1"
    );
    rect.setAttribute(
        "stroke",
        "none"
    );
    center.append(rect);

    return center;
}