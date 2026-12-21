import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import './intro.scss';

const IntroScene = lazy(() => import('./intro-scene'));

const SEEN_KEY = 'intro-seen';
// If anything stalls (slow network, lost WebGL context), never hold the page hostage.
const FAILSAFE_MS = 15000;

class SkipOnError extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
    state = { failed: false };
    static getDerivedStateFromError() {
        return { failed: true };
    }
    componentDidCatch() {
        this.props.onError();
    }
    render() {
        return this.state.failed ? null : this.props.children;
    }
}

function shouldPlay() {
    if (typeof window === 'undefined') return false;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    try {
        if (sessionStorage.getItem(SEEN_KEY)) return false;
    } catch { /* storage blocked: just play */ }
    const canvas = document.createElement('canvas');
    return !!(canvas.getContext('webgl2') || canvas.getContext('webgl'));
}

export default function Intro() {
    const [playing, setPlaying] = useState(shouldPlay);
    const [leaving, setLeaving] = useState(false);
    const overlayRef = useRef<HTMLDivElement>(null);

    const finish = useCallback(() => {
        try { sessionStorage.setItem(SEEN_KEY, '1'); } catch { /* ignore */ }
        setPlaying(false);
    }, []);

    const skip = useCallback(() => setLeaving(true), []);

    useEffect(() => {
        if (!playing) return;
        document.body.style.overflow = 'hidden';
        const failsafe = window.setTimeout(skip, FAILSAFE_MS);
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') skip(); };
        window.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = '';
            window.clearTimeout(failsafe);
            window.removeEventListener('keydown', onKey);
        };
    }, [playing, skip]);

    useEffect(() => {
        if (!leaving) return;
        const id = window.setTimeout(finish, 400);
        return () => window.clearTimeout(id);
    }, [leaving, finish]);

    if (!playing) return null;

    return (
        <div
            ref={overlayRef}
            className={`intro${leaving ? ' intro--leaving' : ''}`}
            onClick={skip}
            role="presentation"
        >
            <SkipOnError onError={finish}>
                <Suspense fallback={null}>
                    <IntroScene overlayRef={overlayRef} onDone={finish} />
                </Suspense>
            </SkipOnError>
            <button type="button" className="intro__skip" onClick={skip}>Skip</button>
        </div>
    );
}
