import { educationData } from '../../data/education';
import { extraCurricularsData } from '../../data/extracurriculars';
import './background.scss';

const year = (date: string) => date.match(/\d{4}/)?.[0] ?? date;
const span = (start: string, end: string) => (year(start) === year(end) ? year(start) : `${year(start)} to ${year(end)}`);

export default function Background() {
    return (
        <section className='section section--flush-top'>
            <div className='wrap background'>
                <div>
                    <h3>Education</h3>
                    <dl>
                        {educationData.map((edu) => (
                            <div key={edu.id}>
                                <dt>{edu.degree}</dt>
                                <dd>
                                    {edu.institution}, {edu.location.split(',')[0]},{' '}
                                    {edu.status ? `started ${year(edu.startDate)}, ${edu.status.toLowerCase()}` : span(edu.startDate, edu.endDate)}
                                </dd>
                            </div>
                        ))}
                    </dl>
                </div>
                <div>
                    <h3>Outside work</h3>
                    <dl>
                        {extraCurricularsData.map((item) => (
                            <div key={item.id}>
                                <dt>{item.position}, {item.company.replace(/\s*\(.*\)$/, '')}</dt>
                                <dd>{item.responsibilities[0]}, {span(item.startDate, item.endDate)}</dd>
                            </div>
                        ))}
                    </dl>
                </div>
            </div>
        </section>
    );
}
