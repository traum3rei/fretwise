export const colors = [
  "#c1f775",
  "#bca4ff",
  "#ffaf79",
  "#7cdbda",
  "#f293af",
  "#8bb7ff",
];
export function Guitar() {
  const body =
    "M -82 -106 C -24 -114 16 -75 67 -79 C 119 -84 142 -113 229 -97 Q 269 -87 230 -72 L 183 -62 Q 142 -54 144 -29 L 155 26 C 143 58 175 66 199 67 Q 235 74 203 89 C 137 121 98 68 42 100 C -20 137 -84 134 -127 101 C -176 62 -169 -20 -144 -66 Q -125 -98 -82 -106Z";
  return (
    <svg className="guitar" viewBox="0 0 640 280" aria-hidden="true">
      <defs>
        <pattern id="grid" width="17" height="17" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r=".9" fill="#dbffac" opacity=".23" />
        </pattern>
        <linearGradient id="paint" x2=".28" y2="1">
          <stop stopColor="#ebffc2" />
          <stop offset=".35" stopColor="#c6f77f" />
          <stop offset=".9" stopColor="#97cc47" />
          <stop offset="1" stopColor="#69902b" />
        </linearGradient>
        <linearGradient id="steel" x2="0" y2="1">
          <stop stopColor="#fafbea" />
          <stop offset=".3" stopColor="#686e66" />
          <stop offset=".6" stopColor="#d2d7cf" />
          <stop offset="1" stopColor="#353b35" />
        </linearGradient>
      </defs>
      <path fill="url(#grid)" d="M25 0H650V310H25Z" />
      {Array.from({ length: 15 }, (_, i) => (
        <ellipse
          key={i}
          cx="346"
          cy="142"
          rx={206 + i * 12}
          ry={60 + i * 10}
          transform="rotate(-25 346 142)"
          stroke="#baf479"
          opacity={0.35 - i * 0.016}
          fill="none"
          strokeWidth=".85"
        />
      ))}
      <g transform="translate(219 202) rotate(-26) scale(1.13)">
        <path d={body} fill="#101708" transform="translate(-6 15)" />
        <path
          d={body}
          fill="#57762c"
          transform="translate(-2 6)"
          stroke="#253519"
          strokeWidth="3"
        />
        <path d={body} fill="url(#paint)" stroke="#efffc0" strokeWidth="2" />
        <path
          d="M-145 -55Q-114 -100 -68 -99L-110 -79Q-146 -45 -158 -6Z"
          fill="#fff"
          opacity=".35"
        />
        <path
          d="M-16 -57Q-40 -83 18 -68 Q80 -58 141 -70Q178 -78 148 -61 Q119 -48 139 18L171 68 Q171 77 156 72L102 57Q59 48 9 84 Q-27 101 -12 61L-3 28Z"
          fill="#222724"
          stroke="#f4ffe4"
          strokeWidth="2"
        />
        <path
          d="M-16 -57Q-40 -83 18 -68 Q80 -58 141 -70Q178 -78 148 -61 Q119 -48 139 18L171 68 Q171 77 156 72L102 57Q59 48 9 84 Q-27 101 -12 61L-3 28Z"
          stroke="#161a16"
          strokeWidth="1"
          fill="none"
        />
        <path
          d="M107 -26L640 -16V16L107 26Z"
          stroke="#d3ac74"
          strokeWidth="4"
          fill="#332920"
        />
        {Array.from({ length: 19 }, (_, i) => {
          const x = 110 + 170 * (1.05946 ** i - 1),
            h = 26 - (x - 110) * 0.019;
          return (
            <g key={i}>
              <path
                stroke="url(#steel)"
                strokeWidth="2.3"
                d={`M${x} ${-h}l.1 ${2 * h}`}
              />
              {[0, 3, 5, 7, 9, 12, 15, 17].includes(i) &&
                (i === 0 || i === 12 ? [-11, 11] : [0]).map((y) => (
                  <circle
                    key={y}
                    cx={x + 6 + i * 0.55}
                    cy={y}
                    r="3.3"
                    fill="#e1dec5"
                  />
                ))}
            </g>
          );
        })}
        {[-36, 9, 69].map((x, i) => (
          <g key={x} transform={"translate(" + x + " 0)"}>
            <rect
              x="-3"
              y="-35"
              width="32"
              height="70"
              rx="5"
              fill="#101211"
              stroke="#777f72"
            />
            {[0, 1].map((k) => (
              <rect
                key={k}
                x={k * 13}
                y="-30"
                width="12"
                height="60"
                rx="4"
                fill={i ? "#303431" : "url(#steel)"}
                stroke="#080b09"
              />
            ))}
            {Array.from({ length: 6 }, (_, j) => (
              <g key={j}>
                <circle cx="6" cy={j * 9 - 22.5} r="2.5" fill="url(#steel)" />
                <circle
                  cx="19"
                  cy={j * 9 - 22.5}
                  r="2.4"
                  fill={i ? "#101310" : "#bcbdb3"}
                />
              </g>
            ))}
          </g>
        ))}
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <path
            key={i}
            d={`M-33 ${i * 9 - 22.5}L630 ${i * 5 - 12.5}`}
            stroke="#f6edd6"
            strokeWidth={1.2 - i * 0.13}
          />
        ))}
        {[
          [16, 63],
          [60, 47],
        ].map(([x, y]) => (
          <g key={x}>
            <circle cx={x - 1} cy={y + 2} r="12" fill="#080b09" />
            <circle cx={x} cy={y} r="10" fill="url(#steel)" />
            <circle cx={x} cy={y} r="8" fill="#191c19" />
            <path stroke="white" d={`M${x} ${y - 4}v-4`} />
          </g>
        ))}
        {[
          [-19, -61],
          [32, -56],
          [99, -54],
          [148, 58],
          [-3, 78],
          [89, 43],
        ].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="2" fill="url(#steel)" />
        ))}
        <path
          d="M-133 24Q-129 87 -68 105"
          stroke="#edfdbf"
          strokeWidth="2"
          fill="none"
        />
      </g>
    </svg>
  );
}
export function Art({ i }: { i: number }) {
  const c = colors[i % 6],
    n = Array.from({ length: 12 }, (_, k) => k);
  return (
    <svg
      viewBox="0 0 116 84"
      className="art"
      style={{ color: c }}
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
    >
      {i % 6 === 0 ? (
        <g transform="translate(15 32) skewY(-16)">
          {[0, 1, 2, 3, 4, 5].map((y) => (
            <path key={y} d={"M0 " + y * 9 + "h87"} opacity=".65" />
          ))}
          {[0, 1, 2, 3, 4].map((x) => (
            <path key={x} d={"M" + x * 22 + " 0v45"} opacity=".65" />
          ))}
          {[
            [11, 27],
            [33, 9],
            [55, 36],
            [77, 18],
          ].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="5" fill={c} />
          ))}
        </g>
      ) : i % 6 === 1 ? (
        n
          .slice(0, 9)
          .map((k) => (
            <path
              key={k}
              d={`M5 ${47 + k * 2} C38 ${47 - k * 10} 60 ${110 - k * 4} 108 ${29 - k * 2}`}
              strokeWidth="1.6"
            />
          ))
      ) : i % 6 === 2 ? (
        n
          .slice(0, 8)
          .map((k) => (
            <rect
              key={k}
              x={11 + k * 12}
              y={61 - k * 7}
              width="6"
              height={10 + k * 6}
              rx="3"
              fill={c}
              opacity={0.4 + k * 0.08}
            />
          ))
      ) : i % 6 === 3 ? (
        n
          .slice(0, 6)
          .map((k) => (
            <path
              key={k}
              d="M58 6L100 72H16Z"
              transform={"rotate(" + k * 8 + " 58 46)"}
            />
          ))
      ) : i % 6 === 4 ? (
        n.map((k) => (
          <ellipse
            key={k}
            cx="58"
            cy="42"
            rx="38"
            ry="15"
            transform={"rotate(" + k * 15 + " 58 42)"}
          />
        ))
      ) : (
        n.map((k) => (
          <circle
            key={k}
            cx={20 + k * 7}
            cy={45 + 17 * Math.sin(k * 0.52)}
            r={7 + k * 0.8}
          />
        ))
      )}
    </svg>
  );
}
