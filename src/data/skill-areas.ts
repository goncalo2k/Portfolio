export const skillAreas = {
    lang: 'Languages',
    frontend: 'Frontend',
    backend: 'Backend',
    data: 'Data & infrastructure',
    ai: 'AI',
    test: 'Testing',
    platform: 'Platforms and APIs',
} as const;

export type SkillArea = keyof typeof skillAreas;

// Every technology shown on the page belongs to one area, which sets its label and colour.
const areaOf: Record<string, SkillArea> = {
    TypeScript: 'lang', JavaScript: 'lang', Java: 'lang', Python: 'lang',
    Angular: 'frontend', React: 'frontend', Vue: 'frontend', 'Next.js': 'frontend', Flutter: 'frontend',
    Sass: 'frontend', Vite: 'frontend',
    '.NET': 'backend', 'Spring Boot': 'backend', 'Node.js': 'backend', NestJS: 'backend', Kafka: 'backend',
    'JWT-based Authentication': 'backend',
    PostgreSQL: 'data', MongoDB: 'data', 'AWS DynamoDB': 'data', Redis: 'data', D1: 'data',
    AWS: 'data', Azure: 'data', Cloudflare: 'data', 'Cloudflare Workers': 'data', R2: 'data', Render: 'data',
    MCP: 'ai',
    Jest: 'test', Playwright: 'test',
    Salesforce: 'platform', 'GitHub API': 'platform', 'Spotify API': 'platform',
};

// Anything not listed above is treated as a platform or third-party API.
export const skillArea = (tech: string): SkillArea => areaOf[tech] ?? 'platform';
