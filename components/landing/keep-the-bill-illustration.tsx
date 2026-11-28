import * as React from "react";

const BARCODE_BARS: Array<{ x: number; w: number }> = [
  { x: 0, w: 2 },
  { x: 4, w: 1 },
  { x: 7, w: 3 },
  { x: 12, w: 1 },
  { x: 15, w: 2 },
  { x: 19, w: 1 },
  { x: 22, w: 3 },
  { x: 27, w: 2 },
  { x: 31, w: 1 },
  { x: 34, w: 2 },
  { x: 38, w: 1 },
  { x: 41, w: 3 },
  { x: 46, w: 1 },
  { x: 49, w: 2 },
  { x: 53, w: 2 },
  { x: 57, w: 1 },
  { x: 60, w: 3 },
  { x: 65, w: 1 },
  { x: 68, w: 2 },
  { x: 72, w: 1 },
  { x: 75, w: 3 },
  { x: 80, w: 2 },
  { x: 84, w: 1 },
  { x: 87, w: 2 },
  { x: 91, w: 1 },
  { x: 94, w: 2 },
];

// Receipt path: 148px wide (x: 126..274), top y=42, zigzag bottom y=246..253
const RECEIPT_PATH =
  "M 126 42 L 274 42 L 274 246 L 266.6 253 L 259.2 246 L 251.8 253 L 244.4 246 L 237 253 L 229.6 246 L 222.2 253 L 214.8 246 L 207.4 253 L 200 246 L 192.6 253 L 185.2 246 L 177.8 253 L 170.4 246 L 163 253 L 155.6 246 L 148.2 253 L 140.8 246 L 133.4 253 L 126 246 Z";

export function KeepTheBillIllustration({
  framed = true,
  className = "",
}: {
  framed?: boolean;
  className?: string;
} = {}) {
  const svg = (
      <svg
        viewBox="0 0 400 300"
        className="h-full w-full max-w-[400px]"
        role="img"
        aria-label="Illustration of a printed receipt with a warranty seal and a return window stamp"
      >
        {/* Concentric rings centered behind the receipt */}
        <circle cx="200" cy="150" r="60" fill="none" stroke="#E3DACE" strokeWidth="1.2" />
        <circle cx="200" cy="150" r="100" fill="none" stroke="#E3DACE" strokeWidth="1.2" />
        <circle cx="200" cy="150" r="140" fill="none" stroke="#E3DACE" strokeWidth="1.2" />

        {/* Coral radar sweep wedge at 12% opacity */}
        <path
          d="M 200 150 L 308 61 A 140 140 0 0 1 338 126 Z"
          fill="#E85D3F"
          fillOpacity="0.12"
        />

        {/* Receipt group rotated -4 degrees */}
        <g transform="rotate(-4 200 150)">
          {/* Flat offset shadow */}
          <path d={RECEIPT_PATH} transform="translate(5, 6)" fill="#E8E2DA" />

          {/* White receipt body */}
          <path d={RECEIPT_PATH} fill="#FFFFFF" stroke="#E8E2DA" strokeWidth="1" />

          {/* Printed receipt lines in monospace */}
          <g fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace">
            <text
              x="200"
              y="66"
              textAnchor="middle"
              fontSize="11.5"
              fontWeight="700"
              fill="#24211F"
            >
              Your store
            </text>
            <text
              x="200"
              y="81"
              textAnchor="middle"
              fontSize="9.5"
              fill="#6B635C"
            >
              Order receipt
            </text>

            <line
              x1="140"
              y1="91"
              x2="260"
              y2="91"
              stroke="#E8E2DA"
              strokeWidth="1"
              strokeDasharray="2.5 2.5"
            />

            <text x="140" y="109" fontSize="9.5" fill="#24211F">
              Headphones
            </text>
            <text x="260" y="109" textAnchor="end" fontSize="9.5" fill="#24211F">
              4,999.00
            </text>

            <text x="140" y="125" fontSize="9.5" fill="#24211F">
              Charger
            </text>
            <text x="260" y="125" textAnchor="end" fontSize="9.5" fill="#24211F">
              499.00
            </text>

            <line
              x1="140"
              y1="136"
              x2="260"
              y2="136"
              stroke="#E8E2DA"
              strokeWidth="1"
              strokeDasharray="2.5 2.5"
            />

            <text x="140" y="153" fontSize="10" fontWeight="700" fill="#24211F">
              Total
            </text>
            <text
              x="260"
              y="153"
              textAnchor="end"
              fontSize="10"
              fontWeight="700"
              fill="#24211F"
            >
              5,498.00
            </text>

            {/* Barcode */}
            <g transform="translate(152, 166)">
              {BARCODE_BARS.map((bar) => (
                <rect
                  key={bar.x}
                  x={bar.x}
                  y={0}
                  width={bar.w}
                  height={24}
                  fill="#24211F"
                />
              ))}
            </g>

            {/* Reminder footer line */}
            <text
              x="140"
              y="237"
              fontSize="8.5"
              fill="#6B635C"
            >
              Reminder · 9:00 AM
            </text>
          </g>
        </g>

        {/* Butter Yellow warranty seal at receipt top-right corner */}
        <g transform="translate(268, 48)">
          <circle cx="0" cy="0" r="19" fill="#F4D06F" stroke="#24211F" strokeWidth="1.6" />
          <circle
            cx="0"
            cy="0"
            r="14.5"
            fill="none"
            stroke="#24211F"
            strokeWidth="1"
            strokeDasharray="2 2"
          />
          <path
            d="M -6 0.5 L -1.5 5 L 6.5 -4.5"
            fill="none"
            stroke="#24211F"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>

        {/* Coral outlined stamp rotated -9 degrees */}
        <g transform="rotate(-9 272 204)">
          <rect
            x="218"
            y="186"
            width="108"
            height="36"
            rx="6"
            fill="#FFFFFF"
            fillOpacity="0.94"
            stroke="#E85D3F"
            strokeWidth="1.8"
          />
          <text
            x="272"
            y="200"
            textAnchor="middle"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
            fontSize="8.5"
            fontWeight="600"
            fill="#E85D3F"
          >
            Return window
          </text>
          <text
            x="272"
            y="215"
            textAnchor="middle"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
            fontSize="12"
            fontWeight="700"
            fill="#E85D3F"
          >
            3 days left
          </text>
        </g>
      </svg>
  );

  if (!framed) {
    return <div className={`flex w-full items-center justify-center ${className}`}>{svg}</div>;
  }

  return (
    <div
      className={`flex h-[260px] w-full items-center justify-center overflow-hidden rounded-[16px] border border-[var(--border)] bg-[var(--border)]/35 md:h-[300px] ${className}`}
    >
      {svg}
    </div>
  );
}

