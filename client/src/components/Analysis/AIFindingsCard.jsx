import React, { useState } from "react";

function AIFindingsCard({ data, loading, error }) {
  const [showWhy, setShowWhy] = useState({});
  const [showEvidence, setShowEvidence] = useState({});

  const toggleWhy = (idx) => {
    setShowWhy((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const toggleEvidence = (idx) => {
    setShowEvidence((prev) => ({ ...prev, [idx]: !prev[idx] }));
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
          const counts = item.counts || { difficult: 0, easy: 0, boring: 0, engaging: 0 };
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
                  <ul className="mb-0 mt-2 pl-3" style={{ color: "#064e3b", fontSize: "0.88rem" }}>
                    {recommendations.map((rec, rIdx) => (
                      <li key={`rec-item-${idx}-${rIdx}`} className="mb-1">
                        {rec}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Action Controls for this Finding */}
              <div className="ai-card-controls mt-2">
                <button
                  type="button"
                  className={`btn btn-sm ${showWhy[idx] ? "btn-info" : "btn-outline-info"}`}
                  onClick={() => toggleWhy(idx)}
                >
                  <i className="fa fa-question-circle mr-1" /> Why am I seeing this?
                </button>

                <button
                  type="button"
                  className={`btn btn-sm ${showEvidence[idx] ? "btn-secondary" : "btn-outline-secondary"}`}
                  onClick={() => toggleEvidence(idx)}
                >
                  <i className="fa fa-chart-bar mr-1" /> {showEvidence[idx] ? "Hide Evidence" : "View Evidence"}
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

              {/* "View Evidence" Supporting Data Drawer */}
              {showEvidence[idx] && (
                <div className="ai-drawer ai-evidence-drawer mt-2">
                  <div className="ai-drawer-header">
                    <i className="fa fa-database mr-1" /> Supporting Timeline Feedback Data
                  </div>

                  <div className="ai-evidence-grid">
                    <div className="ai-evidence-stat">
                      <span className="stat-label">Timeline Segment</span>
                      <span className="stat-value">{data.timeSegment}</span>
                    </div>
                    <div className="ai-evidence-stat">
                      <span className="stat-label">Identified Topic</span>
                      <span className="stat-value">{item.topic || data.topic}</span>
                    </div>
                    <div className="ai-evidence-stat">
                      <span className="stat-label">Primary Reason</span>
                      <span className="stat-value">{item.primaryReason || "N/A"}</span>
                    </div>
                  </div>

                  <div className="ai-feedback-counts-row mt-2">
                    <div className="count-badge count-difficult">
                      <span className="count-name">Difficult</span>
                      <span className="count-num">{counts.difficult}</span>
                    </div>
                    <div className="count-badge count-easy">
                      <span className="count-name">Easy</span>
                      <span className="count-num">{counts.easy}</span>
                    </div>
                    <div className="count-badge count-boring">
                      <span className="count-name">Boring</span>
                      <span className="count-num">{counts.boring}</span>
                    </div>
                    <div className="count-badge count-engaging">
                      <span className="count-name">Engaging</span>
                      <span className="count-num">{counts.engaging}</span>
                    </div>
                  </div>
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
