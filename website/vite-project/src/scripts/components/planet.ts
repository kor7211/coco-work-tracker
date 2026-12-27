import { History } from "../models/history.ts";

export interface Option {
    seed?: number, // Seed for random values. Same seed generate same planet. 0 to 99.
    core?: { // Core settings
        radius?: number, // Core's radius. 0 to 50.
        color?: string, // Color in hsl
    },
    light?: { // Planetary light settings
        amount?: number, // Amount of light needles
        minRadius?: number, // Minimum height of light radius. 0 to 50. Higher than core radius. 
        maxRadius?: number, // Minimum height of light radius. 0 to 50. Higher than core radius. Heigher than min radius.
        color?: string, // Color in hsl
    }
}

export class Planet {
    private static _planets: Planet[] = []; // Collection of Planet instance to control state 

    /**
     * Create and return svg element.
     * Instantiate new Planet class to control svg animation. 
     * @param history register history data.
     * @param option Additoinal param. Option of planet visual. Merged with default option to be used.
     * @returns svg, Planet instance
     */
    public static generatePlanet(history: History, option: Option = {}): [HTMLDivElement, Planet] {
        const SVG_NS = "http://www.w3.org/2000/svg";
        
        // Create option
        const defaultOption: Option = {
            seed: randint(0, 100), // Seed for random values. Same seed generate same planet. 0 to 99.
            core: { // Core settings
                radius: 5, // Core's radius. 0 to 50.
                color: "hsl(0, 0%, 84%)", // Color in hsl
            },
            light: { // Planetary light settings
                amount: 4, // Amount of light needles
                minRadius: 15, // Minimum height of light radius. 0 to 50. Higher than core radius. 
                maxRadius: 16, // Minimum height of light radius. 0 to 50. Higher than core radius. Heigher than min radius.
                color: "hsl(0, 0%, 96%)", // Color in hsl
            }
        };
        const mergedOption: Option = {
            ...defaultOption,
            ...option,
            core: {
                ...defaultOption.core,
                ...option.core
            },
            light: {
                ...defaultOption.light,
                ...option.light
            }
        };

        const validatedOption = this.validateOptions(mergedOption);

        // Svg container
        const svg = document.createElementNS(
            SVG_NS,
            "svg"
        ) as SVGSVGElement;
        svg.setAttribute("viewBox", "-50 -50 100 100"); // Set origin (0, 0). North(0, -50) | East (50, 0)
        svg.setAttribute("preserveAspectRatio", "xMidYMid meet");

        // Core circle
        const coreCircle = document.createElementNS(
            SVG_NS,
            "circle"
        ) as SVGCircleElement;
        coreCircle.setAttribute("fill", validatedOption.core.color); // Set core color
        coreCircle.setAttribute("r", validatedOption.core.radius); // Set core radius
        coreCircle.setAttribute("cx", "0");
        coreCircle.setAttribute("cy", "0");
        
        // Pranetary light needles
        const path = document.createElementNS(
            SVG_NS,
            "path"
        ) as SVGPathElement;
        path.setAttribute("fill", validatedOption.light.color);

        //Append
        svg.append(
            path,
            coreCircle
        );

        // Instantiate Planet
        const planet = new Planet(
            history,
            validatedOption.seed,
            validatedOption.core.radius,
            validatedOption.light.amount,
            validatedOption.light.minRadius,
            validatedOption.light.maxRadius,
            path
        );

        // Base planet element
        const planetContainer = document.createElement("div");
        planetContainer.classList.add("planet");

        planetContainer.append(svg);

        return [planetContainer, planet];
    }

    /**
     * Validate options for planet visual.
     * Return valid option
     * Output validation result in console
     * @param options 
     */
    private static validateOptions(options: Record<string, any>): Record<string, any> {
        // Seed
        options.seed = validateSeed(options.seed);

        // Core
        options.core.radius = validateCoreRadius(options.core.radius);
        options.core.color = validateColor(options.core.color);

        // Light
        options.light.amount = validateLightAmount(options.light.amount);
        options.light.minRadius = validateLightMinRadius(options.light.minRadius);
        options.light.maxRadius = validateLightMaxRadius(
            options.light.maxRadius,
            options.light.minRadius
        );
        options.light.color = validateColor(options.light.color);

        return options;
    }

