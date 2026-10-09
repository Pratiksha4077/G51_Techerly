import React from "react";
import { fireEvent, render } from "@testing-library/react";
import Radial from "./Radial";

jest.mock("provider/feedback", () => ({
  __esModule: true,
  default: () => ({
    data: {
      unique: { users: 10, difficult: 2, boring: 4, engaging: 1, easy: 3 },
      radial: { difficult: 2, boring: 4, engaging: 1, easy: 3 },
    },
    lesson: { watched: Array(10).fill("student") },
    activated: [],
  }),
}));

describe("DEBE distribution donut hover", () => {
  it.each([
    ["Difficult", "20%", "2 students"],
    ["Boring", "40%", "4 students"],
    ["Engaging", "10%", "1 students"],
    ["Easy", "30%", "3 students"],
  ])("shows %s count and percentage, then resets on mouse leave", (category, percentage, count) => {
    const { container, getByRole } = render(<Radial donut />);
    const center = container.querySelector(".td-donut-center");
    const segment = getByRole("button", { name: new RegExp(`^${category}:`) });

    expect(center).toHaveTextContent("TOTAL10Students");

    fireEvent.mouseEnter(segment);
    expect(center).toHaveTextContent(`${category}${percentage}${count}`);

    fireEvent.mouseLeave(segment);
    expect(center).toHaveTextContent("TOTAL10Students");
  });

  it("keeps white gaps and outside percentages during hover and Students/Clicks switching", () => {
    const { container, getByRole } = render(<Radial donut />);
    const track = container.querySelector(".td-donut-svg > circle");
    const segments = Array.from(container.querySelectorAll(".td-donut-svg circle[role='button']"));
    const outsideLabels = Array.from(container.querySelectorAll(".td-donut-legend span")).map((label) => label.textContent);
    const originalDashArrays = segments.map((segment) => segment.getAttribute("stroke-dasharray"));
    const firstDashOffset = segments[0].getAttribute("stroke-dashoffset");

    expect(track).toHaveAttribute("stroke", "#fff");
    expect(segments).toHaveLength(4);
    expect(Number(firstDashOffset)).toBeLessThan(0);

    fireEvent.mouseEnter(segments[0]);
    expect(segments.map((segment) => segment.getAttribute("stroke-dasharray"))).toEqual(originalDashArrays);
    expect(Array.from(container.querySelectorAll(".td-donut-legend span")).map((label) => label.textContent)).toEqual(outsideLabels);

    fireEvent.click(getByRole("checkbox"));
    expect(container.querySelector(".td-donut-center")).toHaveTextContent("TOTAL10Clicks");
    expect(segments.map((segment) => segment.getAttribute("stroke-dasharray"))).toEqual(originalDashArrays);
    expect(Array.from(container.querySelectorAll(".td-donut-legend span")).map((label) => label.textContent)).toEqual(outsideLabels);
  });
});
