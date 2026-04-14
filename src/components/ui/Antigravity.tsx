import { useEffect, useRef } from 'react';

interface AntigravityProps {
    count?: number;
    particleSize?: number;
    color?: string;
    particleShape?: 'circle' | 'capsule' | 'square';
}

interface Particle {
    x: number;
    y: number;
    ox: number;
    oy: number;
    vx: number;
    vy: number;
    size: number;
    depth: number;
    angle: number;
    rotSpeed: number;
    phase: number;
}

export default function Antigravity({
    count = 1500,
    particleSize = 4,
    color = '#ffffff',
    particleShape = 'capsule',
}: AntigravityProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const particlesRef = useRef<Particle[]>([]);
    const mouseRef = useRef({ x: -9999, y: -9999 });
    const rafRef = useRef(0);

    useEffect(() => {
        const container = containerRef.current;
        const canvas = canvasRef.current;
        if (!container || !canvas) return;

        const ctx = canvas.getContext('2d')!;
        let w = 0, h = 0;

        const REPEL_RADIUS = 180;     // how far the mouse repels
        const REPEL_STRENGTH = 25;    // how strongly particles are pushed
        const RETURN_SPEED = 0.04;    // how fast particles drift back to origin
        const DAMPING = 0.88;         // velocity damping per frame

        function createParticles() {
            const particles: Particle[] = [];
            for (let i = 0; i < count; i++) {
                const x = Math.random() * w;
                const y = Math.random() * h;
                const depth = 0.4 + Math.random() * 0.6;
                particles.push({
                    x, y, ox: x, oy: y,
                    vx: 0, vy: 0,
                    size: particleSize * (0.4 + Math.random() * 1.2) * depth,
                    depth,
                    angle: Math.random() * Math.PI * 2,
                    rotSpeed: (Math.random() - 0.5) * 0.01,
                    phase: Math.random() * Math.PI * 2,
                });
            }
            particlesRef.current = particles;
        }

        function resize() {
            const rect = container!.getBoundingClientRect();
            w = rect.width;
            h = rect.height;
            canvas!.width = w;
            canvas!.height = h;
            createParticles();
        }

        function drawCapsule(ctx: CanvasRenderingContext2D, sz: number) {
            const cw = sz * 2.8;
            const ch = sz;
            const r = ch / 2;
            ctx.beginPath();
            ctx.moveTo(-cw / 2 + r, -ch / 2);
            ctx.lineTo(cw / 2 - r, -ch / 2);
            ctx.arc(cw / 2 - r, 0, r, -Math.PI / 2, Math.PI / 2);
            ctx.lineTo(-cw / 2 + r, ch / 2);
            ctx.arc(-cw / 2 + r, 0, r, Math.PI / 2, -Math.PI / 2);
            ctx.closePath();
        }

        let time = 0;

        function animate() {
            time += 0.016;
            ctx.clearRect(0, 0, w, h);

            const mx = mouseRef.current.x;
            const my = mouseRef.current.y;

            const particles = particlesRef.current;

            for (let i = 0; i < particles.length; i++) {
                const p = particles[i];

                // 1) Mouse repulsion — THE KEY EFFECT
                const dx = p.x - mx;
                const dy = p.y - my;
                const distSq = dx * dx + dy * dy;
                const dist = Math.sqrt(distSq);

                if (dist < REPEL_RADIUS && dist > 0.1) {
                    // Strong exponential falloff repulsion
                    const factor = (1 - dist / REPEL_RADIUS);
                    const force = factor * factor * REPEL_STRENGTH;
                    p.vx += (dx / dist) * force;
                    p.vy += (dy / dist) * force;
                }

                // 2) Spring back to original position
                p.vx += (p.ox - p.x) * RETURN_SPEED;
                p.vy += (p.oy - p.y) * RETURN_SPEED;

                // 3) Gentle floating wave
                p.vx += Math.sin(time * 0.3 + p.phase) * 0.02;
                p.vy += Math.cos(time * 0.25 + p.phase * 1.3) * 0.02;

                // 4) Damping
                p.vx *= DAMPING;
                p.vy *= DAMPING;

                // 5) Update position
                p.x += p.vx;
                p.y += p.vy;
                p.angle += p.rotSpeed;

                // 6) Glow intensity based on proximity to cursor
                let alpha = 0.55 * p.depth;
                if (dist < REPEL_RADIUS * 2) {
                    const glow = 1 - dist / (REPEL_RADIUS * 2);
                    alpha = (0.55 + glow * 0.45) * p.depth;
                }

                // 7) Draw
                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate(p.angle);
                ctx.globalAlpha = alpha;
                ctx.fillStyle = color;

                if (particleShape === 'capsule') {
                    drawCapsule(ctx, p.size);
                    ctx.fill();
                } else if (particleShape === 'square') {
                    ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
                } else {
                    ctx.beginPath();
                    ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
                    ctx.fill();
                }

                ctx.restore();
            }

            ctx.globalAlpha = 1;

            rafRef.current = requestAnimationFrame(animate);
        }

        resize();
        const ro = new ResizeObserver(resize);
        ro.observe(container);

        const onMove = (e: MouseEvent) => {
            const rect = canvas!.getBoundingClientRect();
            mouseRef.current.x = e.clientX - rect.left;
            mouseRef.current.y = e.clientY - rect.top;
        };
        const onLeave = () => {
            mouseRef.current.x = -9999;
            mouseRef.current.y = -9999;
        };

        window.addEventListener('mousemove', onMove);
        container.addEventListener('mouseleave', onLeave);
        rafRef.current = requestAnimationFrame(animate);

        return () => {
            ro.disconnect();
            window.removeEventListener('mousemove', onMove);
            container.removeEventListener('mouseleave', onLeave);
            cancelAnimationFrame(rafRef.current);
        };
    }, [count, particleSize, color, particleShape]);

    return (
        <div ref={containerRef} style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
            <canvas ref={canvasRef} style={{ display: 'block', width: '100%', height: '100%' }} />
        </div>
    );
}
