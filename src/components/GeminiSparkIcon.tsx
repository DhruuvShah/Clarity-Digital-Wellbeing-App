import { cn } from '../lib/utils';

interface GeminiSparkIconProps {
  className?: string;
  size?: number;
}

export function GeminiSparkIcon({ className = 'w-6 h-6', size }: GeminiSparkIconProps) {
  const style = size ? { width: `${size}px`, height: `${size}px` } : undefined;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 512"
      className={cn('shrink-0', className)}
      style={style}
    >
      <defs>
        <linearGradient id="clarityPureGradReact" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#4285F4" />
          <stop offset="50%" stopColor="#9B51E0" />
          <stop offset="100%" stopColor="#34A853" />
        </linearGradient>
        <linearGradient id="clarityCorePureGradReact" x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#60A5FA" />
          <stop offset="50%" stopColor="#C084FC" />
          <stop offset="100%" stopColor="#4ADE80" />
        </linearGradient>
      </defs>
      
      <g fill="url(#clarityPureGradReact)">
        <path d="M 256 64 C 320 64, 376 104, 410 160 C 340 172, 282 218, 256 288 C 230 218, 172 172, 102 160 C 136 104, 192 64, 256 64 Z" />
        <path d="M 448 256 C 448 320, 408 376, 352 410 C 340 340, 294 282, 224 256 C 294 230, 340 174, 352 102 C 408 136, 448 192, 448 256 Z" />
        <path d="M 256 448 C 192 448, 136 408, 102 352 C 172 340, 230 294, 256 224 C 282 294, 340 340, 410 352 C 376 408, 320 448, 256 448 Z" />
        <path d="M 64 256 C 64 192, 104 136, 160 102 C 172 172, 218 230, 288 256 C 218 282, 172 340, 160 410 C 104 376, 64 320, 64 256 Z" />
      </g>

      <path
        d="M 256 128 C 256 192, 320 256, 384 256 C 320 256, 256 320, 256 384 C 256 320, 192 256, 128 256 C 192 256, 256 192, 256 128 Z"
        fill="url(#clarityCorePureGradReact)"
      />
    </svg>
  );
}
