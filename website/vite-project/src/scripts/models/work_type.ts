export class WorkType {
    private static _workTypes: WorkType[] = [];
    
    public id: bigint;
    public names: {
        en: string;
        ja: string;
    }
    public descriptions: {
        en: string;
        ja: string;
    }

    public constructor(
        id: bigint,
        nameEn: string,
        nameJa: string,
        descriptionEn: string,
        descriptionJa: string,
    ) {
        this.id = id;
        this.names = {
            en: nameEn,
            ja: nameJa
        };
        this.descriptions = {
            en: descriptionEn,
            ja: descriptionJa
        };

        WorkType._workTypes.push(this);
    }

    public static fromJson(json: any): WorkType {
        return new WorkType(
            BigInt(json.id),
            json.work_type_names.en,
            json.work_type_names.ja,
            json.work_type_descriptions.en,
            json.work_type_descriptions.ja
        );
    }

    public static getWorkType(id: bigint): WorkType | undefined {
        return WorkType._workTypes.find(workType => workType.id === id);
    }

    public static getAllWorkTypes(): WorkType[] {
        return WorkType._workTypes;
    }
}