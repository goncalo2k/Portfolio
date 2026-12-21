import { experienceData } from '../../data/experience';
import type { Experience } from '../../types/experience';
import { AreaBar, AreaKey, PlainTags, TechTags } from '../skill-tags/skill-tags';
import './work.scss';

const short = (date: string) => date.replace(/^(\w{3})\w*/, '$1');

function period(job: Experience) {
    if (job.current) return `${short(job.startDate)} to now`;
    if (job.startDate === job.endDate) return short(job.startDate);
    return `${short(job.startDate)} to ${short(job.endDate)}`;
}

function Job({ job }: { job: Experience }) {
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
                {tech.length > 0 && <AreaBar items={tech} />}
                <div className='job__skills'>
                    {tech.length > 0 && <div><h4>Technical</h4><TechTags items={tech} /></div>}
                    {skills.length > 0 && <div><h4>Other skills</h4><PlainTags items={skills} /></div>}
                </div>
                <details>
                    <summary>What I did</summary>
                    <ul>{job.responsibilities.map((r) => <li key={r}>{r}</li>)}</ul>
                </details>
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
                    <p>The bar under each role shows how its stack splits by area: <AreaKey /></p>
                </div>
                {experienceData.map((job) => <Job key={job.id} job={job} />)}
            </div>
        </section>
    );
}
