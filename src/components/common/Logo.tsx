export function Logo() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <rect width="32" height="32" rx="8" fill="var(--logo-bg)" />
      <rect x="6" y="7" width="12" height="4.5" rx="2" fill="var(--logo-fg)" />
      <rect x="6" y="13.75" width="20" height="4.5" rx="2" fill="var(--accent)" />
      <rect x="6" y="20.5" width="15" height="4.5" rx="2" fill="var(--b)" />
    </svg>
  );
}
