// Simple outlined controls and small, shaded game symbols, all at a 24-unit scale.
const marks = {
  back: <path d="m9 5 7 7-7 7" />,
  next: <path d="m15 5-7 7 7 7" />,
  close: <path d="m6 6 12 12M6 18 18 6" />,
  edit: <path d="M4 16 16 4q3-2 5 3L9 19l-6 2 1-5Zm10-10 5 5" />,
  people: (
    <>
      <circle cx="9" cy="7" r="4" />
      <path d="M2 20v-2a7 5 0 0 1 14 0v2ZM16 4q6 3 0 7m2 3q4 1 4 6" />
    </>
  ),
  eye: (
    <>
      <path d="M2 12Q12-3 22 12Q12 27 2 12Z" />
      <circle cx="12" cy="12" r="3.6" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M9 9a3.1 3.1 0 1 1 5 2.4Q12 13 12 14m0 3v.1" />
    </>
  ),
  copy: (
    <>
      <rect x="8" y="8" width="13" height="13" rx="3" />
      <path d="M15 5V4q0-2-2-2H5a3 3 0 0 0-3 3v8q0 2 2 2h1" />
    </>
  ),
  share: (
    <>
      <path d="M12 15V2m-4 4 4-4 4 4M7 10H5q-2 0-2 2v7q0 2 2 2h14q2 0 2-2v-7q0-2-2-2h-2" />
    </>
  ),
  play: <path fill="currentColor" d="M6 4a1 1 0 0 1 1.5-.8l13 8a1 1 0 0 1 0 1.6l-13 8A1 1 0 0 1 6 20Z" />,
  retry: <path d="M3 12a9 9 0 1 1 2.6 6.4M3 5v7h7" />,
  plus: <path d="M5 12h14M12 5v14" />,
  check: <path d="m4 12 5 5 11-11" />,
  phones: (
    <>
      <path d="M3 15v-4a9 9 0 0 1 18 0v4" />
      <rect x="2" y="11" width="5.5" height="9" rx="2" />
      <rect x="16.5" y="11" width="5.5" height="9" rx="2" />
    </>
  ),
  sound: (
    <>
      <path d="M3 9h4l5-5v16l-5-5H3Z" fill="currentColor" />
      <path d="M16 8q4 4 0 8m3-11q7 7 0 14" />
    </>
  ),
  mute: <path d="M3 9h4l5-5v16l-5-5H3ZM16 9l6 6m0-6-6 6" />,
  lock: (
    <>
      <rect x="4" y="10" width="16" height="12" rx="4" />
      <path d="M7 10V7a5 5 0 1 1 10 0v3m-5 5v2" />
    </>
  ),
  crown: (
    <g stroke="#ffcb4f" strokeWidth="1.4">
      <path fill="#ffb11e" d="m2 6 6 4 4-7 4 7 6-4-3 12H5Z" />
      <path fill="#fff2a8" stroke="none" d="m2 6 6 4 4-7 4 7 6-4-2 6-5 1-3-4-3 4-5-1Z" />
      <path fill="#5044da" stroke="#fff49f" d="m12 10 2.4 3.3-2.4 3.2-2.4-3.2Z" />
      <path d="M5 21h14" />
    </g>
  ),
  star: (
    <g stroke="#ffed8b" strokeWidth="1.25">
      <path
        fill="#ffad1d"
        d="m12 1.7 3.3 6.6 7.3 1-5.3 5.2 1.3 7.2L12 18.3l-6.6 3.4 1.3-7.2-5.3-5.2 7.3-1Z"
      />
      <path fill="#ffe85b" stroke="none" d="m12 2 3.3 6.3 7 1L12 12 5.5 21.3l1.2-6.8-5-5.1 7-1Z" />
    </g>
  ),
  trophy: (
    <g stroke="#fff2af" strokeWidth="1.35">
      <path d="M6 5H1.8Q2 13 9 13m9-8h4.2Q22 13 15 13M12 14v6" strokeWidth="2.1" stroke="#ffc346" />
      <path fill="#ffb32c" d="M5 3h14q0 12-7 12T5 3ZM7 21l2-2h6l2 2v1H7Z" />
      <path fill="#fff0a2" d="M8 5h3l-1 6Q8 9 8 5" stroke="none" />
    </g>
  ),
  book: (
    <g stroke="#fff6bc" strokeWidth="1.2">
      <path fill="#1a76db" d="M1 6h22v14l-8 .1q-3 3-6 0H1Z" />
      <path fill="#fff2cb" d="M3 4Q8 3 12 6q4-3 9-2v13q-5-1-9 2-4-3-9-2Z" />
      <path stroke="#f5ac60" d="M12 6v12M5.5 8 9 9m-3.5 2 3.5 1m6-3 3.5-1M15 12l3.5-1" />
      <path fill="#fa4977" d="M15 5v7l1.5-2 1.5 1V4Z" stroke="none" />
    </g>
  ),
  rocket: (
    <g strokeWidth="1.3">
      <path fill="#ffd13c" stroke="#ffed94" d="M6 15Q1 17 2 22q5 0 7-4Z" />
      <path fill="#fb426d" stroke="#ffd7cb" d="M3 12q0-5 8-5l6 6q0 8-5 8l-1-8Z" />
      <path fill="#e5f6ff" stroke="#fff" d="M6 13Q12 1 22 2q1 10-11 16Z" />
      <path fill="#ff517b" stroke="none" d="M15 3.4Q19 2 22 2q0 4-1.4 7Z" />
      <circle cx="14" cy="10" r="2.5" fill="#18d5fc" stroke="#3644bc" />
    </g>
  ),
  flag: (
    <g strokeWidth="1.35">
      <path d="M3 2 8 22" stroke="#542257" strokeWidth="2.5" />
      <path fill="#fff" stroke="#542257" d="M3.5 4c7-6 10 3 17-1l2 11c-6 4-10-5-16.5 1Z" />
      <path
        d="M5 4q2-1.5 4-1l.6 3.3q2 .2 4 1l-.6-3.4q2 .7 4 .8l.6 3.3q1.7.2 3.2-.9l.6 3.3q-1 1-3.2 1l-.6-3.4-4-.7.6 3.4 4 .7.5 3.2-4-.9-.5-3-4-.9.6 2.9q-3 0-4 1L6 10q2-1 4.2-.2l-.6-3.5q-2.1-.8-4 .8Z"
        fill="#422257"
        stroke="none"
      />
    </g>
  ),
}
export function Mark({ name, size = 22 }: { name: keyof typeof marks; size?: number }) {
  return (
    <svg
      className={'mark mark-' + name}
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
    >
      {marks[name]}
    </svg>
  )
}
