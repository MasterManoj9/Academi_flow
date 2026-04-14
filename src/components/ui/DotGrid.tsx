import { useEffect, useRef, useCallback } from 'react';

interface DotGridProps {
    dotSize?: number;
    gap?: number;
    baseColor?: string;
    activeColor?: string;
    proximity?: number;
    speedTrigger?: number;
    shockRadius?: number;
    shockStrength?: number;
    maxSpeed?: number;
    resistance?: number;
    returnDuration?: number;
}

interface Dot {
    x: number;
    y: number;
    ox: number;
    oy: number;
    vx: number;
    vy: number;
    color: string;
    size: number;
}

export default function DotGrid({
    dotSize = 5,
    gap = 15,
    baseColor = '#271E37',
    activeColor = '#5227FF',
    proximity = 120,
    speedTrigger = 100,
    shockRadius = 250,
    shockStrength = 5,
    maxSpeed = 5000,
    resistance = 750,
    returnDuration = 1.5,
}: DotGridProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const dotsRef = useRef<Dot[]>([]);
    const mouseRef = useRef({ x: -9999, y: -9999, px: -9999, py: -9999, speed: 0 });
    const rafRef = useRef<number>(0);
    const containerRef = useRef<HTMLDivElement>(null);

    const initDots = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const w = canvas.width;
        const h = canvas.height;
        const dots: Dot[] = [];
        const spacing = dotSize + gap;

        for (let x = spacing; x < w; x += spacing) {
            for (let y = spacing; y < h; y += spacing) {
                dots.push({
                    x, y,
                    ox: x, oy: y,
                    vx: 0, vy: 0,
                    color: baseColor,
                    size: dotSize,
                });
            }
        }
        dotsRef.current = dots;
    }, [dotSize, gap, baseColor]);

    const animate = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const { x: mx, y: my, speed } = mouseRef.current;
        const dots = dotsRef.current;
        const dt = 1 / 60;
        const returnK = 1 / returnDuration;

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        for (let i = 0; i < dots.length; i++) {
            const dot = dots[i];
            const dx = mx - dot.x;
            const dy = my - dot.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            // Proximity color
            if (dist < proximity) {
                const t = 1 - dist / proximity;
                dot.color = lerpColor(baseColor, activeColor, t);
                dot.size = dotSize + t * 3;
            } else {
                dot.color = baseColor;
                dot.size = dotSize;
            }

            // Shock wave effect on fast mouse movement
            if (speed > speedTrigger && dist < shockRadius) {
                const force = (1 - dist / shockRadius) * shockStrength * (speed / maxSpeed);
                const angle = Math.atan2(dot.y - my, dot.x - mx);
                dot.vx += Math.cos(angle) * force * 50;
                dot.vy += Math.sin(angle) * force * 50;
            }

            // Return to original position (spring)
            const restDx = dot.ox - dot.x;
            const restDy = dot.oy - dot.y;
            dot.vx += restDx * returnK * 8;
            dot.vy += restDy * returnK * 8;

            // Apply resistance (damping)
            const damp = Math.exp(-dt * (resistance / 100));
            dot.vx *= damp;
            dot.vy *= damp;

            // Update position
            dot.x += dot.vx * dt;
            dot.y += dot.vy * dt;

            // Draw dot
            ctx.beginPath();
            ctx.arc(dot.x, dot.y, dot.size / 2, 0, Math.PI * 2);
            ctx.fillStyle = dot.color;
            ctx.fill();
        }

        rafRef.current = requestAnimationFrame(animate);
    }, [baseColor, activeColor, proximity, dotSize, speedTrigger, shockRadius, shockStrength, maxSpeed, resistance, returnDuration]);

    useEffect(() => {
        const container = containerRef.current;
        const canvas = canvasRef.current;
        if (!container || !canvas) return;

        const resize = () => {
            const rect = container.getBoundingClientRect();
            canvas.width = rect.width;
            canvas.height = rect.height;
            initDots();
        };

        resize();
        const ro = new ResizeObserver(resize);
        ro.observe(container);

        const handleMove = (e: MouseEvent) => {
            const rect = canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const px = mouseRef.current.x;
            const py = mouseRef.current.y;
            const speed = Math.sqrt((x - px) ** 2 + (y - py) ** 2);
            mouseRef.current = { x, y, px, py, speed: Math.min(speed * 10, maxSpeed) };
        };

        const handleLeave = () => {
            mouseRef.current = { x: -9999, y: -9999, px: -9999, py: -9999, speed: 0 };
        };

        container.addEventListener('mousemove', handleMove);
        container.addEventListener('mouseleave', handleLeave);

        rafRef.current = requestAnimationFrame(animate);

        return () => {
            ro.disconnect();
            container.removeEventListener('mousemove', handleMove);
            container.removeEventListener('mouseleave', handleLeave);
            cancelAnimationFrame(rafRef.current);
        };
    }, [initDots, animate, maxSpeed]);

    return (
        <div ref={containerRef} style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
            <canvas ref={canvasRef} style={{ display: 'block', width: '100%', height: '100%' }} />
        </div>
    );
}

// Utility: lerp between two hex colors
function lerpColor(a: string, b: string, t: number): string {
    const ah = parseInt(a.replace('#', ''), 16);
    const bh = parseInt(b.replace('#', ''), 16);

    const ar = (ah >> 16) & 0xff, ag = (ah >> 8) & 0xff, ab = ah & 0xff;
    const br = (bh >> 16) & 0xff, bg = (bh >> 8) & 0xff, bb = bh & 0xff;

    const rr = Math.round(ar + (br - ar) * t);
    const rg = Math.round(ag + (bg - ag) * t);
    const rb = Math.round(ab + (bb - ab) * t);

    return `rgb(${rr},${rg},${rb})`;
}
