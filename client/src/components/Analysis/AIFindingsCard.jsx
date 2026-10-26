import React, { useState } from "react";

function AIFindingsCard({ data, loading, error }) {
  const [showWhy, setShowWhy] = useState({});

  const toggleWhy = (idx) => {
    setShowWhy((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  if (loading) {
    return (
      <div className="ai-findings-card ai-card-loading">
        <div className="ai-spinner" />
        <span>Analyzing timeline video content and student feedback...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="ai-findings-card ai-card-error">
        <i className="fa fa-exclamation-circle mr-2" />
        <span>{error}</span>
      </div>
    );
  }

  if (!data) return null;

  const findingsList = Array.isArray(data.findings) && data.findings.length > 0
    ? data.findings
    : data.finding
    ? [data.finding]
    : [];

  // Insufficient Data state
  if (data.insufficientData || !data.hasData || findingsList.length === 0) {
    return (
      <div className="ai-findings-card ai-card-insufficient">
        <div className="ai-card-header">
          <div className="ai-card-title">
            <i className="fa fa-robot mr-2" /> AI Finding & Recommendations
          </div>
          <div className="ai-card-subtitle">
            Video: <strong>{data.videoName || "Lecture"}</strong> | Segment: <strong>{data.timeSegment || "Selected Range"}</strong>
          </div>
        </div>
        <div className="ai-insufficient-body">
          <i className="fa fa-info-circle ai-info-icon" />
          <div>
            <strong>Insufficient Feedback Data</strong>
            <p className="mb-0">
              {data.message || "There is insufficient feedback data recorded for this video segment to generate an AI finding."}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="ai-findings-card">
      {/* Header */}
      <div className="ai-card-header">
        <div className="ai-card-title-group">
          <span className="ai-sparkle-icon">✨</span>
          <h4 className="ai-card-main-title">AI Finding & Recommendations</h4>
        </div>
        <div className="ai-meta-info">
          <span className="ai-meta-item">
            <i className="fa fa-video mr-1" /> {data.videoName}
          </span>
          <span className="ai-meta-divider">•</span>
          <span className="ai-meta-item">
            <i className="fa fa-clock mr-1" /> Timeline: <strong>{data.timeSegment}</strong>
          </span>
        </div>
      </div>

      {/* Multiple Findings List */}
      <div className="ai-card-body">
        {findingsList.map((item, idx) => {
          const evidence = item.evidence || {};
          const counts = evidence.counts || item.counts || { difficult: 0, easy: 0, boring: 0, engaging: 0 };
          const percentages = evidence.percentages || {};
          const reasonCounts = evidence.reasonCounts || evidence.reasons || {};
          const topReasons = Object.entries(reasonCounts)
            .sort((first, second) => second[1] - first[1])
            .slice(0, 3);
          const responseCount = evidence.responseCount ?? evidence.total ?? item.count ?? 0;
          const respondentCount = evidence.respondentCount ?? 0;
          const unidentifiedResponses = evidence.unidentifiedResponses ?? 0;
          const interventions = Array.isArray(item.interventions) ? item.interventions : [];
          const evidenceChecks = Array.isArray(item.evidenceValidation?.checked)
            ? item.evidenceValidation.checked
            : [];
          const recommendations = Array.isArray(item.recommendations) && item.recommendations.length > 0
            ? item.recommendations
            : item.suggestion
            ? [item.suggestion]
            : [];

          return (
            <div key={`card-finding-${idx}`} className="ai-finding-item mb-4 pb-3" style={{ borderBottom: idx < findingsList.length - 1 ? "1px solid #e2e8f0" : "none" }}>
              {/* Finding & Observation Block */}
              <div className="ai-block ai-finding-block">
                <div className="ai-block-label" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span>
                    <i className="fa fa-search mr-1" /> {item.title || `Finding ${idx + 1}`}
                  </span>
                  {item.topic && (
                    <span className="badge badge-light" style={{ fontSize: "0.75rem", border: "1px solid #cbd5e1" }}>
                      Topic: <strong>{item.topic}</strong>
                    </span>
                  )}
                </div>

                <div className="ai-observation-text mt-2" style={{ fontWeight: 600, fontSize: "0.95rem" }}>
                  «“{item.observation}”»
                </div>

                {(item.feedbackSummary || item.primaryReason) && (
                  <div className="mt-2" style={{ fontSize: "0.8rem", color: "#64748b", display: "flex", gap: "10px", flexWrap: "wrap" }}>
                    {item.feedbackSummary && (
                      <span className="badge badge-danger p-1" style={{ fontSize: "0.75rem" }}>
                        Evidence: {item.feedbackSummary}
                      </span>
                    )}
                    {item.primaryReason && (
                      <span>
                        Main reason: <em>"{item.primaryReason}"</em>
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Recommendations Block */}
              {recommendations.length > 0 && (
                <div className="ai-block ai-suggestion-block mt-3">
                  <div className="ai-block-label">
                    <i className="fa fa-lightbulb mr-1" /> Recommendations
                  </div>
                  {item.whyRecommended && (
                    <p className="ai-suggestion-text mt-2 mb-2">{item.whyRecommended}</p>
                  )}
                  <ul className="mb-0 mt-2 pl-3" style={{ color: "#064e3b", fontSize: "0.88rem" }}>
                    {recommendations.map((rec, rIdx) => (
                      <li key={`rec-item-${idx}-${rIdx}`} className="mb-1">
                        {rec}
                      </li>
                    ))}
                  </ul>
                  {interventions.length > 0 && (
                    <div className="mt-2">
                      <strong>Possible actions:</strong>
                      <ul className="mb-0 mt-1 pl-3" style={{ color: "#064e3b", fontSize: "0.88rem" }}>
                        {interventions.map((intervention, actionIdx) => (
                          <li key={`action-${idx}-${actionIdx}`}>{intervention}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {item.expectedOutcome && (
                    <p className="ai-suggestion-text mt-2 mb-0">
                      <strong>Expected outcome:</strong> {item.expectedOutcome}
                    </p>
                  )}
                </div>
              )}

              <div className="ai-drawer ai-evidence-drawer mt-3">
                <div className="ai-drawer-header">
                  <i className="fa fa-database mr-1" /> Evidence and validation
                </div>
                <p className="ai-drawer-content mb-2">
                  This finding is linked to recorded feedback from {item.timeSegment || data.timeSegment || "the selected timeline"}.
                  The counts and transcript excerpt below are supplied by the server, not generated by the AI.
                </p>
                {item.evidenceValidation?.status === "source-linked" && (
                  <div className="ai-evidence-checks mb-2">
                    <strong><i className="fa fa-check-circle mr-1" />Source-link checks passed</strong>
                    <ul className="mb-0 mt-1 pl-3">
                      {evidenceChecks.map((check, checkIdx) => (
                        <li key={`evidence-check-${idx}-${checkIdx}`}>{check}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {responseCount < 3 && (
                  <p className="ai-evidence-warning mb-2" role="note">
                    Limited sample: only {responseCount} feedback response{responseCount === 1 ? "" : "s"} in this interval.
                    Treat this as an early signal, not a class-wide conclusion.
                  </p>
                )}

                <div className="ai-evidence-grid">
                  <div className="ai-evidence-stat">
                    <span className="stat-label">Timeline segment</span>
                    <span className="stat-value">{item.timeSegment || data.timeSegment}</span>
                  </div>
                  <div className="ai-evidence-stat">
                    <span className="stat-label">Feedback responses</span>
                    <span className="stat-value">{responseCount}</span>
                  </div>
                  <div className="ai-evidence-stat">
                    <span className="stat-label">Identified respondents</span>
                    <span className="stat-value">{respondentCount}</span>
                  </div>
                  {unidentifiedResponses > 0 && (
                    <div className="ai-evidence-stat">
                      <span className="stat-label">Unidentified responses</span>
                      <span className="stat-value">{unidentifiedResponses}</span>
                    </div>
                  )}
                </div>

                <div className="ai-feedback-counts-row mt-2">
                  {["difficult", "easy", "boring", "engaging"].map((category) => (
                    <div key={`evidence-${idx}-${category}`} className={`count-badge count-${category}`}>
                      <span className="count-name">{category}</span>
                      <span className="count-num">
                        {counts[category] || 0}
                        {percentages[category] !== undefined ? ` (${percentages[category]}%)` : ""}
                      </span>
                    </div>
                  ))}
                </div>

                {topReasons.length > 0 && (
                  <div className="ai-evidence-reasons mt-2">
                    <strong>Most common feedback reasons:</strong>
                    <ul className="mb-0 mt-1 pl-3">
                      {topReasons.map(([reason, count]) => (
                        <li key={`reason-${idx}-${reason}`}>{reason} ({count})</li>
                      ))}
                    </ul>
                  </div>
                )}

                {item.transcriptExcerpt ? (
                  <div className="ai-transcript-evidence mt-2">
                    <strong>Timestamped transcript excerpt:</strong>
                    <p className="mb-0 mt-1">{item.transcriptExcerpt}</p>
                    {item.transcriptSummary && (
                      <p className="ai-evidence-limitation mb-0 mt-2">
                        <strong>AI summary of excerpt:</strong> {item.transcriptSummary}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="ai-evidence-warning mt-2 mb-0">
                    No transcript was available for this interval. The topic cannot be confirmed from lecture speech.
                  </p>
                )}

              </div>

              {/* Action Controls for this Finding */}
              <div className="ai-card-controls mt-2">
                <button
                  type="button"
                  className={`btn btn-sm ${showWhy[idx] ? "btn-info" : "btn-outline-info"}`}
                  onClick={() => toggleWhy(idx)}
                >
                  <i className="fa fa-question-circle mr-1" /> Why am I seeing this?
                </button>

              </div>

              {/* "Why am I seeing this?" Explanation Drawer */}
              {showWhy[idx] && (
                <div className="ai-drawer ai-why-drawer mt-2">
                  <div className="ai-drawer-header">
                    <i className="fa fa-info-circle mr-1" /> Pedagogical Rationale
                  </div>
                  <p className="ai-drawer-content mb-0">
                    This finding and recommendations were synthesized from student feedback reactions (
                    {item.feedbackSummary || "recorded responses"}) connecting to "{item.topic || data.topic}" during the {data.timeSegment} video timeline.
                  </p>
                </div>
              )}

            </div>
          );
        })}
      </div>
    </div>
  );
}

export default AIFindingsCard;
