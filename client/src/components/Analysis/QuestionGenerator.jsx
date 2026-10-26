import useFeedback from "provider/feedback";
import React, { useState, useEffect } from "react";
import { Modal, Button, Form } from "react-bootstrap";
import { useFormik } from "formik";
import { useAuth } from "provider/auth";
import { useParams } from "react-router-dom";
import { FiArrowLeft, FiMaximize2 } from "react-icons/fi";

function ParticipationClusterPanel({ participation }) {
  if (!participation) return null;

  const groups = [
    { key: "noFeedback", label: "No feedback" },
    { key: "oneResponse", label: "1 response" },
    { key: "twoToThreeResponses", label: "2–3 responses" },
    { key: "fourOrMoreResponses", label: "4+ responses" },
  ];
  const renderFrequencyGroups = (data) => groups.map((group) => {
    const count = data.feedbackFrequency?.[group.key] || 0;
    const percentage = participation.watchedStudentCount > 0
      ? Math.round((count / participation.watchedStudentCount) * 100)
      : 0;

    return (
      <div className="ai-participation-group" key={group.key}>
        <div className="ai-participation-group-heading">
          <span>{group.label}</span>
          <strong>{count} <small>({percentage}%)</small></strong>
        </div>
        <div
          className="ai-participation-track"
          role="img"
          aria-label={`${group.label}: ${count} students, ${percentage}%`}
        >
          <span className={`ai-participation-fill ai-participation-${group.key}`} style={{ width: `${percentage}%` }} />
        </div>
      </div>
    );
  });

  const renderBusiestIntervals = (intervals) => (
    intervals && intervals.length > 0 ? (
      <ol className="ai-participation-peaks">
        {intervals.map((interval) => (
          <li key={interval.timeSegment}>
            <strong>{interval.timeSegment}</strong>
            <span>{interval.responseCount} responses · {interval.respondentCount} respondents</span>
          </li>
        ))}
      </ol>
    ) : (
      <p className="ai-participation-empty">No timestamped feedback in this period.</p>
    )
  );

  const renderPeriod = (title, data) => (
    <section className="ai-participation-period">
      <h6>{title}</h6>
      <div className="ai-participation-period-summary">
        <span><strong>{data.activeWatchedStudents}</strong> of {participation.watchedStudentCount} students gave feedback</span>
        <span><strong>{data.responseCount}</strong> total responses</span>
      </div>
      {renderFrequencyGroups(data)}
      {(data.anonymousRespondents > 0 || data.otherIdentifiedRespondents > 0 || data.unidentifiedResponses > 0) && (
        <p className="ai-participation-anonymous">
          Additional records not matched to the opened-lesson student list: {data.anonymousRespondents} anonymous respondent(s),
          {` ${data.otherIdentifiedRespondents} other identified respondent(s), ${data.unidentifiedResponses} unidentified response(s)`}.
        </p>
      )}
      <div className="ai-participation-peak-heading">Busiest 5-minute intervals</div>
      {renderBusiestIntervals(data.busiestIntervals)}
    </section>
  );

  return (
    <section className="ai-participation-panel" aria-label="Student feedback participation clusters">
      <div className="ai-participation-heading">
        <span className="ai-participation-icon" aria-hidden="true"><i className="fa fa-users" /></span>
        <div>
          <h5>Student participation clusters</h5>
          <p>Anonymous groups use 0, 1, 2–3, and 4+ responses per student; names and IDs are not displayed.</p>
        </div>
      </div>
      <p className="ai-participation-roster">
        Comparison group: <strong>{participation.watchedStudentCount} students who opened this lesson</strong>.
        This is the lesson viewer count, not the course enrollment total.
      </p>
      <div className="ai-participation-periods">
        {renderPeriod("Selected segment", participation.selectedRange)}
        {renderPeriod("Entire lesson", participation.wholeLesson)}
      </div>
    </section>
  );
}

