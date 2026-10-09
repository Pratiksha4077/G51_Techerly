import React from "react";
import DebeDonutChart from "./Analysis/NewCharts/DebeDonutChart";

export default function HeatmapSvg({
  students = false,
  total = null,
  easy = 0,
  boring = 0,
  engaging = 0,
  difficult = 0,
  easyAll = 0,
  boringAll = 0,
  engagingAll = 0,
  difficultAll = 0,
  threshold = 50,
  active = {},
}) {
  return (
    <DebeDonutChart
      students={students}
      total={total}
      easyAll={easyAll || easy}
      boringAll={boringAll || boring}
      engagingAll={engagingAll || engaging}
      difficultAll={difficultAll || difficult}
      active={active}
    />
  );
}
