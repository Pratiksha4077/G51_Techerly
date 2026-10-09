import React, { useState, useRef } from "react";
import useFeedback from "provider/feedback";
import "assets/styles/venn.scss";
import Loader from "components/Loader";
import { Form } from "react-bootstrap";

/**
 * Stable, centered 2-circle Venn Diagram component with fixed geometry.
 * Circles do not dynamically balloon or drift when feedback counts change;
 * they remain centered, slightly smaller in size, and purely reflect counts and hover tooltips.
 */
function TwoSetVenn({ name, sets = [], caption = "" }) {
  const containerRef = useRef(null);
  const [hovered, setHovered] = useState(null);
  const [tooltip, setTooltip] = useState({ show: false, text: "", x: 0, y: 0 });

  // Identify the two single sets and the intersection set
  const singleSets = sets.filter((s) => !s.invisible && Array.isArray(s.sets) && s.sets.length === 1);
  const intersectSet = sets.find((s) => !s.invisible && Array.isArray(s.sets) && s.sets.length === 2);

  const setA = singleSets[0] || { sets: ["Category A"], size: 0, color: "#ff7785", active: true };
  const setB = singleSets[1] || { sets: ["Category B"], size: 0, color: "#ffbc55", active: true };
  const setAB = intersectSet || { sets: [setA.sets[0], setB.sets[0]], size: 0, color: "#ff9a6d", active: true };

  const nameA = setA.sets[0];
  const nameB = setB.sets[0];

  const handleMouseMove = (e, text) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    setTooltip({
      show: true,
      text,
      x: e.clientX - rect.left,
      y: e.clientY - rect.top - 32,
    });
  };

  const handleMouseLeave = () => {
    setHovered(null);
    setTooltip({ show: false, text: "", x: 0, y: 0 });
  };

  const R = 46; // fixed, smaller circle radius
  const cxA = 114;
  const cxB = 166;
  const cy = 76;

  const opacityA = setA.active !== false ? 0.78 : 0.15;
  const opacityB = setB.active !== false ? 0.78 : 0.15;

  return (
    <div className="venn-container" ref={containerRef} style={{ position: "relative", width: "100%", height: "100%", display: "flex", justifyContent: "center", alignItems: "center" }}>
      {tooltip.show && (
        <div
          className={`venn-tooltip ${name}`}
          style={{
            position: "absolute",
            left: `${tooltip.x}px`,
            top: `${tooltip.y}px`,
            transform: "translateX(-50%)",
            display: "inline",
            pointerEvents: "none",
            zIndex: 20,
            background: "rgba(15, 23, 42, 0.9)",
            color: "#ffffff",
            padding: "4px 8px",
            borderRadius: "4px",
            fontSize: "0.75rem",
            fontWeight: 500,
            whiteSpace: "nowrap",
            boxShadow: "0 2px 6px rgba(0,0,0,0.2)",
          }}
        >
          {tooltip.text}
        </div>
      )}

      <svg
        viewBox="0 0 280 170"
        style={{ width: "100%", height: "100%", maxHeight: "170px", userSelect: "none", overflow: "visible" }}
      >
        <defs>
          <clipPath id={`clip-a-${name}`}>
            <circle cx={cxA} cy={cy} r={R} />
          </clipPath>
        </defs>

        {/* Circle A (Left) */}
        <circle
          cx={cxA}
          cy={cy}
          r={R}
          fill={setA.color || "#ff7785"}
          fillOpacity={opacityA}
          stroke={hovered === "A" ? "#1e293b" : "none"}
          strokeWidth={hovered === "A" ? 2.5 : 0}
          style={{ cursor: "pointer", transition: "stroke 0.15s ease" }}
          onMouseEnter={() => setHovered("A")}
          onMouseMove={(e) => handleMouseMove(e, `${nameA} - ${setA.size} students`)}
          onMouseLeave={handleMouseLeave}
        />

        {/* Circle B (Right) */}
        <circle
          cx={cxB}
          cy={cy}
          r={R}
          fill={setB.color || "#ffbc55"}
          fillOpacity={opacityB}
          stroke={hovered === "B" ? "#1e293b" : "none"}
          strokeWidth={hovered === "B" ? 2.5 : 0}
          style={{ cursor: "pointer", transition: "stroke 0.15s ease" }}
          onMouseEnter={() => setHovered("B")}
          onMouseMove={(e) => handleMouseMove(e, `${nameB} - ${setB.size} students`)}
          onMouseLeave={handleMouseLeave}
        />

        {/* Overlap Region (Clipped Circle B over Circle A) */}
        <circle
          cx={cxB}
          cy={cy}
          r={R}
          clipPath={`url(#clip-a-${name})`}
          fill={setAB.color || setA.color || "#ff9a6d"}
          fillOpacity={hovered === "AB" ? 0.95 : 0.85}
          stroke={hovered === "AB" ? "#0f172a" : "none"}
          strokeWidth={hovered === "AB" ? 2 : 0}
          style={{ cursor: "pointer", transition: "fill-opacity 0.15s ease" }}
          onMouseEnter={() => setHovered("AB")}
          onMouseMove={(e) => handleMouseMove(e, `${nameA}, ${nameB} - ${setAB.size} students`)}
          onMouseLeave={handleMouseLeave}
        />

        {/* Number labels - clearly centered inside regions */}
        {/* Left Count */}
        <text
          x={94}
          y={cy + 7}
          textAnchor="middle"
          fontSize="24px"
          fontWeight="700"
          fill="#0f172a"
          style={{ pointerEvents: "none" }}
        >
          {setA.size > 0 ? setA.size : ""}
        </text>

        {/* Overlap Count */}
        <text
          x={140}
          y={cy + 7}
          textAnchor="middle"
          fontSize="24px"
          fontWeight="700"
          fill="#0f172a"
          style={{ pointerEvents: "none" }}
        >
          {setAB.size > 0 ? setAB.size : ""}
        </text>

        {/* Right Count */}
        <text
          x={186}
          y={cy + 7}
          textAnchor="middle"
          fontSize="24px"
          fontWeight="700"
          fill="#0f172a"
          style={{ pointerEvents: "none" }}
        >
          {setB.size > 0 ? setB.size : ""}
        </text>
      </svg>

      {caption && <div className="venn-caption">{caption}</div>}
    </div>
  );
}

