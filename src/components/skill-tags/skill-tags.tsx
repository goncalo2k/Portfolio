import { skillArea } from '../../data/skill-areas';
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
