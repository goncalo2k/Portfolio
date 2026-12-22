import { FaPause, FaSpotify } from 'react-icons/fa6';
import useNowPlaying from '../../hooks/useNowPlaying';
import './now-playing.scss';

// Featured artists already show on the artist line, so drop "(feat. …)" from the title.
const cleanTitle = (title: string) => title.replace(/\s*[([](feat|ft|with)\.?\s[^)\]]*[)\]]/i, '');

const BARS = Array.from({ length: 14 }, (_, i) => ({
    height: 25 + ((i * 47) % 71),
    animationDelay: `${-((i * 37) % 110) / 100}s`,
    animationDuration: `${0.9 + ((i * 13) % 7) / 10}s`,
}));

function Bars() {
    return (
        <span className='now-playing__bars' aria-hidden='true'>
            {BARS.map(({ height, ...timing }, i) => <i key={i} style={{ height: `${height}%`, ...timing }} />)}
        </span>
    );
}

/** The song as a low strip: its cover, what it is, and bars that move while it plays. */
export default function NowPlaying() {
    const np = useNowPlaying();

    if (np.status !== 'playing' && np.status !== 'paused') {
        return (
            <div className='now-playing now-playing--idle' aria-live='polite'>
                <span className='now-playing__cover'><FaSpotify aria-hidden='true' /></span>
                <span className='now-playing__title'>{np.status === 'loading' ? 'Checking what’s playing' : 'Not listening right now'}</span>
                <Bars />
            </div>
        );
    }

    const look = np.lastPlayed ? 'last' : np.status;
    return (
        <a className={`now-playing now-playing--${look}`} href={np.url} target='_blank' rel='noreferrer' aria-live='polite'>
            <span className='now-playing__cover'>
                {np.artUrl && <img src={np.artUrl} alt='' />}
                {look === 'paused' && <FaPause aria-hidden='true' />}
            </span>
            <span>
                <span className='now-playing__state'>
                    {{ playing: 'Listening on Spotify', paused: 'Paused on Spotify', last: 'Last played on Spotify' }[look]}
                </span>
                <span className='now-playing__title'>{cleanTitle(np.track)}</span>
                <span className='now-playing__line'>{[np.artists.join(', '), np.album].filter(Boolean).join(', ')}</span>
            </span>
            <Bars />
        </a>
    );
}
