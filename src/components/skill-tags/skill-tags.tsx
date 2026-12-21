import { skillArea, skillAreas } from '../../data/skill-areas';
import type { SkillArea } from '../../data/skill-areas';
import './skill-tags.scss';

export function TechTags({ items }: { items: string[] }) {
    return (
        <ul className='tags'>
            {items.map((tech) => (
                <li key={tech} className={`tag tag--${skillArea(tech)}`}>{tech}</li>
            ))}
        </ul>
    );
}

export function PlainTags({ items }: { items: string[] }) {
    return (
        <ul className='tags'>
            {items.map((skill) => <li key={skill} className='tag tag--plain'>{skill}</li>)}
        </ul>
    );
}

// One bar per role: how its stack splits across areas.
export function AreaBar({ items }: { items: string[] }) {
    const counts = new Map<SkillArea, number>();
    items.forEach((tech) => counts.set(skillArea(tech), (counts.get(skillArea(tech)) ?? 0) + 1));
    const areas = (Object.keys(skillAreas) as SkillArea[]).filter((a) => counts.has(a));
    const label = areas.map((a) => `${skillAreas[a]} ${counts.get(a)}`).join(', ');
    return (
        <div className='area-bar' role='img' aria-label={`Stack by area: ${label}`}>
            {areas.map((a) => (
                <span key={a} className={`area-bar__part tag--${a}`} style={{ flexGrow: counts.get(a) }} />
            ))}
        </div>
    );
}

export function AreaKey() {
    return (
        <span className='area-key'>
            {(Object.keys(skillAreas) as SkillArea[]).map((a) => (
                <span key={a} className={`area-key__item tag--${a}`}>{skillAreas[a]}</span>
            ))}
        </span>
    );
}
