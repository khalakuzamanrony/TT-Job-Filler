const PATHS = {
  'arrow-right': <path d="M4 12h15M13 6l6 6-6 6" />,
  'arrow-up-right': <path d="M7 17L17 7M8 7h9v9" />,
  check: <path d="M20 6L9 17l-5-5" />,
  'check-circle': (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8.5 12.2l2.4 2.4 4.7-4.9" />
    </>
  ),
  x: <path d="M18 6L6 18M6 6l12 12" />,
  'x-circle': (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9 9l6 6M15 9l-6 6" />
    </>
  ),
  shield: (
    <>
      <path d="M12 21.5s7.5-3.7 7.5-9.5V5.4L12 2.5 4.5 5.4V12c0 5.8 7.5 9.5 7.5 9.5z" />
      <path d="M8.7 11.8l2.2 2.2 4.4-4.6" />
    </>
  ),
  lock: (
    <>
      <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" />
      <path d="M8 10.5V7.8a4 4 0 018 0v2.7" />
    </>
  ),
  download: <path d="M12 3.5v11.5M7 10.5l5 5 5-5M5 20.5h14" />,
  sparkles: (
    <>
      <path d="M12 3l1.9 4.8L18.7 9.7l-4.8 1.9L12 16.4l-1.9-4.8L5.3 9.7l4.8-1.9L12 3z" />
      <path d="M18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2z" />
    </>
  ),
  layers: (
    <>
      <path d="M12 2.8l9 4.8-9 4.8-9-4.8 9-4.8z" />
      <path d="M3 12.2l9 4.8 9-4.8M3 16.9l9 4.8 9-4.8" />
    </>
  ),
  cursor: <path d="M4.3 3.5l6.4 16.8 2.5-6.8 6.9-2.3L4.3 3.5z" />,
  list: (
    <>
      <path d="M9 6.5h11M9 12h11M9 17.5h11" />
      <path d="M4.2 6.4l1.2 1.2 2.2-2.4M4.2 12l1.2 1.2 2.2-2.4M4.2 17.5l1.2 1.2 2.2-2.4" />
    </>
  ),
  refresh: (
    <>
      <path d="M20.5 12a8.5 8.5 0 11-2.9-6.4" />
      <path d="M20.5 3.5V9H15" />
    </>
  ),
  database: (
    <>
      <ellipse cx="12" cy="5.5" rx="8" ry="3.2" />
      <path d="M4 5.5v6c0 1.8 3.6 3.2 8 3.2s8-1.4 8-3.2v-6" />
      <path d="M4 11.5v6c0 1.8 3.6 3.2 8 3.2s8-1.4 8-3.2v-6" />
    </>
  ),
  'map-pin': (
    <>
      <path d="M20 10.2c0 5.3-8 11.3-8 11.3s-8-6-8-11.3a8 8 0 1116 0z" />
      <circle cx="12" cy="10" r="2.8" />
    </>
  ),
  monitor: (
    <>
      <rect x="2.8" y="3.8" width="18.4" height="12.4" rx="2.2" />
      <path d="M8.5 20.2h7M12 16.2v4" />
    </>
  ),
  smartphone: (
    <>
      <rect x="6.5" y="2.5" width="11" height="19" rx="2.6" />
      <path d="M10.5 5.5h3M11 18.5h2" />
    </>
  ),
  'chevron-down': <path d="M6 9l6 6 6-6" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="4.2" />
      <path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6" />
    </>
  ),
  moon: <path d="M20.5 14.3A8.6 8.6 0 019.7 3.5a8.6 8.6 0 1010.8 10.8z" />,
  external: <path d="M14 4h6v6M20 4l-9 9M18 13.5V19a1.5 1.5 0 01-1.5 1.5h-11A1.5 1.5 0 014 19V8a1.5 1.5 0 011.5-1.5H11" />,
  file: (
    <>
      <path d="M14 2.8H7.2A2.2 2.2 0 005 5v14a2.2 2.2 0 002.2 2.2h9.6A2.2 2.2 0 0019 19V7.8L14 2.8z" />
      <path d="M14 2.8V8h5M8.5 12.5h7M8.5 16h5" />
    </>
  ),
  'file-check': (
    <>
      <path d="M14 2.8H7.2A2.2 2.2 0 005 5v14a2.2 2.2 0 002.2 2.2h9.6A2.2 2.2 0 0019 19V7.8L14 2.8z" />
      <path d="M14 2.8V8h5M8.3 15.2l2.2 2.2 4.4-4.6" />
    </>
  ),
  zap: <path d="M13 2.5L4.5 13.6H11l-1 8 8.5-11.1H12l1-8z" />,
  rows: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2.2" />
      <path d="M3 9.3h18M3 14.7h18M8.5 9.3V20" />
    </>
  ),
  'cloud-off': (
    <>
      <path d="M6.5 18.5h11.2a4.3 4.3 0 001.3-8.4A6.2 6.2 0 009.8 6.6" />
      <path d="M6.2 8.1A5.2 5.2 0 004 13.2a4.3 4.3 0 002.5 5.3M3 3l18 18" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5.4l3.4 2" />
    </>
  ),
  heart: <path d="M12 20.3S3.8 15.4 3.8 9.4a4.6 4.6 0 018.2-2.8 4.6 4.6 0 018.2 2.8c0 6-8.2 10.9-8.2 10.9z" />,
  'shield-off': (
    <>
      <path d="M12 21.5s7.5-3.7 7.5-9.5V5.4L12 2.5 8.7 3.8M3 3l18 18" />
      <path d="M4.5 7.5V12c0 5.8 7.5 9.5 7.5 9.5a14 14 0 002.5-1.9" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3a15 15 0 010 18M12 3a15 15 0 000 18" />
    </>
  ),
};

const FILLED = {
  github:
    'M12 .5C5.73.5.5 5.73.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.53-1.34-1.3-1.7-1.3-1.7-1.06-.72.08-.71.08-.71 1.17.08 1.79 1.2 1.79 1.2 1.04 1.78 2.73 1.27 3.4.97.11-.75.41-1.27.74-1.56-2.55-.29-5.23-1.28-5.23-5.7 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 015.8 0c2.21-1.49 3.18-1.18 3.18-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.43-2.69 5.41-5.25 5.69.42.36.79 1.08.79 2.18 0 1.57-.01 2.84-.01 3.23 0 .31.21.67.8.56A10.52 10.52 0 0023.5 12C23.5 5.73 18.27.5 12 .5z',
};

export function Icon({ name, size = 20, className = '', strokeWidth = 1.8, ...rest }) {
  if (FILLED[name]) {
    return (
      <svg
        viewBox="0 0 24 24"
        width={size}
        height={size}
        className={`icon ${className}`}
        fill="currentColor"
        aria-hidden="true"
        focusable="false"
        {...rest}
      >
        <path d={FILLED[name]} />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={`icon ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {PATHS[name] || null}
    </svg>
  );
}
