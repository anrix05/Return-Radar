import { ImageResponse } from "next/og";

export const alt = "ReturnRadar — Never lose track of a return window again.";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#FAF7F2",
          padding: "72px 84px",
          fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif",
          color: "#24211F",
        }}
      >
        {/* Logo row */}
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <svg
            width="56"
            height="56"
            viewBox="0 0 512 512"
            fill="none"
          >
            <path
              d="M 138 308 A 146 146 0 1 1 286 376"
              stroke="#24211F"
              strokeWidth="18"
              strokeLinecap="round"
            />
            <path
              d="M 164 252 A 102 102 0 0 1 334 162"
              stroke="#24211F"
              strokeWidth="16"
              strokeLinecap="round"
            />
            <path
              d="M 358 200 A 102 102 0 0 1 286 332"
              stroke="#24211F"
              strokeWidth="16"
              strokeLinecap="round"
            />
            <line
              x1="262"
              y1="232"
              x2="356"
              y2="138"
              stroke="#E85D3F"
              strokeWidth="20"
              strokeLinecap="round"
            />
            <circle cx="262" cy="232" r="20" fill="#E85D3F" />
            <g transform="translate(86, 224)">
              <path
                d="M 96 10 L 178 54 L 96 98 L 14 54 Z"
                fill="#E85D3F"
                stroke="#FAF7F2"
                strokeWidth="5"
                strokeLinejoin="round"
              />
              <path
                d="M 14 54 L 96 98 L 96 188 L 14 144 Z"
                fill="#E85D3F"
                stroke="#FAF7F2"
                strokeWidth="5"
                strokeLinejoin="round"
              />
              <path
                d="M 178 54 L 96 98 L 96 188 L 178 144 Z"
                fill="#E85D3F"
                stroke="#FAF7F2"
                strokeWidth="5"
                strokeLinejoin="round"
              />
              <path d="M 122 24 L 148 38 L 68 83 L 42 69 Z" fill="#F4D06F" />
              <path d="M 42 69 L 68 83 L 68 134 L 42 120 Z" fill="#F4D06F" />
            </g>
          </svg>
          <div style={{ display: "flex", fontSize: "34px", fontWeight: 700, letterSpacing: "-0.02em" }}>
            <span style={{ color: "#24211F" }}>Return</span>
            <span style={{ color: "#E85D3F" }}>Radar</span>
          </div>
        </div>

        {/* Headline */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "20px",
            maxWidth: "960px",
          }}
        >
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              fontSize: "72px",
              fontWeight: 700,
              lineHeight: 1.06,
              letterSpacing: "-0.02em",
              color: "#24211F",
            }}
          >
            <span>Never lose track of a&nbsp;</span>
            <span style={{ color: "#E85D3F" }}>return window</span>
            <span>&nbsp;again.</span>
          </div>
          <div
            style={{
              fontSize: "26px",
              lineHeight: 1.4,
              color: "#6B635C",
            }}
          >
            Private by default. Email and push reminders before every deadline.
          </div>
        </div>

        {/* Subtle bottom border */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "2px solid #E8E2DA",
            paddingTop: "24px",
            fontSize: "20px",
            color: "#6B635C",
          }}
        >
          <span>returnradar.anrix.tech</span>
          <span>Free to use</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