    private history: History;
    private sectionAmount: number;
    private path: SVGPathElement; // Pranetary light
    private animationInstance: number | false = false;
    private lastUpdate: number | null = null;
    private totalTime:number =0;
    private masterSeed: number;
    private coreRudius: number;
    private lightMinRadius: number;
    private lightMaxRadius: number;
    private constructor(
        history: History,
        seed: number,
        coreRadius: number,
        sectionAmount: number,
        lightMinRadius: number,
        lightMaxRadius: number,
        pathElement: SVGPathElement,
    ) {
        this.history = history;
        this.masterSeed = seed;
        this.coreRudius = coreRadius;
        this.sectionAmount = sectionAmount;
        this.lightMinRadius = lightMinRadius;
        this.lightMaxRadius = lightMaxRadius;
        this.path = pathElement;

        Planet._planets.push(this);

        this.drow();
        this.startAnimation();
    }

    /**
     * Find planet from _planets and return its history data.
     * @param planet 
     * @returns History object or null if planet not fond in the list.
     */
    public static getHistoryFromPlanet(planet: Planet): History | null {
        const detectedPlanet: Planet | undefined = this._planets.find(v => v === planet);
        return detectedPlanet === undefined 
            ? null
            : detectedPlanet.getHistory();
    }

    /**
     * 
     * @returns Set history object to this planet object.
     */
    public getHistory(): History {
        return this.history;
    }

    private animate  = (): void => {
        const now: number = performance.now()

        if (this.lastUpdate != null) {
            const elapsed: number = (now - this.lastUpdate) / 1000;
            this.lastUpdate = now;

            this.totalTime += elapsed;

            this.drow();
        } else {
            this.lastUpdate = now;
        }

        this.animationInstance = requestAnimationFrame(this.animate);
    }

    private drow() {
        // Rotation
        this.path.setAttribute("transform", 
            `rotate(${calcurateRotation(
                this.totalTime,
                this.masterSeed * 0.01,
                this.masterSeed
        )})`
        );

        // Generate path attribute
        const command: string = this.createPathCommand();

        // Update path
        this.path.setAttribute("d", command);
    }

    private createPathCommand(): string {
        const points: [number, number][] = []; // top of light needle
        const controls: [number, number][] = []; // positions represent control point to draw curve
        const targets: [number, number][] =[] // target positions draw curve from point

        const anglePerSection = 360 / this.sectionAmount;
        const controlLength = this.coreRudius * Math.cos(radian(anglePerSection / 2));

        const length = calcurateRadius(
            this.totalTime,
            this.masterSeed,
            this.lightMinRadius,
            this.lightMaxRadius,
        ); // Height of point from core
        

        for (let i = 0; i < this.sectionAmount; i++) {
            const angle = radian(anglePerSection * i);    
            points.push(getPosFromVector(angle, length));

            controls.push(getPosFromVector(angle ,controlLength));

            const targetAngle = radian(anglePerSection * (i + 0.5));
            targets.push(getPosFromVector(targetAngle, this.coreRudius));
        }

        let command: string = "";
        command += move(points[0]);
        for (let i = 0; i < points.length; i++) {
            const next:number = i + 1< points.length?
                i + 1:
                0;
            
            command += curve(
                controls[i],
                targets[i]
            );
            command += curve(
                controls[next],
                points[next]
            );
        } // Drow curves

        return command;
    }

    public setAnimationState(): void {

    }

    public startAnimation(): void {
    if (this.animationInstance === false) {
        this.animationInstance = requestAnimationFrame(this.animate);
    }
}

    public stopAnimation(): void {
        if (this.animationInstance !== false) {
            cancelAnimationFrame(this.animationInstance);
            this.animationInstance = false;
        }
    }
}


/**
 * Return a svg path command string to move to absolute position
 * @param position 
 * @returns 
 */
function move(position: [number, number]): string {
    return `M ${position[0]} ${position[1] }`;
}

/**
 * Return a svg path command string to drow a curve
 * @param control Control position to create a curve
 * @param target 
 * @returns 
 */
function curve(control: [number, number], target: [number, number]): string {
    return `Q ${control[0]} ${control[1]} ${target[0]} ${target[1]} `;
}

