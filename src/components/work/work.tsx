import { useState } from 'react';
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

// Each item already reads as something I did, so the lead-in is dropped.
const tidy = (item: string) => {
    const rest = item.replace(/^Responsible for\s+/i, '');
    return rest.charAt(0).toUpperCase() + rest.slice(1);
};

// What the job used, one row per area in declared order, then the non-technical skills.
// Rows only appear when they have something.
function Stack({ tech, skills }: { tech: string[]; skills: string[] }) {
    const rows: { key: string; label: string; items: string[] }[] = (Object.keys(skillAreas) as SkillArea[]).map((area) => ({
        key: area,
        label: skillAreas[area],
        items: tech.filter((t) => skillArea(t) === area),
    }));
    rows.push({ key: 'other', label: 'Other skills', items: skills });
    return (
        <dl className='stack'>
            {rows.filter((row) => row.items.length > 0).map((row) => (
                <div key={row.key}>
                    <dt className={`stack__label stack__label--${row.key}`}>{row.label}</dt>
                    <dd>{row.items.join(', ')}</dd>
                </div>
            ))}
        </dl>
    );
}

// The company's logo, with a light version for dark mode when there is one.
// A tile logo is a square image with its own background, so its corners get rounded.
// Its first letter stands in when there is no logo or it fails to load.
function CompanyLogo({ company, src, darkSrc, tile }: { company: string; src?: string; darkSrc?: string; tile?: boolean }) {
    const [failed, setFailed] = useState(false);
    if (!src || failed) {
        return <span className='job__logo job__logo--monogram' aria-hidden='true'>{company.charAt(0)}</span>;
    }
    return (
        <picture className={tile ? 'job__logo job__logo--tile' : 'job__logo'}>
            {darkSrc && <source srcSet={darkSrc} media='(prefers-color-scheme: dark)' />}
            <img src={src} alt='' width='27' height='27' onError={() => setFailed(true)} />
        </picture>
    );
}

function Job({ job }: { job: Experience }) {
    const city = job.location.split(',')[0];
    return (
        <article className='job'>
            <div className='job__when'>{period(job)}</div>
            <div>
                <div className='job__head'>
                    <CompanyLogo company={job.company} src={job.companyLogoUrl} darkSrc={job.companyLogoDarkUrl} tile={job.companyLogoTile} />
                    <h3 className='job__title'>
                        {job.position}
                        {job.current && <span className='job__now'>Now</span>}
                    </h3>
                    <p className='job__where'>{job.company}, {city}</p>
                </div>
                <p className='job__summary'>{job.description}</p>
                <ul className='job__did'>
                    {job.responsibilities.map((r) => <li key={r}>{tidy(r)}</li>)}
                </ul>
                <Stack tech={job.technologies ?? []} skills={job.skills ?? []} />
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