function QuestionGenerator() {
  const { lesson, range, currentBookmark, setCurrentBookmark, questions, setQuestions } = useFeedback();
  const { request } = useAuth();
  const { id } = useParams();

  const lessonId = id || (lesson && lesson._id);

  const [aiFindings, setAiFindings] = useState([]);
  const [loadingAI, setLoadingAI] = useState(false);
  const [aiError, setAIError] = useState(null);
  const [aiInfo, setAIInfo] = useState(null);
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    if (!isExpanded) return undefined;

    const handleEscape = (event) => {
      if (event.key === "Escape") setIsExpanded(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [isExpanded]);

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
              participation: res.participation,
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

      <div className={`td-questions-container${isExpanded ? " td-panel-expanded" : ""}`}>
        <div className="td-qgat-container">
          <div className="td-qgat-header">
            <div className="td-qgat header-row">
              <div className="c1">No.</div>
              <div className="c2">Question (or finding) based on analysis</div>
              <div className="c3">What can be done?</div>
              <div className="c4">
                <div className="td-panel-header-actions">
                  <Button
                    type="button"
                    variant="light"
                    size="sm"
                    className="td-panel-expand-control"
                    title={isExpanded ? "Back to dashboard" : "Expand AI findings"}
                    aria-label={isExpanded ? "Back to dashboard" : "Expand AI findings"}
                    onClick={() => setIsExpanded((expanded) => !expanded)}
                  >
                    {isExpanded ? <><FiArrowLeft aria-hidden="true" /><span className="td-panel-back-label">Back to dashboard</span></> : <FiMaximize2 aria-hidden="true" />}
                  </Button>
                <div className="btn btn-none nd-btn-save" onClick={handleShowModal("add")}>
                  Add Question
                </div>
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
                <div className="c3 text-muted">Generating an AI recommendation from the video transcript and feedback...</div>
                <div className="c4">
                  <span className="badge badge-secondary p-1">Loading</span>
                </div>
              </div>
            ) : (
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
                  const topCategories = Object.entries(percentages)
                    .filter(([, percentage]) => Number(percentage) > 0)
                    .sort((first, second) => second[1] - first[1])
                    .slice(0, 2);
                  const topReasons = Object.entries(evidence.reasonCounts || {})
                    .filter(([, count]) => Number(count) > 0)
                    .sort((first, second) => second[1] - first[1])
                    .slice(0, 3);
                  const allReasons = Object.entries(evidence.reasonCounts || {})
                    .filter(([, count]) => Number(count) > 0)
                    .sort((first, second) => second[1] - first[1]);
                  const feedbackCategories = ["difficult", "easy", "boring", "engaging"];
                  const timelineChanges = Object.entries(evidence.percentagePointChangeFromPreviousWindow || {})
                    .filter(([, change]) => change !== null && change !== undefined && Number.isFinite(Number(change)));
                  const evidenceChecks = Array.isArray(item.evidenceValidation?.checked)
                    ? item.evidenceValidation.checked
                    : [];
                  const hasDetails = Boolean(
                    item.transcriptSummary ||
                    item.transcriptExcerpt ||
                    item.whyRecommended ||
                    item.expectedOutcome ||
                    item.evidence ||
                    item.evidenceValidation ||
                    item.participation
                  );

                  return (
                <div className="td-qgat ai-row-highlight" key={`ai-finding-${idx}`}>
                  <div className="c1" style={{ fontWeight: 700, color: "#4f46e5" }}>AI</div>
                  <div className="c2 ai-summary-column">
                    <div className="ai-summary-heading">
                      <span className="ai-summary-tag">AI FINDING</span>
                      <strong>{item.topic}</strong>
                      {item.timeSegment && <span className="ai-summary-segment">{item.timeSegment}</span>}
                    </div>
                    <ul className="ai-summary-list">
                      {item.observation && <li>{item.observation}</li>}
                      {!item.insufficient && topCategories.length > 0 && (
                        <li>
                          <strong>Feedback pattern:</strong>{" "}
                          {topCategories.map(([category, percentage]) => `${category}: ${percentage}%`).join("; ")}
                          {evidence.responseCount ? ` (${evidence.responseCount} responses)` : ""}
                        </li>
                      )}
                      {!item.insufficient && topReasons.length > 0 && (
                        <li>
                          <strong>Top reasons:</strong>{" "}
                          {topReasons.map(([reason, count]) => `${reason} (${count})`).join("; ")}
                        </li>
                      )}
                    </ul>
                    {hasDetails && (
                      <details className="ai-summary-details">
                        <summary>Transcript and analysis details</summary>
                        {!item.insufficient && (
                          <div className="ai-analysis-evidence">
                            <p><strong>Evidence considered for this finding and recommendation:</strong></p>
                            <p>
                              Feedback recorded in {item.timeSegment || "the selected interval"} is the source for the response totals and
                              reason patterns below. The recommendation is an AI interpretation of these signals, not a measured outcome.
                            </p>
                            {item.timestampAlignment && (
                              <p><strong>Time alignment:</strong> {item.timestampAlignment}</p>
                            )}
                            {item.provider && (
                              <p><strong>AI provider:</strong> {item.provider}</p>
                            )}
                            <p>
                              <strong>Response sample:</strong> {evidence.responseCount || 0} responses from {evidence.respondentCount || 0} identified respondents
                              {evidence.unidentifiedResponses ? `; ${evidence.unidentifiedResponses} responses could not be linked to an identified respondent` : ""}.
                            </p>
                            {(evidence.responseCount || 0) < 3 && (
                              <p className="ai-analysis-evidence-warning">
                                Limited sample: fewer than 3 responses were recorded in this interval; treat this as an early signal, not a class-wide conclusion.
                              </p>
                            )}
                            <p><strong>All reaction categories:</strong></p>
                            <ul>
                              {feedbackCategories.map((category) => (
                                <li key={`factor-${idx}-${category}`}>
                                  {category}: {counts[category] || 0} ({percentages[category] || 0}% of responses)
                                </li>
                              ))}
                            </ul>
                            {allReasons.length > 0 ? (
                              <>
                                <p><strong>All recorded feedback reasons:</strong></p>
                                <ul>
                                  {allReasons.map(([reason, count]) => (
                                    <li key={`factor-reason-${idx}-${reason}`}>{reason}: {count}</li>
                                  ))}
                                </ul>
                              </>
                            ) : (
                              <p><strong>Feedback reasons:</strong> No categorized sub-reasons were recorded.</p>
                            )}
                            <p><strong>Change from the previous interval:</strong></p>
                            {timelineChanges.length > 0 ? (
                              <ul>
                                {timelineChanges.map(([category, change]) => (
                                  <li key={`factor-change-${idx}-${category}`}>
                                    {category}: {change > 0 ? "+" : ""}{change} percentage points
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <p>No comparable previous interval is available.</p>
                            )}
                          </div>
                        )}
                        {item.transcriptSummary && <p><strong>Transcript context:</strong> {item.transcriptSummary}</p>}
                        {item.transcriptExcerpt
                          ? <p><strong>Timestamped transcript excerpt:</strong> {item.transcriptExcerpt}</p>
                          : !item.insufficient && <p><strong>Transcript evidence:</strong> No transcript was available for this interval, so the spoken topic cannot be confirmed.</p>}
                        {item.whyRecommended && <p><strong>Why this recommendation:</strong> {item.whyRecommended}</p>}
                        {Array.isArray(item.interventions) && item.interventions.length > 0 && (
                          <>
                            <p><strong>Suggested actions considered:</strong></p>
                            <ul>
                              {item.interventions.map((intervention, interventionIndex) => (
                                <li key={`detail-intervention-${idx}-${interventionIndex}`}>{intervention}</li>
                              ))}
                            </ul>
                          </>
                        )}
                        {item.expectedOutcome && <p><strong>Expected outcome:</strong> {item.expectedOutcome}</p>}
                        {item.evidenceValidation?.status === "source-linked" && (
                          <div className="ai-analysis-evidence-checks">
                            <strong>Evidence-link validation:</strong>
                            <ul>
                              {evidenceChecks.map((check, checkIndex) => (
                                <li key={`evidence-validation-${idx}-${checkIndex}`}>{check}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        <ParticipationClusterPanel participation={item.participation} />
                        {!item.insufficient && (
                          <p>
                            <strong>Evidence source:</strong> timestamped student feedback and transcript cues for this timeline interval. The system validates source linkage and required output fields; it does not independently prove the AI interpretation is correct.
                          </p>
                        )}
                      </details>
                    )}
                  </div>
                  <div className="c3 ai-summary-column ai-recommendation-column">
                    <span className="ai-recommendation-tag">
                      {item.insufficient ? "FEEDBACK NEEDED" : "AI RECOMMENDATION"}
                    </span>
                    {item.suggestion ? (
                      <ul className="ai-summary-list">
                        <li><strong>{item.suggestion}</strong></li>
                        {(Array.isArray(item.interventions) ? item.interventions : []).slice(0, 3).map((intervention, interventionIndex) => (
                          <li key={`intervention-${idx}-${interventionIndex}`}>{intervention}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="ai-summary-empty">More student feedback is needed before a recommendation can be made.</p>
                    )}
                  </div>
                  <div className="c4">
                    <span className="badge badge-info p-1" style={{ fontSize: "0.7rem" }}>
                      {item.insufficient ? "Insufficient data" : "AI Auto"}
                    </span>
                  </div>
                </div>
                  );
                })}
                </>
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