/**
 * Blink sometimes
 * @param time Current total time
 * @param speed Speed of iteration 0 - 1
 * @param min Minimum height from core
 * @param max Maximum height from core
 * @returns 
 */
function calcurateRadius(time:number, speed: number, min: number, max: number): number {
    //return Math.abs(((max - min) * Math.sin(time * speed))) + min;
    const rotationSpeed: number = 0.05;
    return Math.max(Math.abs(Math.sin(time * speed * rotationSpeed)) * max, min); 
}

function calcurateRotation(time:number, speed: number, seed: number): number {
    const x = (time + hashNumbers(seed, 0)) * speed;
    const rotation = (
        Math.cos(x) > 0
        ?Math.sin(x) + 1
        :Math.sin(x + Math.PI) + 1
    ) * 360;
    return rotation;
}

/**
 * 
 * @param angle radian
 * @param length 
 * @param origin 
 * @returns 
 */
function getPosFromVector(angle: number, length: number, origin: [number, number] = [0, 0]): [number, number] {
    return [
        Math.cos(angle) * length + origin[0],
        Math.sin(angle) * length + origin[1]
    ];
}

function radian(angle: number): number {
    return angle / 180 * Math.PI;
}

/**
 * 
 * @param start included
 * @param end excluded
 * @returns Random integer
 */
function randint(start: number, end: number): number {
    return Math.floor(Math.random() * (end - 1)) + start;
}

function hashNumbers(a: number, b: number): number {
    let seed = (a * 31 + b) | 0;

    seed = Math.imul(seed ^ (seed >>> 16), 0x45d9f3b);
    seed = Math.imul(seed ^ (seed >>> 16), 0x45d9f3b);
    seed = seed ^ (seed >>> 16);

    return (seed >>> 0) / 4294967296;
}

// Validations
function validateSeed(seed: any): number {
    const DEFAULT = 0;

    // type
    if (!Number.isInteger(seed)) {
        console.error(`${seed} is not a number.`);
        return DEFAULT;
    } else if (
        0 > seed ||
        seed >= 100 
    ) {
        console.error(`${seed} must be 0 to 99.`);
        return DEFAULT;
    } 
    return seed;
}

function validateCoreRadius(radius: any): number {
    const DEFAULT = 5;

    if (!Number.isInteger(radius)) {
        console.error(`${radius} is not an integer.`);
        return DEFAULT;
    } else if (radius < 0 || radius > 50) {
        console.error(`${radius} must be 0 to 50.`);
        return DEFAULT;
    }

    return radius;
}

function validateColor(color: any): string {
    const DEFAULT = "hsl(0, 100%, 100%)";

    if (
        typeof color !== "string" ||
        !/^hsl\(\s*\d+(?:\.\d+)?\s*,\s*\d+(?:\.\d+)?%\s*,\s*\d+(?:\.\d+)?%\s*\)$/i.test(color)
    ) {
        console.error(`${color} is not a valid HSL color.`);
        return DEFAULT;
    }

    return color;
}

function validateLightAmount(amount: any): number {
    const DEFAULT = 5;

    if (!Number.isInteger(amount)) {
        console.error(`${amount} is not an integer.`);
        return DEFAULT;
    } else if (amount < 1 || amount > 100) {
        console.error(`${amount} must be 1 to 100.`);
        return DEFAULT;
    }

    return amount;
}

function validateLightMinRadius(radius: any): number {
    const DEFAULT = 15;

    if (typeof radius !== "number" || !Number.isFinite(radius)) {
        console.error(`${radius} is not a number.`);
        return DEFAULT;
    } else if (radius < 0 || radius > 50) {
        console.error(`${radius} must be 0 to 50.`);
        return DEFAULT;
    }

    return radius;
}

function validateLightMaxRadius(radius: any, minRadius: number): number {
    const DEFAULT = 30;

    if (typeof radius !== "number" || !Number.isFinite(radius)) {
        console.error(`${radius} is not a number.`);
        return DEFAULT;
    } else if (radius < minRadius || radius > 50) {
        console.error(`${radius} must be ${minRadius} to 50.`);
        return DEFAULT;
    }

    return radius;
}