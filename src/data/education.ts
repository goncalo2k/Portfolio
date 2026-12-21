import type { Education } from '../types/education';

export const educationData: Education[] = [
    {
        id: 'edu-1',
        institution: 'ISCTE-IUL',
        degree: "Master's in Informatics and Management",
        field: 'Informatics and Management',
        startDate: '2024',
        endDate: '2026',
        location: 'Lisbon, Portugal',
        status: 'In progress, currently paused'
    },
    {
        id: 'edu-2',
        institution: 'FEUP',
        degree: "Bachelor's in Informatics and Computation Engineering",
        field: 'Informatics and Computation Engineering',
        startDate: '2021',
        endDate: '2024',
        location: 'Porto, Portugal'
    }
];