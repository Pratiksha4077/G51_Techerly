import React, { useState } from "react";

/**
 * Helper to compute Cartesian coordinates from polar coordinates (degrees)
 */
function polarToCartesian(centerX, centerY, radius, angleInDegrees) {
  const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0;
  return {
    x: centerX + radius * Math.cos(angleInRadians),
    y: centerY + radius * Math.sin(angleInRadians),
  };
}

/**
 * Generate an SVG arc path string for a donut slice between startAngle and endAngle
 */
function describeDonutArc(x, y, innerRadius, outerRadius, startAngle, endAngle) {
  const sweep = Math.max(0, endAngle - startAngle);
  const safeEnd = sweep >= 360 ? startAngle + 359.99 : endAngle;

  const startOuter = polarToCartesian(x, y, outerRadius, safeEnd);
  const endOuter = polarToCartesian(x, y, outerRadius, startAngle);
  const startInner = polarToCartesian(x, y, innerRadius, startAngle);
  const endInner = polarToCartesian(x, y, innerRadius, safeEnd);

  const largeArcFlag = sweep <= 180 ? "0" : "1";

  return [
    "M", startOuter.x, startOuter.y,
    "A", outerRadius, outerRadius, 0, largeArcFlag, 0, endOuter.x, endOuter.y,
    "L", startInner.x, startInner.y,
    "A", innerRadius, innerRadius, 0, largeArcFlag, 1, endInner.x, endInner.y,
    "Z",
  ].join(" ");
}

