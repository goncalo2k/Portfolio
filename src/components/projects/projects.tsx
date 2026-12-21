import { projects } from '../../data/projects';
import './projects.scss';

export default function Projects() {
    return (
        <section id='projects' className='section section--flush-top'>
            <div className='wrap'>
                <div className='section-head'>
                    <h2>Projects</h2>
                    <p>Things I build on my own time.</p>
                </div>
                <div className='projects'>
                    {projects.map((project) => (
                        <article key={project.id} className='project'>
                            <h3>{project.name}</h3>
                            <p>{project.description}</p>
                            {project.technologies && <p className='project__stack'>{project.technologies.join(', ')}</p>}
                            <div className='project__links'>
                                {project.url && <a href={project.url} target='_blank' rel='noreferrer'>Visit</a>}
                                {project.codeUrl && <a href={project.codeUrl} target='_blank' rel='noreferrer'>Source code</a>}
                            </div>
                        </article>
                    ))}
                </div>
            </div>
        </section>
    );
}
