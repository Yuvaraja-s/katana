/**
 * A samurai in silhouette, facing +x, feet at the origin, about 330 units tall.
 * The scene rotates `${id}-arm` around the shoulder and `${id}-sword` around
 * the hands by writing their transform attributes.
 */
export default function Figure({ id, hat = false, topknot = false, sheathed = true, drawn = false }) {
  return (
    <g data-part={`${id}-body`} fill="#000" color="#000">
      {/* hakama */}
      <path d="M-62 0 L62 0 L48 -46 L31 -150 L-31 -150 L-50 -46 Z" />
      {/* kimono */}
      <path d="M-33 -150 L-45 -238 Q-42 -258 -19 -263 L19 -263 Q42 -258 45 -238 L33 -150 Z" />
      <path d="M-7 -282 L7 -282 L8 -258 L-8 -258 Z" />
      <circle cx="3" cy="-297" r="17" />
      {topknot && <ellipse cx="-8" cy="-317" rx="8" ry="5" />}
      {hat && <path d="M-82 -287 L2 -331 L86 -287 Q2 -277 -82 -287 Z" />}
      {/* saya, worn at the left hip and angled back */}
      <path d="M8 -166 L-122 -126 L-124 -133 L6 -175 Z" />
      {sheathed && <path d="M10 -171 L60 -189 L62 -182 L12 -165 Z" />}

      <g transform="translate(26 -246)">
        <g data-part={`${id}-arm`}>
          <path d="M-15 -6 L15 -6 L21 64 L-17 70 Z" />
          <path d="M0 0 L0 95" stroke="currentColor" strokeWidth="13" strokeLinecap="round" />
          {drawn && (
            <g transform="translate(0 95)">
              <g data-part={`${id}-sword`}>
                <rect x="-3.5" y="-28" width="7" height="36" />
                <ellipse cx="0" cy="9" rx="10" ry="3" />
                <path d="M-2.6 12 L2.6 12 Q9 112 0 210 Q-1.6 112 -2.6 12 Z" />
                <path
                  data-part={`${id}-glint`}
                  d="M1.4 18 Q7.4 112 0 204"
                  fill="none"
                  stroke="#f3eee6"
                  strokeWidth="1.4"
                  opacity="0"
                />
              </g>
            </g>
          )}
        </g>
      </g>
    </g>
  )
}
