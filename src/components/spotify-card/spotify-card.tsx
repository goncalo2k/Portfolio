import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { FaRecordVinyl } from "react-icons/fa";
import Card from "../card/card";
import useNowPlaying from "../../hooks/useNowPlaying";
import './spotify-card.scss';

const EMPTY_TEXT: Record<string, string> = {
    loading: "Tuning in…",
    idle: "No jam ongoing",
    offline: "No jam ongoing",
};

// Advance the progress bar locally between polls instead of jumping every 30 seconds.
function useProgress(startMs: number, durationMs: number, fetchedAt: number, running: boolean) {
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        if (!running) return;
        const id = window.setInterval(() => setNow(Date.now()), 1000);
        return () => window.clearInterval(id);
    }, [running]);
    if (!durationMs) return 0;
    const elapsed = running ? Math.max(0, now - fetchedAt) : 0;
    return Math.min(1, (startMs + elapsed) / durationMs);
}

function SpotifyCard() {
    const np = useNowPlaying();
    const hasTrack = np.status === 'playing' || np.status === 'paused';
    const isPlaying = np.status === 'playing';
    const progress = useProgress(
        hasTrack ? np.progressMs : 0,
        hasTrack ? np.durationMs : 0,
        hasTrack ? np.fetchedAt : 0,
        isPlaying,
    );

    return (
        <Card className='spotify-card'>
            <Card.Title>
                Now playing
            </Card.Title>
            <div className="spotify-header-container">
                <div>
                    <img src="spotify.svg" className="logo" alt="" />
                    <span className="spotify-text">Spotify</span>
                </div>
                <AnimatePresence>
                    {isPlaying && (
                        <motion.div
                            key="playing"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="playing"
                            style={{ height: "14px" }}
                            aria-label="Playing"
                        >
                            {[0, 1, 2].map((i) => (
                                <motion.div
                                    key={i}
                                    style={{ width: "3px", backgroundColor: "#1db954", borderRadius: "2px" }}
                                    animate={{ height: ["4px", "10px", "6px", "12px", "4px"] }}
                                    transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.2, ease: "easeInOut" }}
                                />
                            ))}
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
            <div className="spotify-content-container">
                <AnimatePresence mode="wait">
                    {hasTrack ? (
                        <motion.a
                            key={np.track + np.artists.join()}
                            className="track-content track-link"
                            href={np.url}
                            target="_blank"
                            rel="noreferrer"
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                        >
                            {np.artUrl
                                ? <img className="album-art" src={np.artUrl} alt={np.album ?? ""} />
                                : <div className="record-background"><FaRecordVinyl className="logo" /></div>}
                            <div className="track-text">
                                <span className="track-name">{np.track}</span>
                                <span className="text secondary track-artists">
                                    {np.artists.join(", ")}{np.status === 'paused' ? " · paused" : ""}
                                </span>
                            </div>
                        </motion.a>
                    ) : (
                        <motion.div key={np.status} className="track-content"
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                            <div className="record-background">
                                <FaRecordVinyl className="logo" />
                            </div>
                            <span className="text secondary">{EMPTY_TEXT[np.status]}</span>
                        </motion.div>
                    )}
                </AnimatePresence>
                <div className="playback">
                    <div className="playback-progress" style={{ width: `${progress * 100}%` }} />
                </div>
            </div>
        </Card>
    );
}

export default SpotifyCard;
