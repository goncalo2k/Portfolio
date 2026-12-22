import NowPlaying from '../now-playing/now-playing';
import { experienceData } from '../../data/experience';
import './hero.scss';

const current = experienceData.find((job) => job.current);

export default function Hero() {
    return (
        <header className='hero'>
            <div className='wrap'>
                <nav className='hero__nav' aria-label='Sections'>
                    <b>goncalo2k</b>
                    <ul>
                        <li><a href='#work'>Work</a></li>
                        <li><a href='#projects'>Projects</a></li>
                        <li><a href='#photos'>Photos</a></li>
                        <li><a href='#contact'>Contact</a></li>
                    </ul>
                </nav>
                <div className='hero__body'>
                    <div>
                        <h1>Gonçalo Miranda</h1>
                        <p>
                            Software engineer in Lisbon. I work on the MineSpans platform at McKinsey; before that
                            I built banking and insurance products at Deloitte. In my spare time I build side
                            projects on Cloudflare, shoot film and nerd out about CS2.
                        </p>
                    </div>
                    <aside className='hero__panel' aria-label='Right now'>
                        <div className='hero__me'>
                            <img src='/portrait.jpg' alt='Portrait of Gonçalo' width='64' height='64' />
                            {current && (
                                <div>
                                    <b>{current.position}</b>
                                    <small>{current.company}, since {current.startDate}</small>
                                </div>
                            )}
                        </div>
                        <NowPlaying />
                    </aside>
                </div>
            </div>
        </header>
    );
}