/**
 * Stable, centered 3-circle Venn Diagram for View 2
 */
function ThreeSetVenn({ name, sets = [], caption = "" }) {
  const containerRef = useRef(null);
  const [hovered, setHovered] = useState(null);
  const [tooltip, setTooltip] = useState({ show: false, text: "", x: 0, y: 0 });

  const singleSets = sets.filter((s) => !s.invisible && Array.isArray(s.sets) && s.sets.length === 1);
  const pairSets = sets.filter((s) => !s.invisible && Array.isArray(s.sets) && s.sets.length === 2);

  const setA = singleSets[0] || { sets: ["Set A"], size: 0, color: "#ff7785", active: true };
  const setB = singleSets[1] || { sets: ["Set B"], size: 0, color: "#9F8CFF", active: true };
  const setC = singleSets[2] || { sets: ["Set C"], size: 0, color: "#69b9a6", active: true };

  const handleMouseMove = (e, text) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    setTooltip({
      show: true,
      text,
      x: e.clientX - rect.left,
      y: e.clientY - rect.top - 32,
    });
  };

  const handleMouseLeave = () => {
    setHovered(null);
    setTooltip({ show: false, text: "", x: 0, y: 0 });
  };

  const R = 36;
  const cA = { x: 140, y: 52 };
  const cB = { x: 114, y: 94 };
  const cC = { x: 166, y: 94 };

  return (
    <div className="venn-container" ref={containerRef} style={{ position: "relative", width: "100%", height: "100%", display: "flex", justifyContent: "center", alignItems: "center" }}>
      {tooltip.show && (
        <div
          className={`venn-tooltip ${name}`}
          style={{
            position: "absolute",
            left: `${tooltip.x}px`,
            top: `${tooltip.y}px`,
            transform: "translateX(-50%)",
            display: "inline",
            pointerEvents: "none",
            zIndex: 20,
            background: "rgba(15, 23, 42, 0.9)",
            color: "#ffffff",
            padding: "4px 8px",
            borderRadius: "4px",
            fontSize: "0.75rem",
            fontWeight: 500,
            whiteSpace: "nowrap",
          }}
        >
          {tooltip.text}
        </div>
      )}

      <svg
        viewBox="0 0 280 170"
        style={{ width: "100%", height: "100%", maxHeight: "170px", userSelect: "none", overflow: "visible" }}
      >
        <circle
          cx={cA.x}
          cy={cA.y}
          r={R}
          fill={setA.color || "#ff7785"}
          fillOpacity={setA.active !== false ? 0.7 : 0.15}
          stroke={hovered === "A" ? "#0f172a" : "none"}
          strokeWidth={hovered === "A" ? 2 : 0}
          style={{ cursor: "pointer" }}
          onMouseEnter={() => setHovered("A")}
          onMouseMove={(e) => handleMouseMove(e, `${setA.sets.join(", ")} - ${setA.size} students`)}
          onMouseLeave={handleMouseLeave}
        />
        <circle
          cx={cB.x}
          cy={cB.y}
          r={R}
          fill={setB.color || "#9F8CFF"}
          fillOpacity={setB.active !== false ? 0.7 : 0.15}
          stroke={hovered === "B" ? "#0f172a" : "none"}
          strokeWidth={hovered === "B" ? 2 : 0}
          style={{ cursor: "pointer" }}
          onMouseEnter={() => setHovered("B")}
          onMouseMove={(e) => handleMouseMove(e, `${setB.sets.join(", ")} - ${setB.size} students`)}
          onMouseLeave={handleMouseLeave}
        />
        <circle
          cx={cC.x}
          cy={cC.y}
          r={R}
          fill={setC.color || "#69b9a6"}
          fillOpacity={setC.active !== false ? 0.7 : 0.15}
          stroke={hovered === "C" ? "#0f172a" : "none"}
          strokeWidth={hovered === "C" ? 2 : 0}
          style={{ cursor: "pointer" }}
          onMouseEnter={() => setHovered("C")}
          onMouseMove={(e) => handleMouseMove(e, `${setC.sets.join(", ")} - ${setC.size} students`)}
          onMouseLeave={handleMouseLeave}
        />

        <text x={cA.x} y={cA.y - 4} textAnchor="middle" fontSize="20px" fontWeight="700" fill="#0f172a" style={{ pointerEvents: "none" }}>
          {setA.size > 0 ? setA.size : ""}
        </text>
        <text x={cB.x - 10} y={cB.y + 12} textAnchor="middle" fontSize="20px" fontWeight="700" fill="#0f172a" style={{ pointerEvents: "none" }}>
          {setB.size > 0 ? setB.size : ""}
        </text>
        <text x={cC.x + 10} y={cC.y + 12} textAnchor="middle" fontSize="20px" fontWeight="700" fill="#0f172a" style={{ pointerEvents: "none" }}>
          {setC.size > 0 ? setC.size : ""}
        </text>
      </svg>

      {caption && <div className="venn-caption">{caption}</div>}
    </div>
  );
}

