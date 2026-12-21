import { useId, useState } from 'react';
import { experienceData } from '../../data/experience';
import { skillArea, skillAreas } from '../../data/skill-areas';
import type { SkillArea } from '../../data/skill-areas';
import type { Experience } from '../../types/experience';
import './work.scss';

const short = (date: string) => date.replace(/^(\w{3})\w*/, '$1');

function period(job: Experience) {
    if (job.current) return `${short(job.startDate)} to now`;
    if (job.startDate === job.endDate) return short(job.startDate);
    return `${short(job.startDate)} to ${short(job.endDate)}`;
}

// The job's stack grouped by area, in the order the areas are declared.
function Stack({ items }: { items: string[] }) {
    const areas = Object.keys(skillAreas) as SkillArea[];
    return (
        <dl className='stack'>
            {areas.map((area) => {
                const inArea = items.filter((tech) => skillArea(tech) === area);
                if (inArea.length === 0) return null;
                return (
                    <div key={area}>
                        <dt className={`stack__area stack__area--${area}`}>{skillAreas[area]}</dt>
                        <dd>{inArea.join(', ')}</dd>
                    </div>
                );
            })}
        </dl>
    );
}

function Job({ job }: { job: Experience }) {
    const [open, setOpen] = useState(false);
    const listId = useId();
    const tech = job.technologies ?? [];
    const skills = job.skills ?? [];
    return (
        <article className='job'>
            <div className='job__when'>{period(job)}</div>
            <div>
                <h3>
                    {job.position}
                    <small>{job.company}</small>
                    {job.current && <span className='job__now'>Now</span>}
                </h3>
                <p>{job.description}</p>
                <div className='job__skills'>
                    {tech.length > 0 && <div><h4>Technical</h4><Stack items={tech} /></div>}
                    {skills.length > 0 && <div><h4>Other skills</h4><p className='job__other'>{skills.join(', ')}</p></div>}
                </div>
                <button
                    type='button'
                    className='job__toggle'
                    aria-expanded={open}
                    aria-controls={listId}
                    onClick={() => setOpen((o) => !o)}
                >
                    What I did <span aria-hidden='true'>{open ? '−' : '+'}</span>
                </button>
                {open && (
                    <ul id={listId} className='job__did'>
                        {job.responsibilities.map((r) => <li key={r}>{r}</li>)}
                    </ul>
                )}
            </div>
        </article>
    );
}

export default function Work() {
    return (
        <section id='work' className='section'>
            <div className='wrap'>
                <div className='section-head'>
                    <h2>Work</h2>
                    <p>Where I've worked, what I used and what I did.</p>
                </div>
                {experienceData.map((job) => <Job key={job.id} job={job} />)}
            </div>
        </section>
    );
}
