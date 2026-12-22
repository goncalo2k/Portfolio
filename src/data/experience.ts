import type { Experience } from '../types/experience';

export const experienceData: Experience[] = [
    {
        id: 'exp-0',
        company: 'McKinsey & Company',
        companyLogoUrl: '/mckinsey.png',
        companyLogoTile: true,
        position: 'Software Engineer II',
        startDate: 'December 2026',
        endDate: 'Moment',
        current: true,
        location: 'Lisbon, Portugal',
        description: 'Leading the MineSpans platform end to end',
        responsibilities: [
            'Responsible for leading the MineSpans platform, from data entry to processing, modeling, reporting and the client delivery system, end to end.',
            'Responsible for enabling all relevant parts of the system with MCP connectors, to empower company-wide tools with the knowledge generated from the data model.',
            'Helped plan the migration from Azure to Cloudflare.'
        ],
        technologies: ['TypeScript', 'JavaScript', 'Python', '.NET', 'React', 'Vue', 'MCP', 'Azure', 'Cloudflare'],
        skills: ['Platform ownership', 'Team lead', 'Client work']
    },
    {
        id: 'exp-1',
        company: 'Deloitte',
        companyLogoUrl: '/deloitte.png',
        companyLogoDarkUrl: '/deloitte-dark.png',
        position: 'Software Engineer - Tech Consultant',
        startDate: 'September 2024',
        endDate: 'December 2026',
        current: false,
        location: 'Lisbon, Portugal',
        description: 'Developing solutions for the banking and insurance industries',
        responsibilities: [
            'Responsible for developing solutions for the banking and insurance industries, using frameworks such as Angular and React (with both TypeScript and JavaScript) for frontend development and Java Spring Boot and Node.js for backend solutions, with event-driven frameworks such as Kafka and relational databases such as PostgreSQL.',
            'Responsible for owning several microservices.',
            'Responsible for managing the Digital team for over a year.',
            'Responsible for mentoring entry-level team members and fostering their growth, while helping management to oversee the project\'s backlog.',
            'Responsible for leading projects in coordination with business analysts from inception to final delivery and maintenance, participating in requirement gathering and client interaction.',
            'Responsible for refactoring legacy architectures into re-usable, updated software pieces.',
            'Certified as an AWS Cloud Practitioner.'
        ],
        technologies: ['Angular', 'React', 'TypeScript', 'JavaScript', 'Java', 'Spring Boot', 'Node.js', 'NestJS', 'Kafka', 'MongoDB', 'PostgreSQL', 'AWS DynamoDB', 'Jest', 'Playwright'],
        skills: ['Team management', 'Mentoring', 'Client work', 'Requirements gathering', 'Backlog management']
    },
    {
        id: 'exp-2',
        company: 'Deloitte',
        companyLogoUrl: '/deloitte.png',
        companyLogoDarkUrl: '/deloitte-dark.png',
        position: 'Software Engineer - Intern',
        startDate: 'February 2024',
        endDate: 'July 2024',
        current: false,
        location: 'Porto, Portugal',
        description: 'Developing insurance services-related app and integrations',
        responsibilities: [
            'Responsible for developing an insurance services-related app, using Flutter, Node.JS, DynamoDB and MongoDB.',
            'Responsible for the development of integrations with external services, such as Salesforce.',
            'Responsible for the database migration of the project, and for the technology shift performed regarding the databases.'
        ],
        technologies: ['Flutter', 'TypeScript', 'JavaScript', 'Node.js', 'AWS DynamoDB', 'MongoDB', 'Salesforce']
    },
    {
        id: 'exp-3',
        company: 'Deloitte',
        companyLogoUrl: '/deloitte.png',
        companyLogoDarkUrl: '/deloitte-dark.png',
        position: 'Salesforce Developer Intern',
        startDate: 'July 2023',
        endDate: 'July 2023',
        current: false,
        location: 'Porto, Portugal',
        description: 'Developed Salesforce solutions and became certified',
        responsibilities: [
            'Developed Salesforce solutions, while becoming a Certified Salesforce Associate.'
        ],
        technologies: ['Salesforce']
    }
];