export function VennDiagrama({ name = "", sets = [], caption = "" }) {
<<<<<<< HEAD
  const chartRef = useRef();
  const { activated, range } = useFeedback();
  const chartInstance = useRef(null);
  if (!chartInstance.current) {
    chartInstance.current = venn.VennDiagram();
    chartInstance.current.useViewBox();
    chartInstance.current.normalize(false);
    chartInstance.current.duration(0);
    chartInstance.current.layoutFunction((areas) => {
      const categories = areas.filter((area) => area.sets.length === 1).map((area) => area.sets[0]);
      const positions = categories.length === 2
        ? [{ x: 0, y: 0 }, { x: 1.05, y: 0 }]
        : categories.length === 3
          ? [{ x: 0, y: 0 }, { x: 1.05, y: 0 }, { x: 0.525, y: 0.91 }]
          : categories.map((_, index) => ({
            x: Math.cos((2 * Math.PI * index) / categories.length),
            y: Math.sin((2 * Math.PI * index) / categories.length),
          }));

      return categories.reduce((layout, category, index) => {
        layout[category] = { ...positions[index], radius: 0.85 };
        return layout;
      }, {});
    });
  }
  const chart = chartInstance.current;
  // chart.distinct(true);

  const drawDiagram = React.useCallback(
    () => {
      const container = chartRef.current;
      if (!container) return;

      const width = container.clientWidth;
      const height = container.clientHeight - 44;
      if (width === 0 || height === 0) return;
      const labelSize = Math.max(12, Math.min(18, Math.min(width, height) * 0.09));

      const div = d3.select(container);
      const visibleCategories = new Set(
        sets.filter((area) => area.sets.length === 1 && !area.invisible).map((area) => area.sets[0])
      );
      const visibleSets = sets.filter((area) =>
        area.invisible
          ? false
          : area.sets.length === 1 || area.sets.every((category) => visibleCategories.has(category))
      );
      const originalCounts = new Map(visibleSets.map((area) => [area.sets.join("|"), area.size]));
      const chartSets = visibleSets.map((area) =>
        {
          const count = originalCounts.get(area.sets.join("|")) ?? area.size;
          return {
            ...area,
            label: String(count),
            ...(area.sets.length === 1 ? { size: Math.max(area.size, 1) } : {}),
          };
        }
      );

      chart.width(width).height(height).padding(8);
      div.datum(chartSets).call(chart);

      d3.select("body").selectAll(`.venn-tooltip.${name}`).remove();

      const tooltip = d3
        .select("body")
        .append("div")
        .attr("class", "venn-tooltip " + name)
        .style("display", "none");

      div.selectAll("g.venn-area").each(function (datum) {
        const selection = d3.select(this);

        if (datum.invisible) {
          selection.remove();
        }
      });

      const vennAreas = div.selectAll("g.venn-area");
      vennAreas.each(function (datum) {
        const selection = d3.select(this);

        const pathSelect = selection.select("path");
        const textSelect = selection.select("text");

        pathSelect.style("fill", datum.color).style("fill-opacity", datum.active ? 0.85 : 0.1);

        pathSelect
          .on("mouseover", function () {
            d3.select(this)
              .style("fill-opacity", datum.active ? 1 : 0.4)
              .style("stroke-width", 2)
              .style("stroke", "#000");
            d3.select(this.parentElement).select("text").style("opacity", 1).raise();
          })
          .on("mouseout", function () {
            d3.select(this)
              .style("fill-opacity", datum.active ? 0.85 : 0.1)
              .style("stroke-width", 0)
              .style("stroke", "none");
            d3.select(this.parentElement)
              .select("text")
              .style("opacity", 1)
              .order();
          });

        textSelect
          .style("fill", "#000")
          .style("font-size", `${labelSize}px`)
          .style("opacity", 1)
          .text(String(originalCounts.get(datum.sets.join("|")) ?? datum.size));

        textSelect
          .on("mouseover", function () {
            d3.select(this).style("font-size", `${labelSize * 1.15}px`).style("opacity", 1);
          })
          .on("mouseout", function () {
            d3.select(this)
              .style("font-size", `${labelSize}px`)
              .style("opacity", 1);
          });
      });

      div
        .selectAll("g")
        .on("mouseover", function (_, d) {
          tooltip.transition().duration(400).style("opacity", 1).style("display", "inline");
          const count = originalCounts.get(d.sets.join("|")) ?? d.size;
          tooltip.text(`${Array.from(d.sets).join(", ")} - ${count} students`);
        })
        .on("mousemove", function (event) {
          tooltip.style("left", event.pageX + "px").style("top", event.pageY - 28 + "px");
        })
        .on("mouseout", function () {
          tooltip.transition().duration(0).style("opacity", 0);
        });
    },
    [chart, name, sets]
  );

  useEffect(() => {
    const container = chartRef.current;
    if (!container) return undefined;

    drawDiagram();
    const observer = new ResizeObserver(drawDiagram);
    observer.observe(container);
    return () => observer.disconnect();
  }, [activated, range, drawDiagram]);

  return (
    <>
      <div className="venn-container" ref={chartRef}>
        {caption && <div className="venn-caption">{caption}</div>}
      </div>
    </>
  );
=======
  const isThreeSet = sets.filter((s) => !s.invisible && Array.isArray(s.sets) && s.sets.length === 1).length >= 3;
  if (isThreeSet) {
    return <ThreeSetVenn name={name} sets={sets} caption={caption} />;
  }
  return <TwoSetVenn name={name} sets={sets} caption={caption} />;
}

