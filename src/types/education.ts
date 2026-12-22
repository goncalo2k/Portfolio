export interface Education {
    id: string;
    institution: string;
    degree: string;
    field: string;
    startDate: string;
    endDate: string;
    location: string;
    /** Shown instead of the end date while the degree isn't finished. */
    status?: string;
    gpa?: string;
    achievements?: string[];
}