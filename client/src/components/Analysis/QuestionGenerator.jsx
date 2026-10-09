import useFeedback from "provider/feedback";
import React, { useState, useEffect } from "react";
import { Modal, Button, Form } from "react-bootstrap";
import { useFormik } from "formik";
import { useAuth } from "provider/auth";
import { useParams } from "react-router-dom";

function QuestionGenerator() {
  const { lesson, range, currentBookmark, setCurrentBookmark, questions, setQuestions } = useFeedback();
  const { request } = useAuth();
  const { id } = useParams();

  const lessonId = id || (lesson && lesson._id);

  const [aiFindings, setAiFindings] = useState([]);
  const [loadingAI, setLoadingAI] = useState(false);
  const [aiError, setAIError] = useState(null);
  const [aiInfo, setAIInfo] = useState(null);

  const [showModal, setShowModal] = useState({
    add: false,
    edit: false,
    delete: false,
  });

  const handleCloseModal = () => {
    setShowModal({ add: false, edit: false, delete: false });
  };

  // Fetch AI Findings & Suggestions dynamically whenever the timeline range (timestamp) changes
  useEffect(() => {
    if (!lessonId || !range) return;

    setLoadingAI(true);
    setAIError(null);
    setAIInfo(null);
    setAiFindings([]);
    const minVal = range[0] || 0;
    const maxVal = range[1] || (lesson ? lesson.minutes : 0);
    let active = true;

    request("GET", `/lessons/${lessonId}/ai-analysis?min=${minVal}&max=${maxVal}`)
      .then(({ data: res }) => {
        if (!active) return;
        if (res && res.success && res.insufficientData) {
          setAiFindings([
            {
              topic: res.topic || "No finding generated",
              observation: res.message || "There is not enough student feedback in this segment to generate an AI finding.",
              suggestion: null,
              timeSegment: res.timeSegment,
              insufficient: true,
            },
          ]);
        } else {
          const findings = Array.isArray(res?.findings) ? res.findings : (res?.finding ? [res.finding] : []);
          if (res?.success && findings.length > 0) {
            setAiFindings(findings);
          } else if (res?.success && res.noSignificantPattern) {
            setAIInfo(res.message || "The AI did not identify a sufficiently supported pattern in this segment.");
          } else {
            setAIError(res?.message || "AI analysis is unavailable for this segment.");
          }
        }
      })
      .catch((err) => {
        if (active) setAIError(err?.response?.data?.message || "Unable to load AI recommendations.");
      })
      .finally(() => {
        if (active) setLoadingAI(false);
      });

    return () => {
      active = false;
    };
  }, [range, lessonId, lesson, request]);

  const addFormik = useFormik({
    initialValues: {
      name: "",
      action: "",
    },
    onSubmit: (values, { resetForm }) => {
      if (currentBookmark) {
        request("PUT", `/lessons/bookmark/${currentBookmark._id}/add-question`, {
          question: {
            name: values.name,
            action: values.action,
          },
        });

        setCurrentBookmark((s) => {
          return {
            ...s,
            questions: [...(s.questions || []), values],
          };
        });
      } else {
        setQuestions((s) => [...s, values]);
      }

      resetForm();
      handleCloseModal();
    },
  });

  const editFormik = useFormik({
    initialValues: {
      name: "",
      action: "",
    },
    onSubmit: (values, { resetForm }) => {
      if (currentBookmark) {
        setCurrentBookmark((cb) => {
          const result = Array.from(cb.questions || []);

          if (result) {
            const r = result[showModal.edit];
            if (r) {
              result[showModal.edit] = { ...r, ...values };
            }
          }

          request("PUT", `/lessons/bookmark/${currentBookmark._id}/edit-questions`, {
            questions: result,
          });

          return { ...cb, questions: result };
        });
      } else {
        setQuestions((qs) => {
          const result = Array.from(qs);
          if (result) {
            const r = result[showModal.edit];
            if (r) {
              result[showModal.edit] = { ...r, ...values };
            }
            return result;
          }
          return qs;
        });
      }

      resetForm();
      handleCloseModal();
    },
  });

  const handleDeleteSubmit = (e) => {
    e.preventDefault();

    if (currentBookmark) {
      setCurrentBookmark((cb) => {
        const result = Array.from(cb.questions || []);

        if (result) {
          result.splice(showModal.delete, 1);
        }

        request("PUT", `/lessons/bookmark/${currentBookmark._id}/edit-questions`, {
          questions: result,
        });

        return { ...cb, questions: result };
      });
    } else {
      setQuestions((qs) => {
        const result = Array.from(qs);
        if (result) {
          result.splice(showModal.delete, 1);
          return result;
        }
        return qs;
      });
    }

    handleCloseModal();
  };

  const handleShowModal = (type, id) => (e) => {
    e.preventDefault();

    if (type === "add") {
      setShowModal({ add: true, edit: false, delete: false });
    } else if (type === "edit") {
      let v;
      if (currentBookmark && currentBookmark.questions) {
        v = currentBookmark.questions[id];
      } else {
        v = questions[id];
      }
      setShowModal({ add: false, delete: false, edit: id });
      editFormik.setValues({ ...v });
    } else if (type === "delete") {
      setShowModal({ add: false, edit: false, delete: id });
    }
  };

  const manualQuestions = currentBookmark ? currentBookmark.questions || [] : questions;

  return (
    <>
      <Modal centered show={showModal.add} onHide={handleCloseModal}>
        <Modal.Header closeButton>
          <Modal.Title>Add question or finding</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group controlId="add-question-name">
              <Form.Label>Enter your question or finding here</Form.Label>
              <Form.Control as="textarea" onChange={addFormik.handleChange} value={addFormik.values.name} name="name" type="text" />
            </Form.Group>
            <Form.Group controlId="add-question-action">
              <Form.Label>Enter your thoughts about what can be done based on above</Form.Label>
              <Form.Control as="textarea" onChange={addFormik.handleChange} value={addFormik.values.action} name="action" type="text" />
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleCloseModal}>
            Close
          </Button>
          <Button variant="primary" onClick={addFormik.handleSubmit}>
            Save Changes
          </Button>
        </Modal.Footer>
      </Modal>

      <Modal centered show={showModal.edit !== false} onHide={handleCloseModal}>
        <Modal.Header closeButton>
          <Modal.Title>Edit question</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group controlId="edit-question-name">
              <Form.Label>Enter your question or finding here</Form.Label>
              <Form.Control as="textarea" onChange={editFormik.handleChange} value={editFormik.values.name} name="name" type="text" />
            </Form.Group>
            <Form.Group controlId="edit-question-action">
              <Form.Label>Enter your thoughts about what can be done based on above</Form.Label>
              <Form.Control as="textarea" onChange={editFormik.handleChange} value={editFormik.values.action} name="action" type="text" />
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleCloseModal}>
            Close
          </Button>
          <Button variant="primary" onClick={editFormik.handleSubmit}>
            Save Changes
          </Button>
        </Modal.Footer>
      </Modal>

      <Modal centered show={showModal.delete !== false} onHide={handleCloseModal}>
        <Modal.Header closeButton>
          <Modal.Title className="text-danger">Delete question</Modal.Title>
        </Modal.Header>
        <Modal.Body className="text-center">
          <h5 className="mb-0 text-danger">Are you sure you want to delete this?</h5>
          <p className="text-muted">Note: This action cannot be reverted</p>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleCloseModal}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleDeleteSubmit}>
            Confirm Delete
          </Button>
        </Modal.Footer>
      </Modal>

      <div className="td-questions-container">
        <div className="td-qgat-container">
          <div className="td-qgat-header">
            <div className="td-qgat header-row">
              <div className="c1">No.</div>
              <div className="c2">Question (or finding) based on analysis</div>
              <div className="c3">What can be done?</div>
              <div className="c4">
                <div className="btn btn-none nd-btn-save" onClick={handleShowModal("add")}>
                  Add Question
                </div>
              </div>
            </div>
          </div>
          <div className="td-qgat-rows">
            {/* AI Generated Finding Rows for Selected Timestamp */}
            {loadingAI ? (
              <div className="td-qgat ai-row-loading">
                <div className="c1">AI</div>
                <div className="c2 text-muted">
                  <i className="fa fa-spinner fa-spin mr-1" /> Analyzing timeline video content & student feedback...
                </div>
<<<<<<< HEAD
                <div className="c3 text-muted">Generating an AI recommendation from the video transcript and feedback...</div>
=======
                <div className="c3 text-muted">Generating timeline findings & recommendations...</div>
>>>>>>> origin/main
                <div className="c4">
                  <span className="badge badge-secondary p-1">Loading</span>
                </div>
              </div>
            ) : (
<<<<<<< HEAD
                <>
                {aiError && (
                  <div className="td-qgat ai-row-loading" key="ai-finding-error">
                    <div className="c1" style={{ fontWeight: 700 }}>AI</div>
                    <div className="c2 text-muted">{aiError}</div>
                    <div className="c3 text-muted">No generated recommendation is available for this segment.</div>
                    <div className="c4"><span className="badge badge-secondary p-1">Unavailable</span></div>
                  </div>
                )}
                {aiInfo && (
                  <div className="td-qgat ai-row-loading" key="ai-finding-info">
                    <div className="c1" style={{ fontWeight: 700 }}>AI</div>
                    <div className="c2 text-muted">No sufficiently supported finding</div>
                    <div className="c3 text-muted">{aiInfo}</div>
                    <div className="c4"><span className="badge badge-secondary p-1">No pattern</span></div>
                  </div>
                )}
                {aiFindings.map((item, idx) => {
                  const evidence = item.evidence || {};
                  const counts = evidence.counts || {};
                  const percentages = evidence.percentages || {};
                  const categorySummary = ["difficult", "easy", "boring", "engaging"]
                    .map((category) => `${category}: ${counts[category] || 0} (${percentages[category] || 0}%)`)
                    .join("; ");
                  const reasons = Object.entries(evidence.reasonCounts || {})
                    .map(([reason, count]) => `${reason} (${count})`)
                    .join("; ");
                  const trend = Object.entries(evidence.percentagePointChangeFromPreviousWindow || {})
                    .filter(([, change]) => change !== null && change !== 0)
                    .map(([category, change]) => `${category} ${change > 0 ? "+" : ""}${change} percentage points`)
                    .join("; ");

                  return (
                <div className="td-qgat ai-row-highlight" key={`ai-finding-${idx}`}>
                  <div className="c1" style={{ fontWeight: 700, color: "#4f46e5" }}>AI</div>
                  <div className="c2" style={{ fontWeight: 500, color: "#1e1b4b" }}>
                      <div>
                        <span style={{ fontSize: "0.72rem", background: "#e0e7ff", color: "#3730a3", padding: "2px 6px", borderRadius: "4px", marginRight: "6px", fontWeight: 700 }}>
                          AI FINDING
                        </span>
                        <strong>Topic: {item.topic}</strong> | Segment: {item.timeSegment}
                      </div>
                      <div><strong>Observation:</strong> {item.observation}</div>
                      {!item.insufficient && item.transcriptSummary && (
                        <div><strong>Transcript context:</strong> {item.transcriptSummary}</div>
                      )}
                      {item.transcriptExcerpt && (
                        <div><strong>Transcript excerpt:</strong> {item.transcriptExcerpt}</div>
                      )}
                      {!item.insufficient && (
                        <div>
                          <strong>Supporting evidence:</strong> {evidence.responseCount || 0} feedback responses; {evidence.respondentCount || 0} identified respondents
                          {evidence.unidentifiedResponses ? `; ${evidence.unidentifiedResponses} responses without respondent IDs` : ""}. {categorySummary}
                          {reasons ? `; reasons: ${reasons}` : ""}
                          {trend ? `; change from previous interval: ${trend}` : ""}
                        </div>
                      )}
                      {!item.insufficient && !item.transcriptExcerpt && (
                        <div><strong>Transcript alignment:</strong> {item.timestampAlignment}</div>
                      )}
                  </div>
                  <div className="c3" style={{ color: "#064e3b" }}>
                    <span style={{ fontSize: "0.72rem", background: "#d1fae5", color: "#065f46", padding: "2px 6px", borderRadius: "4px", marginRight: "6px", fontWeight: 700 }}>
                        {item.insufficient ? "FEEDBACK NEEDED" : "AI RECOMMENDATION"}
                    </span>
                      {item.suggestion ? (
                        <>
                          <div><strong>Recommendation:</strong> {item.suggestion}</div>
                          {item.whyRecommended && <div><strong>Why recommended:</strong> {item.whyRecommended}</div>}
                          {Array.isArray(item.interventions) && item.interventions.length > 0 && (
                            <div><strong>Suggested intervention:</strong> {item.interventions.join("; ")}</div>
                          )}
                          {item.expectedOutcome && <div><strong>Expected outcome:</strong> {item.expectedOutcome}</div>}
                          <div><strong>Relevant video segment:</strong> {item.timeSegment}</div>
                        </>
                      ) : (
                        <div>No AI recommendation: this segment needs more student feedback.</div>
                      )}
                  </div>
                  <div className="c4">
                      <span className="badge badge-info p-1" style={{ fontSize: "0.7rem" }}>
                        {item.insufficient ? "Insufficient data" : item.provider === "huggingface" ? "HF AI" : "Gemini AI"}
                      </span>
                  </div>
                </div>
                  );
                })}
                </>
=======
              aiFindings.map((item, idx) => {
                if (item.insufficient) {
                  return (
                    <div className="td-qgat ai-row-highlight" key={`ai-finding-insufficient-${idx}`}>
                      <div className="c1" style={{ fontWeight: 700, color: "#64748b" }}>AI</div>
                      <div className="c2" style={{ color: "#64748b", fontStyle: "italic", fontSize: "0.82rem" }}>
                        <i className="fa fa-info-circle mr-1" /> {item.observation}
                      </div>
                      <div className="c3" style={{ color: "#64748b", fontSize: "0.82rem" }}>
                        {item.suggestion}
                      </div>
                      <div className="c4">
                        <span className="badge badge-light p-1" style={{ fontSize: "0.7rem", color: "#64748b", border: "1px solid #cbd5e1" }}>No Data</span>
                      </div>
                    </div>
                  );
                }

                return (
                  <div className="td-qgat ai-row-highlight" key={`ai-finding-${idx}`} style={{ borderLeft: "3px solid #4f46e5", padding: "8px 4px" }}>
                    <div className="c1" style={{ fontWeight: 700, color: "#4f46e5" }}>
                      AI
                    </div>
                    <div className="c2" style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                        <span style={{ fontSize: "0.72rem", background: "#e0e7ff", color: "#3730a3", padding: "2px 7px", borderRadius: "4px", fontWeight: 700 }}>
                          {item.title || `Finding ${idx + 1}`}
                        </span>
                        {item.topic && (
                          <span style={{ fontSize: "0.72rem", background: "#f1f5f9", color: "#334155", padding: "2px 6px", borderRadius: "4px", fontWeight: 600 }}>
                            Topic: <strong>{item.topic}</strong>
                          </span>
                        )}
                      </div>
                      <div style={{ color: "#1e1b4b", fontWeight: 600, fontSize: "0.82rem", lineHeight: 1.35 }}>
                        {item.observation}
                      </div>
                      {(item.feedbackSummary || item.primaryReason) && (
                        <div style={{ fontSize: "0.72rem", color: "#64748b", display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", marginTop: "2px" }}>
                          {item.feedbackSummary && (
                            <span style={{ color: "#dc2626", fontWeight: 600, background: "#fef2f2", padding: "1px 6px", borderRadius: "3px", border: "1px solid #fecaca" }}>
                              Feedback: {item.feedbackSummary}
                            </span>
                          )}
                          {item.primaryReason && (
                            <span style={{ color: "#475569" }}>
                              Main reason: <em>"{item.primaryReason}"</em>
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="c3" style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        <span style={{ fontSize: "0.72rem", background: "#d1fae5", color: "#065f46", padding: "2px 7px", borderRadius: "4px", fontWeight: 700 }}>
                          RECOMMENDATION
                        </span>
                      </div>
                      {Array.isArray(item.recommendations) && item.recommendations.length > 0 ? (
                        <ul style={{ margin: 0, paddingLeft: "16px", color: "#064e3b", fontSize: "0.8rem", lineHeight: 1.4 }}>
                          {item.recommendations.map((rec, rIdx) => (
                            <li key={`rec-${idx}-${rIdx}`} style={{ marginBottom: "2px" }}>
                              {rec}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <div style={{ color: "#064e3b", fontSize: "0.8rem", lineHeight: 1.4 }}>
                          {item.suggestion}
                        </div>
                      )}
                    </div>
                    <div className="c4">
                      <span className="badge badge-info p-1" style={{ fontSize: "0.7rem" }}>AI Auto</span>
                    </div>
                  </div>
                );
              })
>>>>>>> origin/main
            )}

            {/* Manually Added Questions */}
            {manualQuestions.map((question, k) => {
              const rowNum = k + 1;
              return (
                <div className="td-qgat" key={k}>
                  <div className="c1">{rowNum}</div>
                  <div className="c2">{question.name}</div>
                  <div className="c3">{question.action}</div>
                  <div className="c4">
                    <div title="Edit" className="btn btn-sm btn-edit mr-2" onClick={handleShowModal("edit", k)}>
                      <i className="fas fa-pen" />
                    </div>
                    <div title="Delete" className="btn btn-sm btn-delete" onClick={handleShowModal("delete", k)}>
                      <i className="fas fa-trash" />
                    </div>
                  </div>
                </div>
              );
            })}

            {aiFindings.length === 0 && manualQuestions.length === 0 && !loadingAI && !aiError && !aiInfo && (
              <div className="td-qgat text-center text-muted p-2">
                No questions or findings added yet. Click "Add Question" to add manually.
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

function QuestionGeneratorBasic() {
  return (
    <div className="td-questions-container">
      <div className="table-responsive">
        <table className="table table-sm table-bordered table-light td-table">
          <thead>
            <tr key={-1}>
              <th width="5%">#</th>
              <th width="40%">Questions or findings based on analysis</th>
              <th width="40%">What can be done?</th>
              <th width="15%" className="text-center">
                <Button size="sm" variant="none" className="nd-btn-action ml-auto">
                  New Question
                </Button>
              </th>
            </tr>
          </thead>
          <tbody />
        </table>
      </div>
    </div>
  );
}

export { QuestionGeneratorBasic };

export default QuestionGenerator;