export default function DebeDonutChart({
  students = false,
  total = null,
  easyAll = 0,
  boringAll = 0,
  engagingAll = 0,
  difficultAll = 0,
  active = {},
}) {
  const [hoveredSegment, setHoveredSegment] = useState(null);

  // Total count
  const rawSum = (difficultAll || 0) + (easyAll || 0) + (boringAll || 0) + (engagingAll || 0);
  const totalSum = students && total !== null && total > 0 ? total : rawSum;

  // Percentage calculations
  const pDifficult = totalSum > 0 ? Math.round(((difficultAll || 0) * 100) / totalSum) : 0;
  const pEasy = totalSum > 0 ? Math.round(((easyAll || 0) * 100) / totalSum) : 0;
  const pBoring = totalSum > 0 ? Math.round(((boringAll || 0) * 100) / totalSum) : 0;
  const pEngaging = totalSum > 0 ? Math.round(((engagingAll || 0) * 100) / totalSum) : 0;

  // Active filter states
  const difficultActive = active.net_difficult || active.difficult;
  const easyActive = active.net_difficult || active.easy;
  const boringActive = active.net_engaging || active.boring;
  const engagingActive = active.net_engaging || active.engaging;
  const anyActive = difficultActive || easyActive || boringActive || engagingActive;

  // Slice configurations (Difficult, Engaging, Easy, Boring)
  const segments = [
    {
      id: "difficult",
      label: "Difficult",
      count: difficultAll || 0,
      pct: pDifficult,
      color: "#ff7785",
      active: anyActive ? !!difficultActive : true,
    },
    {
      id: "engaging",
      label: "Engaging",
      count: engagingAll || 0,
      pct: pEngaging,
      color: "#69b9a6",
      active: anyActive ? !!engagingActive : true,
    },
    {
      id: "easy",
      label: "Easy",
      count: easyAll || 0,
      pct: pEasy,
      color: "#ffbc55",
      active: anyActive ? !!easyActive : true,
    },
    {
      id: "boring",
      label: "Boring",
      count: boringAll || 0,
      pct: pBoring,
      color: "#9F8CFF",
      active: anyActive ? !!boringActive : true,
    },
  ];

  // Slice angle computation
  const sliceCountSum = segments.reduce((sum, s) => sum + s.count, 0);
  const gap = sliceCountSum > 0 && segments.filter((s) => s.count > 0).length > 1 ? 2.5 : 0;

  let currentAngle = 0;
  const arcs = segments.map((seg) => {
    if (sliceCountSum === 0 || seg.count === 0) {
      return { ...seg, path: null, startAngle: 0, endAngle: 0 };
    }
    const sweep = (seg.count / sliceCountSum) * 360;
    const startAngle = currentAngle + gap / 2;
    const endAngle = currentAngle + sweep - gap / 2;
    currentAngle += sweep;

    const isHovered = hoveredSegment === seg.id;
    const innerR = 58;
    const outerR = isHovered ? 92 : 86;
    const path = describeDonutArc(160, 160, innerR, outerR, startAngle, endAngle);

    return {
      ...seg,
      path,
      startAngle,
      endAngle,
      isHovered,
    };
  });

  const activeSegmentData = segments.find((s) => s.id === hoveredSegment);

  return (
    <div style={{ width: "100%", height: "100%", position: "relative", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <svg
        viewBox="0 0 320 320"
        style={{ width: "100%", height: "100%", maxHeight: "290px", overflow: "visible" }}
      >
        <defs>
          <filter id="donut-shadow" x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="2" stdDeviation="3" floodOpacity="0.15" />
          </filter>
        </defs>

        {/* Outer subtle guide track */}
        <circle cx="160" cy="160" r="86" fill="none" stroke="#f1f5f9" strokeWidth="28" />

        {/* Empty state when no reactions exist */}
        {sliceCountSum === 0 && (
          <circle cx="160" cy="160" r="72" fill="none" stroke="#e2e8f0" strokeWidth="18" strokeDasharray="4 4" />
        )}

        {/* Donut Slices */}
        {arcs.map((arc) => {
          if (!arc.path) return null;
          const opacity = arc.active ? (hoveredSegment ? (arc.isHovered ? 1 : 0.45) : 0.95) : 0.2;

          return (
            <path
              key={arc.id}
              d={arc.path}
              fill={arc.color}
              opacity={opacity}
              filter={arc.isHovered ? "url(#donut-shadow)" : undefined}
              style={{
                cursor: "pointer",
                transition: "opacity 0.2s ease, transform 0.2s ease",
              }}
              onMouseEnter={() => setHoveredSegment(arc.id)}
              onMouseLeave={() => setHoveredSegment(null)}
            />
          );
        })}

        {/* Center Donut Hole & Text */}
        <circle cx="160" cy="160" r="54" fill="#ffffff" filter="url(#donut-shadow)" />

        {activeSegmentData ? (
          // Hover State Content
          <g style={{ pointerEvents: "none" }}>
            <text x="160" y="142" textAnchor="middle" fontSize="12px" fontWeight="700" fill={activeSegmentData.color}>
              {activeSegmentData.label.toUpperCase()}
            </text>
            <text x="160" y="166" textAnchor="middle" fontSize="22px" fontWeight="800" fill="#1e293b">
              {activeSegmentData.pct}%
            </text>
            <text x="160" y="182" textAnchor="middle" fontSize="10px" fontWeight="600" fill="#64748b">
              {activeSegmentData.count} {students ? "students" : "clicks"}
            </text>
          </g>
        ) : (
          // Default State Content
          <g style={{ pointerEvents: "none" }}>
            <text x="160" y="144" textAnchor="middle" fontSize="10px" fontWeight="700" fill="#94a3b8" letterSpacing="0.05em">
              TOTAL
            </text>
            <text x="160" y="168" textAnchor="middle" fontSize="22px" fontWeight="800" fill="#0f172a">
              {totalSum}
            </text>
            <text x="160" y="183" textAnchor="middle" fontSize="10px" fontWeight="600" fill="#64748b">
              {students ? "Students" : "Clicks"}
            </text>
          </g>
        )}

        {/* Quadrant Badges with percentage (Difficult top, Engaging right, Easy bottom, Boring left) */}

        {/* 1. TOP: Difficult */}
        <g
          opacity={difficultActive || !anyActive ? 1 : 0.25}
          style={{ cursor: "pointer" }}
          onMouseEnter={() => setHoveredSegment("difficult")}
          onMouseLeave={() => setHoveredSegment(null)}
        >
          <text x="160" y="24" textAnchor="middle" fontSize="13px" fontWeight="700" fill="#334155">
            Difficult
          </text>
          <rect x="135" y="32" width="50" height="20" rx="10" fill="#ff7785" />
          <text x="160" y="46" textAnchor="middle" fontSize="12px" fontWeight="700" fill="#ffffff">
            {pDifficult}%
          </text>
        </g>

        {/* 2. RIGHT: Engaging */}
        <g
          opacity={engagingActive || !anyActive ? 1 : 0.25}
          style={{ cursor: "pointer" }}
          onMouseEnter={() => setHoveredSegment("engaging")}
          onMouseLeave={() => setHoveredSegment(null)}
        >
          <text x="282" y="150" textAnchor="middle" fontSize="13px" fontWeight="700" fill="#334155">
            Engaging
          </text>
          <rect x="257" y="157" width="50" height="20" rx="10" fill="#69b9a6" />
          <text x="282" y="171" textAnchor="middle" fontSize="12px" fontWeight="700" fill="#ffffff">
            {pEngaging}%
          </text>
        </g>

        {/* 3. BOTTOM: Easy */}
        <g
          opacity={easyActive || !anyActive ? 1 : 0.25}
          style={{ cursor: "pointer" }}
          onMouseEnter={() => setHoveredSegment("easy")}
          onMouseLeave={() => setHoveredSegment(null)}
        >
          <rect x="135" y="268" width="50" height="20" rx="10" fill="#ffbc55" />
          <text x="160" y="282" textAnchor="middle" fontSize="12px" fontWeight="700" fill="#ffffff">
            {pEasy}%
          </text>
          <text x="160" y="304" textAnchor="middle" fontSize="13px" fontWeight="700" fill="#334155">
            Easy
          </text>
        </g>

        {/* 4. LEFT: Boring */}
        <g
          opacity={boringActive || !anyActive ? 1 : 0.25}
          style={{ cursor: "pointer" }}
          onMouseEnter={() => setHoveredSegment("boring")}
          onMouseLeave={() => setHoveredSegment(null)}
        >
          <text x="38" y="150" textAnchor="middle" fontSize="13px" fontWeight="700" fill="#334155">
            Boring
          </text>
          <rect x="13" y="157" width="50" height="20" rx="10" fill="#9F8CFF" />
          <text x="38" y="171" textAnchor="middle" fontSize="12px" fontWeight="700" fill="#ffffff">
            {pBoring}%
          </text>
        </g>
      </svg>
    </div>
  );
}
