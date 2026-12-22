import { FaPause } from 'react-icons/fa6';
import useNowPlaying from '../../hooks/useNowPlaying';
import './now-playing.scss';

// Featured artists already show on the artist line, so drop "(feat. …)" from the title.
const cleanTitle = (title: string) => title.replace(/\s*[([](feat|ft|with)\.?\s[^)\]]*[)\]]/i, '');

const BARS = Array.from({ length: 22 }, (_, i) => ({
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

/** The song as a small record sleeve: its cover fills the tile. */
export default function NowPlaying() {
    const np = useNowPlaying();

    if (np.status !== 'playing' && np.status !== 'paused') {
        return (
            <div className='now-playing now-playing--idle' aria-live='polite'>
                <span className='now-playing__state'>Spotify</span>
                <span>
                    <Bars />
                    <span className='now-playing__title'>{np.status === 'loading' ? 'Checking what’s playing' : 'Not listening right now'}</span>
                </span>
            </div>
        );
    }

    const look = np.lastPlayed ? 'last' : np.status;
    return (
        <a className={`now-playing now-playing--${look}`} href={np.url} target='_blank' rel='noreferrer' aria-live='polite'>
            {np.artUrl && <img className='now-playing__cover' src={np.artUrl} alt='' />}
            {look === 'paused' && <FaPause className='now-playing__pause' aria-hidden='true' />}
            <span className='now-playing__state'>
                {{ playing: 'Listening on Spotify', paused: 'Paused on Spotify', last: 'Last played on Spotify' }[look]}
            </span>
            <span>
                <Bars />
                <span className='now-playing__title'>{cleanTitle(np.track)}</span>
                <span className='now-playing__line'>{[np.artists.join(', '), np.album].filter(Boolean).join(', ')}</span>
            </span>
        </a>
    );
}
