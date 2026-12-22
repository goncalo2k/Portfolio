export const skillAreas = {
    lang: 'Languages',
    frontend: 'Frontend',
    backend: 'Backend',
    data: 'Data',
    cloud: 'Cloud',
    test: 'Testing',
    platform: 'Platforms and APIs',
} as const;

export type SkillArea = keyof typeof skillAreas;

// Every technology shown on the page belongs to one area, which sets its label and colour.
const areaOf: Record<string, SkillArea> = {
    TypeScript: 'lang', JavaScript: 'lang', Java: 'lang',
    Angular: 'frontend', React: 'frontend', 'Next.js': 'frontend', Flutter: 'frontend',
    Sass: 'frontend', 'react-three-fiber': 'frontend', Vite: 'frontend',
    'Spring Boot': 'backend', 'Node.js': 'backend', NestJS: 'backend', Kafka: 'backend',
    MCP: 'backend', 'JWT-based Authentication': 'backend',
    PostgreSQL: 'data', MongoDB: 'data', 'AWS DynamoDB': 'data', Redis: 'data', D1: 'data',
    'Cloudflare Workers': 'cloud', R2: 'cloud', Render: 'cloud', AWS: 'cloud',
    Jest: 'test', Playwright: 'test',
    Salesforce: 'platform', 'GitHub API': 'platform', 'Spotify API': 'platform',
};

// Anything not listed above is treated as a platform or third-party API.
export const skillArea = (tech: string): SkillArea => areaOf[tech] ?? 'platform';
