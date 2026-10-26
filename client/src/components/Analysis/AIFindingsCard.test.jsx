import React from "react";
import { render, screen } from "@testing-library/react";
import AIFindingsCard from "./AIFindingsCard";

const analysis = {
  success: true,
  hasData: true,
  timeSegment: "00:00-05:00",
  findings: [
    {
      title: "Concept is difficult",
      topic: "Fractions",
      timeSegment: "00:00-05:00",
      observation: "Several responses indicated difficulty.",
      suggestion: "Add a worked example.",
      whyRecommended: "Difficulty responses were recorded in this interval.",
      expectedOutcome: "Students may follow the steps more easily.",
      transcriptExcerpt: "[00:30-00:45] Introducing fractions.",
      transcriptSummary: "The lecture introduces fractions.",
      evidence: {
        responseCount: 2,
        respondentCount: 2,
        unidentifiedResponses: 0,
        counts: { difficult: 2, easy: 0, boring: 0, engaging: 0 },
        percentages: { difficult: 100, easy: 0, boring: 0, engaging: 0 },
        reasonCounts: { "Missing basics / prerequisite background": 2 },
      },
      evidenceValidation: {
        status: "source-linked",
        checked: ["Finding references a valid timeline window with recorded feedback."],
        limitation: "The interpretation still needs teacher review.",
      },
    },
  ],
};

describe("AIFindingsCard evidence", () => {
  it("shows source-linked evidence under the finding and recommendation", () => {
    render(<AIFindingsCard data={analysis} />);

    expect(screen.getByText("Concept is difficult")).toBeInTheDocument();
    expect(screen.getByText("Add a worked example.")).toBeInTheDocument();
    expect(screen.getByText("Evidence and validation")).toBeInTheDocument();
    expect(screen.getByText("Finding references a valid timeline window with recorded feedback.")).toBeInTheDocument();
    expect(screen.getByText("[00:30-00:45] Introducing fractions.")).toBeInTheDocument();
    expect(screen.getByText("Missing basics / prerequisite background (2)")).toBeInTheDocument();
    expect(screen.queryByText("The interpretation still needs teacher review.")).not.toBeInTheDocument();
  });

  it("warns when the finding is based on fewer than three responses", () => {
    render(<AIFindingsCard data={analysis} />);

    expect(screen.getByText(/Limited sample: only 2 feedback responses/)).toBeInTheDocument();
  });
});
