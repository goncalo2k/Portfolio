export interface Experience {
    id: string;
    company: string;
    companyLogoUrl?: string;
    /** Optional version of the logo drawn for dark backgrounds. */
    companyLogoDarkUrl?: string;
    /** The logo is a square image with its own background. */
    companyLogoTile?: boolean;
    position: string;
    startDate: string;
    endDate: string;
    current?: boolean;
    location: string;
    description: string;
    responsibilities: string[];
    technologies?: string[];
    /** Non-technical skills, shown apart from the technical stack. */
    skills?: string[];
}