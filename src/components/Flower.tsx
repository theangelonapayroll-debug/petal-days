import React, { useId } from 'react';
import { FlowerType } from '../types';

interface FlowerProps {
  type: FlowerType;
  color: string;
  size?: number;
  withStem?: boolean;
  stemHeight?: number;
  animate?: boolean;
  sway?: boolean;
}

export const Flower: React.FC<FlowerProps> = ({
  type,
  color,
  size = 56,
  withStem = false,
  stemHeight = 96,
  animate = false,
  sway = false
}) => {
  const uid = useId().replace(/:/g, '');
  const gradId = `fg-${uid}`;
  const shadowId = `fs-${uid}`;

  const renderHead = () => {
    switch (type) {
      case 'cosmos':
        return (
          <g>
            {[0, 60, 120, 180, 240, 300].map((rot) => (
              <ellipse
                key={rot}
                cx="32"
                cy="16"
                rx="8.5"
                ry="13"
                fill={`url(#${gradId})`}
                transform={`rotate(${rot} 32 32)`}
              />
            ))}
            <circle cx="32" cy="32" r="7" fill="#F2B830" />
            <circle cx="30" cy="30" r="2.5" fill="#FFE082" opacity="0.8" />
          </g>
        );
      case 'bellflower':
      case 'bluebell':
        return (
          <g>
            <path
              d="M32 12 C20 12 18 28 14 40 C19 37 22 42 26 39 C29 43 35 43 38 39 C42 42 45 37 50 40 C46 28 44 12 32 12 Z"
              fill={`url(#${gradId})`}
            />
            <ellipse cx="32" cy="18" rx="6" ry="4" fill="#FFFFFF" opacity="0.28" />
          </g>
        );
      case 'lily':
        return (
          <g>
            {[0, 60, 120, 180, 240, 300].map((rot) => (
              <path
                key={rot}
                d="M32 32 C26 22 27 12 32 7 C37 12 38 22 32 32 Z"
                fill={`url(#${gradId})`}
                transform={`rotate(${rot} 32 32)`}
              />
            ))}
            <circle cx="32" cy="32" r="4.5" fill="#F7D560" />
          </g>
        );
      case 'rose':
      case 'peony':
      case 'camellia':
        return (
          <g>
            {[0, 51, 102, 153, 204, 255, 306].map((rot) => (
              <circle
                key={rot}
                cx="32"
                cy="19"
                r="10"
                fill={`url(#${gradId})`}
                transform={`rotate(${rot} 32 32)`}
              />
            ))}
            <circle cx="32" cy="32" r="11" fill={color} opacity="0.95" />
            <path
              d="M27 31 C27 26 37 26 37 32 C37 37 29 38 27 34"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.55"
            />
          </g>
        );
      case 'tulip':
      case 'lavender':
        return (
          <g>
            <path
              d="M18 32 C18 18 24 12 24 12 L32 22 L40 12 C40 12 46 18 46 32 C46 42 40 46 32 46 C24 46 18 42 18 32 Z"
              fill={`url(#${gradId})`}
            />
            <path
              d="M32 10 C28 18 25 28 28 45 C31 46 33 46 36 45 C39 28 36 18 32 10 Z"
              fill="#FFFFFF"
              opacity="0.22"
            />
          </g>
        );
      case 'poppy':
        return (
          <g>
            {[0, 90, 180, 270].map((rot) => (
              <circle
                key={rot}
                cx="32"
                cy="20"
                r="13"
                fill={`url(#${gradId})`}
                transform={`rotate(${rot} 32 32)`}
              />
            ))}
            <circle cx="32" cy="32" r="7.5" fill="#3B2B27" />
            <circle cx="30" cy="30" r="2" fill="#6E5A54" opacity="0.6" />
          </g>
        );
      case 'sunflower':
      case 'daisy':
      default:
        return (
          <g>
            {[0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map((rot) => (
              <ellipse
                key={rot}
                cx="32"
                cy="14"
                rx="4.8"
                ry="12"
                fill={`url(#${gradId})`}
                transform={`rotate(${rot} 32 32)`}
              />
            ))}
            <circle cx="32" cy="32" r="8" fill={type === 'sunflower' ? '#704426' : '#F4C44E'} />
          </g>
        );
    }
  };

  if (!withStem) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" style={{ overflow: 'visible' }}>
        <defs>
          <radialGradient id={gradId} cx="35%" cy="30%" r="75%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.65" />
            <stop offset="45%" stopColor={color} />
            <stop offset="100%" stopColor={color} stopOpacity="0.88" />
          </radialGradient>
          <filter id={shadowId} x="-25%" y="-25%" width="150%" height="150%">
            <feDropShadow dx="0" dy="3" stdDeviation="2.2" floodColor="#4A3B30" floodOpacity="0.22" />
          </filter>
        </defs>
        <g filter={`url(#${shadowId})`}>{renderHead()}</g>
      </svg>
    );
  }

  const totalHeight = stemHeight + 52;
  return (
    <svg
      width={size}
      height={totalHeight}
      viewBox={`0 0 64 ${totalHeight}`}
      className={sway ? 'sway-animate' : undefined}
      style={{ overflow: 'visible', display: 'block' }}
    >
      <defs>
        <radialGradient id={gradId} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.65" />
          <stop offset="45%" stopColor={color} />
          <stop offset="100%" stopColor={color} stopOpacity="0.9" />
        </radialGradient>
        <filter id={shadowId} x="-25%" y="-25%" width="150%" height="150%">
          <feDropShadow dx="0" dy="4" stdDeviation="2.5" floodColor="#4A3B30" floodOpacity="0.2" />
        </filter>
      </defs>

      <rect
        x="29.5"
        y="36"
        width="5"
        height={stemHeight + 16}
        rx="2.5"
        fill="#5E8C54"
        className={animate ? 'stem-animate' : undefined}
      />

      <g
        transform="translate(0, 4)"
        filter={`url(#${shadowId})`}
        className={animate ? 'bloom-animate' : undefined}
      >
        {renderHead()}
      </g>
    </svg>
  );
};
