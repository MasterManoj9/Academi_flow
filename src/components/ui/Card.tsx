import { cn } from '@/utils/cn';
import { HTMLAttributes, forwardRef, useRef, useEffect } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'gradient' | 'glass';
  hover?: boolean;
  /** Set to false to disable the interactive glow effect */
  glow?: boolean;
  /** Glow colour in "R, G, B" format. Defaults to maroon theme. */
  glowColor?: string;
}

export const Card = forwardRef<HTMLDivElement, CardProps>(({
  className,
  children,
  variant = 'default',
  hover = false,
  glow = true,
  glowColor = '139, 26, 26',
  style,
  ...props
}, ref) => {
  const innerRef = useRef<HTMLDivElement>(null);
  const resolvedRef = (ref as React.RefObject<HTMLDivElement>) || innerRef;

  // Attach mouse-tracking for glow effect
  useEffect(() => {
    if (!glow) return;
    const el = resolvedRef.current;
    if (!el) return;

    const onMove = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      el.style.setProperty('--glow-x', `${x}px`);
      el.style.setProperty('--glow-y', `${y}px`);
      el.style.setProperty('--glow-opacity', '1');
    };

    const onLeave = () => {
      el.style.setProperty('--glow-opacity', '0');
    };

    el.addEventListener('mousemove', onMove);
    el.addEventListener('mouseleave', onLeave);
    return () => {
      el.removeEventListener('mousemove', onMove);
      el.removeEventListener('mouseleave', onLeave);
    };
  }, [glow, resolvedRef]);

  const variants = {
    default: 'bg-white border border-gray-100',
    gradient: 'bg-gradient-to-br from-white to-gray-50 border border-gray-100',
    glass: 'glass',
  };

  // When glow is enabled, use glow-card class for the interactive effect
  if (glow) {
    return (
      <div
        ref={resolvedRef}
        className={cn(
          'glow-card shadow-sm',
          hover && 'cursor-pointer',
          className
        )}
        style={{
          '--glow-color': glowColor,
          '--glow-intensity': 0.5,
          '--glow-x': '50%',
          '--glow-y': '50%',
          '--glow-opacity': '0',
          ...style,
        } as React.CSSProperties}
        {...props}
      >
        {children}
      </div>
    );
  }

  // Fallback: no glow — original behaviour
  return (
    <div
      ref={resolvedRef}
      className={cn(
        'rounded-2xl shadow-sm',
        variants[variant],
        hover && 'card-hover cursor-pointer',
        className
      )}
      style={style}
      {...props}
    >
      {children}
    </div>
  );
});

Card.displayName = 'Card';

export const CardHeader = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(({
  className,
  children,
  ...props
}, ref) => {
  return (
    <div
      ref={ref}
      className={cn('px-6 py-4 border-b border-gray-100/80', className)}
      {...props}
    >
      {children}
    </div>
  );
});

CardHeader.displayName = 'CardHeader';

export const CardContent = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(({
  className,
  children,
  ...props
}, ref) => {
  return (
    <div
      ref={ref}
      className={cn('px-6 py-5', className)}
      {...props}
    >
      {children}
    </div>
  );
});

CardContent.displayName = 'CardContent';
