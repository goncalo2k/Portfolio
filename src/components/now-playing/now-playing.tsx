import { useEffect, useState } from 'react';
import useNowPlaying from '../../hooks/useNowPlaying';
import './now-playing.scss';

const clock = (ms: number) => {
    const s = Math.floor(ms / 1000);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

// Featured artists already show on the artist line, so drop "(feat. …)" from the title.
const cleanTitle = (title: string) => title.replace(/\s*[([](feat|ft|with)\.?\s[^)\]]*[)\]]/i, '');

// Advance the progress locally between polls instead of jumping every 30 seconds.
function useElapsed(startMs: number, fetchedAt: number, running: boolean) {
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        if (!running) return;
        const id = window.setInterval(() => setNow(Date.now()), 1000);
        return () => window.clearInterval(id);
    }, [running]);
    return startMs + (running ? Math.max(0, now - fetchedAt) : 0);
}

export default function NowPlaying() {
    const np = useNowPlaying();
    const hasTrack = np.status === 'playing' || np.status === 'paused';
    const elapsed = useElapsed(hasTrack ? np.progressMs : 0, hasTrack ? np.fetchedAt : 0, np.status === 'playing');

    if (!hasTrack) {
        return (
            <div className='now-playing now-playing--idle' aria-live='polite'>
                <span className='now-playing__state'>
                    <i aria-hidden='true' />
                    {np.status === 'loading' ? 'Checking Spotify' : 'Not listening to anything right now'}
                </span>
            </div>
        );
    }

    const progress = np.durationMs ? Math.min(elapsed, np.durationMs) : 0;
    const title = cleanTitle(np.track);

    return (
        <a className={`now-playing now-playing--${np.status}`} href={np.url} target='_blank' rel='noreferrer' aria-live='polite'>
            <div className='now-playing__top'>
                <span className='now-playing__state'>
                    <i aria-hidden='true' />
                    {np.status === 'playing' ? 'Listening on Spotify' : 'Paused on Spotify'}
                </span>
                {np.durationMs > 0 && <span>{clock(progress)} / {clock(np.durationMs)}</span>}
            </div>
            <div className='now-playing__body'>
                {np.artUrl
                    ? <img className='now-playing__cover' src={np.artUrl} alt={`Cover of ${np.album ?? title}`} />
                    : <div className='now-playing__cover' />}
                <div>
                    <div className='now-playing__title'>{title}</div>
                    <div className='now-playing__line'>{np.artists.join(', ')}</div>
                    {np.album && <div className='now-playing__line now-playing__line--muted'>{np.album}</div>}
                </div>
            </div>
            <div className='now-playing__progress'>
                <span style={{ width: `${np.durationMs ? (progress / np.durationMs) * 100 : 0}%` }} />
            </div>
        </a>
    );
}
