import React, { useState, useEffect } from "react";
import DebeDonutChart from "./DebeDonutChart";
import useFeedback from "provider/feedback";
import { Form } from "react-bootstrap";

Radial.propTypes = {};

function Radial({ donut = false }) {
  const { data, threshold, lesson, activated } = useFeedback();

  const [validResponses, setValidResponses] = React.useState(0);

  useEffect(() => {
    const participation_all = data.participation_all;

    if (participation_all && lesson && Array.isArray(lesson.watched)) {
      const validResponsesSet = new Set();

      if (participation_all) {
        if (Array.isArray(participation_all.easy)) participation_all.easy.forEach(validResponsesSet.add, validResponsesSet);
        if (Array.isArray(participation_all.difficult)) participation_all.difficult.forEach(validResponsesSet.add, validResponsesSet);
        if (Array.isArray(participation_all.engaging)) participation_all.engaging.forEach(validResponsesSet.add, validResponsesSet);
        if (Array.isArray(participation_all.boring)) participation_all.boring.forEach(validResponsesSet.add, validResponsesSet);
      }

      setValidResponses(validResponsesSet.size);
    }
  }, [data.participation_all, lesson ? lesson.watched : null]);

  const [toggleRadial, setToggleRadial] = useState(false);
  const [hoveredCategory, setHoveredCategory] = useState(null);

  const handleToggleRadial = () => {
    setHoveredCategory(null);
    setToggleRadial((value) => !value);
  };

  const handleToggleRadialSelect = (val) => () => {
    setHoveredCategory(null);
    setToggleRadial(val);
  };

  const active = (Array.isArray(activated) ? activated : []).reduce((pv, cv) => {
    return { ...pv, [cv]: true };
  }, {});

  const distribution = toggleRadial ? data.radial : data.unique;
  const values = [
    { key: "difficult", label: "Difficult", color: "#ff7785", value: Number(distribution?.difficult) || 0 },
    { key: "boring", label: "Boring", color: "#9F8CFF", value: Number(distribution?.boring) || 0 },
    { key: "engaging", label: "Engaging", color: "#69b9a6", value: Number(distribution?.engaging) || 0 },
    { key: "easy", label: "Easy", color: "#ffbc55", value: Number(distribution?.easy) || 0 },
  ];
  const total = values.reduce((sum, item) => sum + item.value, 0);
  const studentTotal = Array.isArray(lesson?.watched) && lesson.watched.length > 0
    ? lesson.watched.length
    : Number(data?.students_count) || Number(data?.unique?.users) || validResponses;
  const percentageBase = toggleRadial ? total : studentTotal;
  const getPercentage = (value) => percentageBase > 0
    ? Math.round((value / percentageBase) * 100)
    : 0;
  const hovered = values.find((item) => item.key === hoveredCategory);
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const segmentGap = 2.5;
  const drawableCircumference = Math.max(circumference - segmentGap * values.length, 0);
  let offset = segmentGap / 2;

  if (data && data.unique)
    return (
      <div className="td-radial-heatmap">
        <div className="nd-radial-slider" key="radial-x">
          <div className="toggle-percentage">
            <div className="mr-2" onClick={handleToggleRadialSelect(false)} style={{ cursor: "pointer" }}>
              Students
            </div>
            <Form.Check checked={toggleRadial} onChange={handleToggleRadial} type="switch" id="custom-switch-2" />
            <div onClick={handleToggleRadialSelect(true)} style={{ cursor: "pointer" }}>
              Clicks
            </div>
          </div>
        </div>
        <div className="child-caption">DEBE Distribution</div>
<<<<<<< HEAD
        {donut ? (
          <div className="td-donut-chart" role="group" aria-label={`DEBE distribution: ${values.map(({ label, value }) => `${label} ${value}`).join(", ")}`}>
            <div className="td-donut-legend td-donut-legend-top">
              {values[0].label}<span style={{ backgroundColor: values[0].color }}>{getPercentage(values[0].value)}%</span>
            </div>
            <div className="td-donut-legend td-donut-legend-left">
              {values[1].label}<span style={{ backgroundColor: values[1].color }}>{getPercentage(values[1].value)}%</span>
            </div>
            <div className="td-donut-legend td-donut-legend-right">
              {values[2].label}<span style={{ backgroundColor: values[2].color }}>{getPercentage(values[2].value)}%</span>
            </div>
            <div className="td-donut-legend td-donut-legend-bottom">
              {values[3].label}<span style={{ backgroundColor: values[3].color }}>{getPercentage(values[3].value)}%</span>
            </div>
            <svg className="td-donut-svg" viewBox="0 0 100 100" aria-hidden="true">
              <circle cx="50" cy="50" r={radius} fill="none" stroke="#fff" strokeWidth="16" />
              {total > 0 && values.map((item) => {
                const length = (item.value / total) * drawableCircumference;
                const isActive = hoveredCategory === item.key || active[item.key] ||
                  (active.net_difficult && (item.key === "difficult" || item.key === "easy")) ||
                  (active.net_engaging && (item.key === "boring" || item.key === "engaging"));
                const segment = (
                  <circle
                    key={item.key}
                    cx="50"
                    cy="50"
                    r={radius}
                    fill="none"
                    stroke={item.color}
                    strokeWidth={hoveredCategory === item.key ? 18 : 16}
                    strokeDasharray={`${length} ${circumference - length}`}
                    strokeDashoffset={-offset}
                    opacity={isActive ? 1 : 0.25}
                    role="button"
                    tabIndex={0}
                    aria-label={`${item.label}: ${getPercentage(item.value)} percent, ${item.value}`}
                    onMouseEnter={() => setHoveredCategory(item.key)}
                    onMouseLeave={() => setHoveredCategory(null)}
                    onFocus={() => setHoveredCategory(item.key)}
                    onBlur={() => setHoveredCategory(null)}
                    onClick={() => setHoveredCategory(item.key)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setHoveredCategory(item.key);
                      }
                    }}
                    style={{ cursor: "pointer", transition: "stroke-width 160ms ease, opacity 160ms ease" }}
                  />
                );
                offset += length + segmentGap;
                return segment;
              })}
            </svg>
            <div className="td-donut-center">
              {hovered ? (
                <>
                  <span style={{ color: hovered.color }}>{hovered.label}</span>
                  <strong>{getPercentage(hovered.value)}%</strong>
                  <small>{hovered.value} {toggleRadial ? "clicks" : "students"}</small>
                </>
              ) : (
                <>
                  <span>TOTAL</span>
                  <strong>{toggleRadial ? total : studentTotal}</strong>
                  <small>{toggleRadial ? "Clicks" : "Students"}</small>
                </>
              )}
            </div>
          </div>
        ) : toggleRadial ? (
          <HeatmapSvg active={active} easyAll={data.radial.easy} boringAll={data.radial.boring} engagingAll={data.radial.engaging} difficultAll={data.radial.difficult} threshold={threshold} />
=======
        {toggleRadial ? (
          <DebeDonutChart active={active} easyAll={data.radial.easy} boringAll={data.radial.boring} engagingAll={data.radial.engaging} difficultAll={data.radial.difficult} threshold={threshold} />
>>>>>>> origin/main
        ) : (
          <DebeDonutChart students active={active} easyAll={data.unique.easy} boringAll={data.unique.boring} engagingAll={data.unique.engaging} difficultAll={data.unique.difficult} total={validResponses} threshold={threshold} />
        )}
      </div>
    );
  return null;
}

export default Radial;
