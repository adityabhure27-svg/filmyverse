const PATHS = {
  camera: 'M4 8h3l2-3h6l2 3h3v11H4z M12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  upload: 'M12 16V4 M7 9l5-5 5 5 M4 16v4h16v-4',
  back: 'M15 5l-7 7 7 7',
  close: 'M6 6l12 12 M18 6L6 18',
  switch: 'M4 9h13l-3-3 M20 15H7l3 3',
  undo: 'M9 7L4 12l5 5 M4 12h10a6 6 0 0 1 0 12',
  reset: 'M4 4v6h6 M5 15a8 8 0 1 0 2-8.5L4 10',
  flip: 'M12 3v18 M8 7L3 12l5 5z M16 7l5 5-5 5z',
  rotL: 'M7 5H3v4 M3.5 8.5A9 9 0 1 1 6 18',
  rotR: 'M17 5h4v4 M20.5 8.5A9 9 0 1 0 18 18',
  plus: 'M12 5v14 M5 12h14',
  minus: 'M5 12h14',
  up: 'M12 19V5 M6 11l6-6 6 6',
  down: 'M12 5v14 M6 13l6 6 6-6',
  trash: 'M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13',
  download: 'M12 4v12 M7 11l5 5 5-5 M4 20h16',
  share: 'M12 15V3 M7 8l5-5 5 5 M5 12v8h14v-8',
  image: 'M4 5h16v14H4z M4 16l5-5 4 4 3-3 4 4 M15 9.5a1.5 1.5 0 1 0 0-.01',
  star: 'M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z',
  check: 'M5 12l5 5 9-10',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z M20 20l-4-4',
  lock: 'M6 11h12v9H6z M8 11V8a4 4 0 0 1 8 0v3',
  resize: 'M14 20h6v-6 M10 4H4v6 M20 20L4 4',
  rotate: 'M20 12a8 8 0 1 1-3-6.2 M20 4v5h-5',
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, label }: { name: IconName; label?: string }) {
  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={label ? undefined : true}
      role={label ? 'img' : undefined}
      aria-label={label}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
