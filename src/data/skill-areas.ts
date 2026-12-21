export const skillAreas = {
    frontend: 'Frontend',
    backend: 'Backend',
    data: 'Data',
    cloud: 'Cloud and testing',
} as const;

export type SkillArea = keyof typeof skillAreas;

// Every technology shown on the page belongs to one area, which sets its colour.
const areaOf: Record<string, SkillArea> = {
    Angular: 'frontend', React: 'frontend', Typescript: 'frontend', Javascript: 'frontend',
    Flutter: 'frontend', 'Next.js': 'frontend', Sass: 'frontend', 'react-three-fiber': 'frontend', Vite: 'frontend',
    'Java Spring Boot': 'backend', 'Node.js': 'backend', NestJS: 'backend', Kafka: 'backend',
    Salesforce: 'backend', 'Github API': 'backend', 'Spotify API': 'backend', MCP: 'backend',
    'JWT-based Authentication': 'backend',
    PostgreSQL: 'data', MongoDB: 'data', 'AWS DynamoDB': 'data', Redis: 'data', D1: 'data',
    'Cloudflare Workers': 'cloud', R2: 'cloud', Render: 'cloud', Jest: 'cloud', Playwright: 'cloud',
};

export const skillArea = (tech: string): SkillArea => areaOf[tech] ?? 'backend';