export class VennDiagram extends React.Component {
  render() {
    const { name = "", sets = [], caption = "" } = this.props;
    return <VennDiagrama name={name} sets={sets} caption={caption} />;
  }
>>>>>>> origin/main
}

export default function Venn() {
  const { data, refreshing, activated } = useFeedback();

  const safeActivated = Array.isArray(activated) ? activated : [];

  const active = safeActivated.reduce((pv, cv) => {
    return { ...pv, [cv]: true };
  }, {});

  const difficultActive = active.net_difficult || active.difficult;
  const easyActive = active.net_difficult || active.easy;
  const boringActive = active.net_engaging || active.boring;
  const engagingActive = active.net_engaging || active.engaging;

  const colors = {
    difficult: "#ff7785",
    difficult_easy: "#ff9a6d",
    difficult_boring: "#cf82c2",
    difficult_engaging: "#b49896",
    intersect: "#c84747",
    easy: "#ffbc55",
    easy_boring: "#cfa4aa",
    easy_engaging: "#b4bb7e",
    boring: "#9F8CFF",
    boring_engaging: "#84a2d3",
    engaging: "#69b9a6",
  };

  const [toggleType, setToggleType] = useState(false);

  const handleToggleType = () => {
    setToggleType((s) => !s);
  };

  const handleToggleTypeSelect = (val) => () => {
    setToggleType(val);
  };

  if (!data) return null;

  if (data.venn) {
    // View 2 (3-way diagrams)
    const venn1 = [
      { sets: ["Difficult"], size: data.venn.difficult || 0, color: colors.difficult, active: difficultActive },
      { sets: ["Boring"], size: data.venn.boring || 0, color: colors.boring, active: boringActive },
      { sets: ["Engaging"], size: data.venn.engaging || 0, color: colors.engaging, active: engagingActive },
      { sets: ["Difficult", "Boring"], size: data.venn.difficult_boring || 0, color: colors.difficult_boring, active: difficultActive && boringActive },
      { sets: ["Engaging", "Difficult"], size: data.venn.difficult_engaging || 0, color: colors.difficult_engaging, active: difficultActive && engagingActive },
    ];

    const venn2 = [
      { sets: ["Easy"], size: data.venn.easy || 0, color: colors.easy, active: easyActive },
      { sets: ["Boring"], size: data.venn.boring || 0, color: colors.boring, active: boringActive },
      { sets: ["Engaging"], size: data.venn.engaging || 0, color: colors.engaging, active: engagingActive },
      { sets: ["Engaging", "Easy"], size: data.venn.engaging_easy || 0, color: colors.easy_engaging, active: easyActive && engagingActive },
      { sets: ["Boring", "Easy"], size: data.venn.boring_easy || 0, color: colors.easy_boring, active: easyActive && boringActive },
    ];

    // View 1 (Standard 2-way: Difficult - Easy on Left, Boring - Engaging on Right)
    const venn3 = [
      { sets: ["Difficult"], size: data.venn.difficult || 0, color: colors.difficult, active: difficultActive },
      { sets: ["Easy"], size: data.venn.easy || 0, color: colors.easy, active: easyActive },
      { sets: ["Difficult", "Easy"], size: data.venn.difficult_easy || 0, color: colors.difficult_easy, active: difficultActive && easyActive },
    ];

    const venn4 = [
      { sets: ["Boring"], size: data.venn.boring || 0, color: colors.boring, active: boringActive },
      { sets: ["Engaging"], size: data.venn.engaging || 0, color: colors.engaging, active: engagingActive },
<<<<<<< HEAD
      { sets: ["Engaging", "Boring"], size: data.venn.boring_engaging || 0, color: colors.boring_engaging, active: boringActive && engagingActive },
=======
      { sets: ["Boring", "Engaging"], size: data.venn.boring_engaging || 0, color: colors.boring_engaging, active: boringActive && engagingActive },
>>>>>>> origin/main
    ];

    return refreshing ? (
      <Loader asDiv />
    ) : (
      <>
        <div className="child-caption">DEBE Interactions</div>
        <div className="toggle-percentage">
          <div className="mr-2" onClick={handleToggleTypeSelect(false)} style={{ cursor: "pointer" }}>
            View 1
          </div>
          <Form.Check checked={toggleType} onChange={handleToggleType} type="switch" id="custom-switch" />
          <div onClick={handleToggleTypeSelect(true)} style={{ cursor: "pointer" }}>
            View 2
          </div>
        </div>
        <div className="td-venn-left">
<<<<<<< HEAD
          {toggleType ? <VennDiagrama caption="Engaging - Difficult - Boring" name="set1" sets={venn1} /> : <VennDiagrama caption="Difficult - Easy" name="set3" sets={venn3} />}
        </div>
        <div className="td-venn-right">
          {toggleType ? <VennDiagrama caption="Engaging - Easy - Boring" name="set2" sets={venn2} /> : <VennDiagrama caption="Boring - Engaging" name="set4" sets={venn4} />}
=======
          {toggleType ? (
            <VennDiagrama caption="Engaging - Difficult - Boring" name="set1" sets={venn1} key={activatedKey + "1"} />
          ) : (
            <VennDiagrama caption="Difficult - Easy" name="set3" sets={venn3} key={activatedKey + "3"} />
          )}
        </div>
        <div className="td-venn-right">
          {toggleType ? (
            <VennDiagrama caption="Engaging - Easy - Boring" name="set2" sets={venn2} key={activatedKey + "2"} />
          ) : (
            <VennDiagrama caption="Boring - Engaging" name="set4" sets={venn4} key={activatedKey + "4"} />
          )}
>>>>>>> origin/main
        </div>
      </>
    );
  }

  return <div className="d-flex justify-content-center align-items-center w-100">No data...</div>;
}
