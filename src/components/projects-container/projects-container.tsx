import './projects-container.scss';
import Card from '../card/card';
import { projects } from '../../data/projects';
import ProjectsCard from '../projects-card/projects-card';


export default function ProjectsContainer() {
    return (
        <Card>
            <Card.Title>
                Projects
            </Card.Title>
            <div className='projects-grid'>
                {
                    projects.map((project) =>
                        <ProjectsCard key={project.id} project={project} />
                    )
                }
            </div>
        </Card>
    )
}
