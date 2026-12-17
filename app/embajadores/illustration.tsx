// Paisaje propio en dos tintas.
export function Illustration() {
  return (
    <svg
      viewBox="0 0 500 415"
      className="mx-auto w-full max-w-[490px]"
      aria-hidden="true"
      fill="none"
      stroke="var(--nq-night)"
      strokeWidth="3"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <defs>
        <clipPath id="valle">
          <rect x="28" y="62" width="442" height="322" rx="96" />
        </clipPath>
        <g id="pino" fill="var(--nq-night)">
          <path d="M0 0l-17 40h8l-16 33h13l-17 34h58L12 73h13L9 40h8Z" />
          <path d="M0 106v21" strokeWidth="6" />
        </g>
      </defs>
      <g clipPath="url(#valle)">
        <path fill="#e6fbfe" stroke="none" d="M0 0h500v420H0z" />
        <circle fill="var(--primary)" stroke="none" cx="172" cy="165" r="56" />
        <path fill="white" d="M0 201l98-63 107 89 89-72 40 31 57-62 120 98v170H0z" />
        <path d="M327 194l35-12 13-22 16 7 10-13 22 13" strokeWidth="2" />
        <path fill="#92ebf7" d="M0 199q99-20 216 65 118-79 292-66v200H0z" />
        <path fill="var(--primary)" d="M0 288q141-60 264-5 102-45 245-37v156H0z" />
        <use href="#pino" transform="translate(78 185) scale(.94)" />
        <use href="#pino" transform="translate(120 225) scale(.69)" />
        <use href="#pino" transform="translate(403 163) scale(1.15)" />
        <use href="#pino" transform="translate(449 210) scale(.9)" />
        <path fill="white" d="M-5 336q217-71 515-12v90H-5z" />
        <path fill="#b7f5ff" d="M260 298q-69 24 4 39t-98 74h118q119-54 15-77t-9-36" />
        <path fill="white" d="M152 303v-66l66-90 66 90v66z" />
        <path fill="#cffafe" d="M284 237h81v66h-81z" />
        <path fill="white" d="M307 188v-50h18v65" />
        <path fill="var(--nq-night)" d="M137 242l72-106h96l75 106h-96l-66-92-65 92z" />
        <path stroke="white" strokeWidth="1.7" d="M240 150l56 79m-36-79 56 79m-36-79 56 79" />
        <circle cx="218" cy="205" r="13" fill="var(--primary)" />
        <path fill="var(--primary)" d="M198 303v-56h40v56M300 258h48v26h-48z" />
        <path d="M324 258v26m-95-8v3M136 304h245M66 334h47m241 13h31m-286 9h29" />
      </g>
      <path d="M49 117C54 42 167 28 163 80s-83 7-6-34q60-32 162 26" strokeDasharray="5 9" />
      <g fill="white">
        <path d="M298 71L438 9l-43 109-40-34-18 19-1-27z" />
        <path fill="var(--primary)" d="M336 76L438 9l-83 75-18 19z" />
        <path d="M355 84l83-75" />
      </g>
      <path d="M49 117l-7-12m7 12 10-10M248 90v20m-10-10h20m-4-55v10m-5-5h10" />
    </svg>
  )
}
