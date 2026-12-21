import type { Project } from '../../types/project';
import './highlighted-card.scss';

type HighlightedCardProps = {
    project: Project
}

export default function HighlightedCard({ project }: HighlightedCardProps) {
    return (
        <div className='highlighted-card'>
            {project.name}
            {project.url}
            {project.codeUrl}
            {project.description}
            <div className='highlight' />
        </div>
    )
}