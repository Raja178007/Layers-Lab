const icons = {
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
    </>
  ),
  moon: (
    <>
      <path d="M21 14A9.2 9.2 0 0 1 10 3a9.2 9.2 0 1 0 11 11Z" />
    </>
  ),
  pin: (
    <>
      <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </>
  ),
  arrow: (
    <>
      <path d="M4 12h16m-7-7 7 7-7 7" />
    </>
  ),
  payment: (
    <>
      <rect x="2" y="5" width="20" height="14" rx="3" />
      <path d="M2 10h20M6 15h4" />
    </>
  ),
  truck: (
    <>
      <path d="M3 17H2V5h12v12H8m6-9h4l4 5v4h-1m-7 0h2" />
      <circle cx="5.5" cy="17" r="2.5" />
      <circle cx="18.5" cy="17" r="2.5" />
    </>
  ),
  exchange: (
    <>
      <path d="M3 10a9 9 0 0 1 16-4l2 3m0-5v5h-5m5 5a9 9 0 0 1-16 4l-2-3m0 5v-5h5" />
    </>
  ),
  instagram: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17" cy="7" r=".5" />
    </>
  ),
  whatsapp: (
    <>
      <path d="M3 21l1.4-4.6a9.4 9.4 0 1 1 3.5 3.5Z" />
      <path
        fill="currentColor"
        stroke="none"
        d="M8 7q-2 2 0 5t5 4q3 1 4-2l-3-1.6-1.2 1.3q-2.3-1.1-3.2-3.2L11 9 9.6 6.7Z"
      />
    </>
  ),
};
export function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24">
      {icons[name]}
    </svg>
  );
}
