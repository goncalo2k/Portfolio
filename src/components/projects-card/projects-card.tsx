import type { Project } from '../../types/project';
import './projects-card.scss';
import HighlightedCard from '../highlighted-card/highlighted-card';

type ProjectsCardProps = {
    project: Project;
};

export default function ProjectsCard({ project }: ProjectsCardProps) {
    return (
        <div className='project-card'>
            <HighlightedCard project={project} />
        </div>
    );
}
