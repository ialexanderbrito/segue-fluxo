import React from 'react';
import { KoiSvg } from './FishToken';

interface SwimmingFish {
  id: string;
  top: string;
  sizeClass: string;
  direction: 'right' | 'left';
  duration: string;
  delay: string;
  opacity: string;
}

const KOI_SCHOOL: SwimmingFish[] = [
  {
    id: 'koi-1',
    top: '8%',
    sizeClass: 'w-24 sm:w-32',
    direction: 'right',
    duration: '26s',
    delay: '-4s',
    opacity: 'opacity-85',
  },
  {
    id: 'koi-2',
    top: '18%',
    sizeClass: 'w-14 sm:w-20',
    direction: 'left',
    duration: '32s',
    delay: '-14s',
    opacity: 'opacity-65',
  },
  {
    id: 'koi-3',
    top: '34%',
    sizeClass: 'w-16 sm:w-22',
    direction: 'right',
    duration: '29s',
    delay: '-19s',
    opacity: 'opacity-55',
  },
  {
    id: 'koi-4',
    top: '56%',
    sizeClass: 'w-20 sm:w-28',
    direction: 'left',
    duration: '24s',
    delay: '-7s',
    opacity: 'opacity-75',
  },
  {
    id: 'koi-5',
    top: '72%',
    sizeClass: 'w-28 sm:w-36',
    direction: 'right',
    duration: '22s',
    delay: '-11s',
    opacity: 'opacity-90',
  },
  {
    id: 'koi-6',
    top: '84%',
    sizeClass: 'w-16 sm:w-24',
    direction: 'left',
    duration: '30s',
    delay: '-22s',
    opacity: 'opacity-70',
  },
  {
    id: 'koi-7',
    top: '44%',
    sizeClass: 'w-12 sm:w-16',
    direction: 'right',
    duration: '36s',
    delay: '-28s',
    opacity: 'opacity-45',
  },
  {
    id: 'koi-8',
    top: '13%',
    sizeClass: 'w-16 sm:w-24',
    direction: 'left',
    duration: '27s',
    delay: '-2s',
    opacity: 'opacity-70',
  },
  {
    id: 'koi-9',
    top: '26%',
    sizeClass: 'w-22 sm:w-28',
    direction: 'right',
    duration: '23s',
    delay: '-15s',
    opacity: 'opacity-80',
  },
  {
    id: 'koi-10',
    top: '39%',
    sizeClass: 'w-14 sm:w-20',
    direction: 'left',
    duration: '34s',
    delay: '-9s',
    opacity: 'opacity-60',
  },
  {
    id: 'koi-11',
    top: '50%',
    sizeClass: 'w-24 sm:w-32',
    direction: 'right',
    duration: '25s',
    delay: '-21s',
    opacity: 'opacity-85',
  },
  {
    id: 'koi-12',
    top: '63%',
    sizeClass: 'w-14 sm:w-18',
    direction: 'left',
    duration: '31s',
    delay: '-17s',
    opacity: 'opacity-55',
  },
  {
    id: 'koi-13',
    top: '78%',
    sizeClass: 'w-18 sm:w-26',
    direction: 'right',
    duration: '28s',
    delay: '-6s',
    opacity: 'opacity-75',
  },
  {
    id: 'koi-14',
    top: '91%',
    sizeClass: 'w-20 sm:w-28',
    direction: 'left',
    duration: '21s',
    delay: '-13s',
    opacity: 'opacity-85',
  },
];

interface OceanBackgroundProps {
  reducedMotion?: boolean;
}

export const OceanBackground: React.FC<OceanBackgroundProps> = React.memo(
  ({ reducedMotion = false }) => {
    const visibleFish = reducedMotion ? KOI_SCHOOL.slice(0, 5) : KOI_SCHOOL;
    return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 overflow-hidden bg-gradient-to-br from-[#7CE3F8] via-[#4FD1F5] to-[#19B5E8]"
    >
      {/* Top-left deep ocean waves */}
      <svg
        className="absolute -top-10 -left-10 w-[85vw] max-w-[820px] opacity-95 pointer-events-none"
        viewBox="0 0 600 400"
        fill="none"
      >
        <path
          d="M0 0H520C440 70 360 55 290 120C220 185 160 170 95 250C45 310 20 340 0 380V0Z"
          fill="#19B5E8"
        />
        <path
          d="M0 0H420C350 55 270 50 215 110C160 170 110 155 60 225C25 275 10 300 0 325V0Z"
          fill="#0066CC"
        />
        <path
          d="M0 0H300C240 45 180 50 135 95C90 140 55 140 20 195L0 225V0Z"
          fill="#002B80"
        />
      </svg>

      {/* Bottom-right deep ocean waves */}
      <svg
        className="absolute -bottom-12 -right-12 w-[85vw] max-w-[860px] opacity-95 pointer-events-none"
        viewBox="0 0 600 400"
        fill="none"
      >
        <path
          d="M600 400H80C160 330 240 345 310 280C380 215 440 230 505 150C555 90 580 60 600 20V400Z"
          fill="#19B5E8"
        />
        <path
          d="M600 400H180C250 345 330 350 385 290C440 230 490 245 540 175C575 125 590 100 600 75V400Z"
          fill="#0066CC"
        />
        <path
          d="M600 400H300C360 355 420 350 465 305C510 260 545 260 580 205L600 175V400Z"
          fill="#002B80"
        />
      </svg>

      {/* Swimming school of orange koi fish */}
      {visibleFish.map((fish) => (
        <div
          key={fish.id}
          className={`absolute left-0 pointer-events-none will-change-transform ${fish.sizeClass} ${fish.opacity} ${
            fish.direction === 'right' ? 'animate-swim-right' : 'animate-swim-left'
          }`}
          style={{
            top: fish.top,
            animationDuration: fish.duration,
            animationDelay: fish.delay,
          }}
        >
          <KoiSvg className="w-full h-auto drop-shadow-md" />
        </div>
      ))}

      {/* Rising bubbles */}
      <div
        className="absolute top-[22%] left-[26%] w-4 h-4 rounded-full border-2 border-white/60 animate-bubble"
        style={{ animationDuration: '5.5s' }}
      />
      <div
        className="absolute top-[16%] left-[30%] w-2 h-2 rounded-full bg-white/55 animate-bubble"
        style={{ animationDuration: '4.2s', animationDelay: '1.2s' }}
      />
      <div
        className="absolute bottom-[28%] right-[22%] w-5 h-5 rounded-full border-2 border-white/55 animate-bubble"
        style={{ animationDuration: '6.4s', animationDelay: '0.8s' }}
      />
      <div
        className="absolute bottom-[34%] right-[18%] w-2.5 h-2.5 rounded-full border-2 border-white/50 animate-bubble"
        style={{ animationDuration: '4.8s', animationDelay: '2.1s' }}
      />
      <div
        className="absolute top-[64%] left-[10%] w-3.5 h-3.5 rounded-full border-2 border-white/55 animate-bubble"
        style={{ animationDuration: '5.8s', animationDelay: '1.5s' }}
      />
    </div>
    );
  }
);

OceanBackground.displayName = 'OceanBackground';
