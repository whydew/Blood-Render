/** The cube from the first Blood Review, without the gradient. Review.cs draws the same one. */
export function Cube(props: React.ComponentProps<"svg">) {
  return (
    <svg viewBox="0 0 34 34" fill="none" aria-hidden {...props}>
      <rect width="34" height="34" rx="9" fill="#8b45e8" />
      <path
        d="M17 7l9 5v10l-9 5-9-5V12zM8 12l9 5 9-5M17 17v10"
        stroke="#fff"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  )
}
