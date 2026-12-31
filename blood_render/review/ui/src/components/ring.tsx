/** The app's mark: a ring drawn by hand. Red always means something the reviewer added. */
export function Ring(props: React.ComponentProps<"svg">) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="4"
      strokeLinecap="round"
      aria-hidden
      {...props}
    >
      <path d="M20.5 5.5C12 3 4.5 8.5 4.5 16.5C4.5 23.5 10 28 16.5 27.5C23.5 27 28 21.5 27.5 15C27 8.5 21 4.5 13 6.5" />
    </svg>
  )
}
