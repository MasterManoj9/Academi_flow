import { useEffect, useRef } from 'react';

/**
 * SpotlightCursor — a subtle radial glow that follows the mouse pointer,
 * giving the dashboard a premium "spotlight" feel.
 */
export default function SpotlightCursor() {
    const spotRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const el = spotRef.current;
        if (!el) return;

        const onMove = (e: MouseEvent) => {
            el.style.setProperty('--spot-x', `${e.clientX}px`);
            el.style.setProperty('--spot-y', `${e.clientY}px`);
            el.style.opacity = '1';
        };

        const onLeave = () => {
            el.style.opacity = '0';
        };

        window.addEventListener('mousemove', onMove);
        document.addEventListener('mouseleave', onLeave);

        return () => {
            window.removeEventListener('mousemove', onMove);
            document.removeEventListener('mouseleave', onLeave);
        };
    }, []);

    return (
        <div
            ref={spotRef}
            className="spotlight-cursor"
            style={{
                position: 'fixed',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                pointerEvents: 'none',
                zIndex: 0,
                opacity: 0,
                transition: 'opacity 0.3s ease',
                background:
                    'radial-gradient(600px circle at var(--spot-x, -999px) var(--spot-y, -999px), rgba(139,26,26,0.06), transparent 40%)',
            }}
        />
    );
}
