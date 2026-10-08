const Feedback = require("../database/models/feedback");
const Lesson = require("../database/models/lesson");
const Bookmark = require("../database/models/bookmark");
const { isValidObjectId } = require("../handlers/misc");
const { extractVideoId } = require("../utils/youtube");

let YoutubeTranscript;
try {
  YoutubeTranscript = require("youtube-transcript").YoutubeTranscript;
} catch (_) {
  YoutubeTranscript = null;
}

const reasonLabelMap = {
  // Difficult
  "ne-exp": "Not enough explanation / examples",
  "ne-bg": "Missing basics / prerequisite background",
  "co-difficult": "Content is too difficult",
  "lang-barrier": "Complex terms (jargon)",
  "unclear-pres": "Unclear or cluttered presentation",
  "too-fast": "Too fast pacing",

  // Easy
  "good-exp": "Good explanation",
  "ak-co": "Already know this concept",
  "easy-co": "Easy concept",
  "teacher-easy": "Neat presentation",

  // Boring
  "too-difficult": "Too difficult for me",
  "too-easy": "Too easy for me",
  "co-boring": "Boring topic",
  "co-not-meaningful": "Not meaningful content",
  "pres-style": "Presentation style",
  "too-slow-repetitive": "Too slow or repetitive teaching",

  // Engaging
  "interesting-egs": "Interesting examples (applications)",
  "interesting-topic": "Interesting topic",
  "intellectually-chlg": "Intellectually challenging",
};

/**
 * Format total seconds into MM:SS label
 */
function formatTime(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.floor(totalSeconds % 60);
  return `${mins < 10 ? "0" : ""}${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

/**
 * Fetch transcript entries for the specific video timeline segment
 */
async function getTranscriptSnippet(videoId, startSec, endSec) {
  if (!YoutubeTranscript || !videoId) return { text: "", entries: [] };
  try {
    let transcript = null;
    try {
      transcript = await YoutubeTranscript.fetchTranscript(videoId, { lang: "en" });
    } catch (_) {
      transcript = await YoutubeTranscript.fetchTranscript(videoId);
    }

    if (!Array.isArray(transcript) || transcript.length === 0) {
      return { text: "", entries: [] };
    }

    const slice = transcript.filter((entry) => {
      const entryStart = entry.offset / 1000;
      const entryEnd = entryStart + (entry.duration / 1000 || 4);
      return entryStart < endSec && entryEnd > startSec;
    });

    if (slice.length === 0) return { text: "", entries: [] };
    const text = slice.map((e) => e.text).join(" ").trim();
    return { text, entries: slice };
  } catch (err) {
    return { text: "", entries: [] };
  }
}

/**
 * Clean and normalize lesson titles
 */
function cleanLessonTitle(rawName) {
  if (!rawName || typeof rawName !== "string") return "Lecture Topic";
  return rawName
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\b(video|lecture|class|part\s*\d+|session\s*\d+|tutorial)\b/gi, "")
    .trim();
}

/**
 * Identify the actual topic/concept being taught for the exact timeline
 */
function identifyTimelineTopic(lesson, bookmarkTopic, transcriptText, startSec, endSec) {
  // 1. Authoritative bookmark topic for this timeline if teacher set one
  if (bookmarkTopic && typeof bookmarkTopic === "string" && bookmarkTopic.trim().length > 2) {
    return bookmarkTopic.trim();
  }

  // 2. Transcript concept analysis
  if (transcriptText && typeof transcriptText === "string" && transcriptText.trim().length >= 10) {
    const textLower = transcriptText.toLowerCase();

    // Domain concepts taxonomy
    const conceptRules = [
      // Java & OOP
      { regex: /\b(inheritance|subclass|superclass|extends|parent class|child class)\b/i, name: "Java Inheritance" },
      { regex: /\b(polymorphism|method overriding|runtime polymorphism)\b/i, name: "Polymorphism & Method Overriding" },
      { regex: /\b(encapsulation|getter|setter|access modifier|private field)\b/i, name: "Encapsulation & Access Modifiers" },
      { regex: /\b(abstraction|abstract class|interface|implements)\b/i, name: "Abstraction & Interfaces" },
      { regex: /\b(constructor|super\s*\(|default constructor)\b/i, name: "Constructors & Constructor Chaining" },
      { regex: /\b(exception|try\s*catch|throw|finally)\b/i, name: "Exception Handling in Java" },
      { regex: /\b(arraylist|hashmap|collection|iterator|generic)\b/i, name: "Collections & Data Storage" },
      { regex: /\b(thread|runnable|synchroniz|multithread)\b/i, name: "Multithreading & Concurrency" },

      // Data Structures & Algorithms
      { regex: /\b(recursion|recursive|base case)\b/i, name: "Recursion & Base Cases" },
      { regex: /\b(binary search|linear search)\b/i, name: "Search Algorithms & Binary Search" },
      { regex: /\b(quicksort|mergesort|sorting algorithm|bubble sort)\b/i, name: "Sorting Algorithms & Complexity" },
      { regex: /\b(linked list|node|pointer|doubly linked)\b/i, name: "Linked List Data Structure" },
      { regex: /\b(stack|queue|push|pop|dequeue|fifo|lifo)\b/i, name: "Stacks & Queues" },
      { regex: /\b(binary tree|bst|inorder|tree traversal)\b/i, name: "Binary Trees & Tree Traversals" },
      { regex: /\b(graph|bfs|dfs|adjacency matrix|dijkstra)\b/i, name: "Graphs & Graph Algorithms" },
      { regex: /\b(time complexity|big o|space complexity)\b/i, name: "Algorithm Time & Space Complexity" },

      // Web / Frontend / Backend
      { regex: /\b(component|props|state|usestate|useeffect|jsx)\b/i, name: "React Components & State Management" },
      { regex: /\b(rest api|http|post request|get request|endpoint)\b/i, name: "REST API & HTTP Client Requests" },
      { regex: /\b(database|sql|query|join|table|schema|mongodb)\b/i, name: "Database Schema & Queries" },
      { regex: /\b(jwt|token|authentication|login|bcrypt)\b/i, name: "Authentication & Security" },
      { regex: /\b(async|await|promise|event loop)\b/i, name: "Asynchronous JavaScript & Promises" },
    ];

    for (const rule of conceptRules) {
      if (rule.regex.test(textLower)) {
        return rule.name;
      }
    }

    // Meaningful sentence phrase extraction if no taxonomy matched
    const meaningfulMatch = transcriptText.match(
      /(?:discussing|explaining|concept of|learn about|how to implement|look at|understand|working with)\s+([A-Za-z0-9\s]{4,30})(?:[.,;]|\band\b|\bwith\b)/i
    );
    if (meaningfulMatch && meaningfulMatch[1]) {
      const extracted = meaningfulMatch[1].trim();
      if (extracted.length >= 4) {
        return extracted.charAt(0).toUpperCase() + extracted.slice(1);
      }
    }
  }

  // 3. Timeline phase progression from lesson name
  const cleanName = cleanLessonTitle(lesson ? lesson.name : "Lecture Concept");
  const totalSec = (lesson ? lesson.seconds : 0) || 600;
  const ratio = totalSec > 0 ? startSec / totalSec : 0;

  if (ratio < 0.25) {
    return `${cleanName} — Core Concepts & Fundamentals`;
  } else if (ratio < 0.7) {
    return `${cleanName} — Practical Implementation & Walkthrough`;
  } else {
    return `${cleanName} — Advanced Applications & Analysis`;
  }
}

/**
 * Summarize and categorize feedbacks for the timeline
 */
function analyzeTimelineFeedback(feedbacks) {
  const counts = { difficult: 0, easy: 0, boring: 0, engaging: 0 };
  const reasonCounts = {};
  const clusters = {
    conceptDifficulty: [],
    codeDifficulty: [],
    pacingAndBoredom: [],
    priorKnowledge: [],
    positiveEngagement: [],
  };

  feedbacks.forEach((fb) => {
    if (fb.difficult) counts.difficult++;
    if (fb.easy) counts.easy++;
    if (fb.boring) counts.boring++;
    if (fb.engaging) counts.engaging++;

    if (fb.details && typeof fb.details === "object") {
      ["difficult", "easy", "boring", "engaging"].forEach((cat) => {
        const val = fb.details[cat];
        if (val && typeof val === "string") {
          const label = reasonLabelMap[val] || val;
          reasonCounts[label] = (reasonCounts[label] || 0) + 1;

          // Cluster assignment
          if (["ne-bg", "co-difficult", "lang-barrier"].includes(val)) {
            clusters.conceptDifficulty.push({ code: val, label, category: "difficult" });
          } else if (["ne-exp", "unclear-pres", "too-fast"].includes(val)) {
            clusters.codeDifficulty.push({ code: val, label, category: "difficult" });
          } else if (["too-slow-repetitive", "co-boring", "co-not-meaningful", "pres-style"].includes(val)) {
            clusters.pacingAndBoredom.push({ code: val, label, category: "boring" });
          } else if (["ak-co", "too-easy"].includes(val)) {
            clusters.priorKnowledge.push({ code: val, label, category: cat });
          } else if (["good-exp", "interesting-egs", "interesting-topic", "intellectually-chlg", "teacher-easy", "easy-co"].includes(val)) {
            clusters.positiveEngagement.push({ code: val, label, category: cat });
          }
        }
      });
    }
  });

  const total = counts.difficult + counts.easy + counts.boring + counts.engaging;
  const percentages = {
    difficult: total > 0 ? Math.round((counts.difficult / total) * 100) : 0,
    easy: total > 0 ? Math.round((counts.easy / total) * 100) : 0,
    boring: total > 0 ? Math.round((counts.boring / total) * 100) : 0,
    engaging: total > 0 ? Math.round((counts.engaging / total) * 100) : 0,
  };

  return { counts, percentages, total, reasonCounts, clusters };
}

/**
 * Generate multiple grounded findings and specific recommendations for a timeline
 */
function generateTimelineFindings(topic, timelineLabel, summary) {
  const { counts, total, clusters, reasonCounts } = summary;
  const findings = [];

  const topOverallReason = Object.entries(reasonCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || "Difficulty with lecture content";

  // 1. Concept Understanding Finding
  if (clusters.conceptDifficulty.length > 0 || (counts.difficult > 0 && clusters.codeDifficulty.length === 0)) {
    const groupCount = clusters.conceptDifficulty.length || counts.difficult;
    const topReason = clusters.conceptDifficulty[0]?.label || topOverallReason;

    findings.push({
      id: findings.length + 1,
      category: "Concept Understanding",
      title: `Finding ${findings.length + 1} — Concept Understanding`,
      topic: topic,
      observation: `Students are having difficulty understanding the core theoretical concepts and foundational principles of ${topic}.`,
      feedbackSummary: `${groupCount} Difficult response${groupCount > 1 ? "s" : ""}`,
      primaryReason: topReason,
      counts,
      recommendations: [
        `Explain ${topic} using a simple real-world example before proceeding to technical details.`,
        `Show a visual diagram or concept hierarchy illustrating the core relationships.`,
      ],
      suggestion: `Explain ${topic} using a simple real-world example and display a visual concept hierarchy to clarify prerequisite relationships.`,
    });
  }

  // 2. Code Explanation & Demonstration Finding
  if (clusters.codeDifficulty.length > 0) {
    const groupCount = clusters.codeDifficulty.length;
    const topReason = clusters.codeDifficulty[0]?.label || "Not enough explanation / examples";

    findings.push({
      id: findings.length + 1,
      category: "Code Explanation",
      title: `Finding ${findings.length + 1} — Code Explanation`,
      topic: `${topic} Implementation`,
      observation: `Students are struggling to follow the code implementation and syntax walkthrough for ${topic}.`,
      feedbackSummary: `${groupCount} Difficult response${groupCount > 1 ? "s" : ""}`,
      primaryReason: topReason,
      counts,
      recommendations: [
        `Break the code into smaller steps and explain each part separately.`,
        `Pause after each important section to run the code and demonstrate what it does.`,
      ],
      suggestion: `Break down the ${topic} code implementation into smaller steps and pause after key sections to explain each part separately.`,
    });
  }

  // 3. Prior Knowledge Finding (Already know this concept)
  if (clusters.priorKnowledge.length > 0) {
    const groupCount = clusters.priorKnowledge.length;
    const topReason = clusters.priorKnowledge[0]?.label || "Already know this concept";

    findings.push({
      id: findings.length + 1,
      category: "Prior Knowledge & Pacing",
      title: `Finding ${findings.length + 1} — Prior Knowledge & Pace`,
      topic: topic,
      observation: `Several students already know this concept, causing diminished attentiveness during extended introductory explanations.`,
      feedbackSummary: `${groupCount} response${groupCount > 1 ? "s" : ""} indicating prior familiarity`,
      primaryReason: topReason,
      counts,
      recommendations: [
        `Accelerate through introductory basics and transition quickly to hands-on exercises or edge cases.`,
        `Provide short interactive challenge questions to assess mastery before spending extended time.`,
      ],
      suggestion: `Accelerate basic review of ${topic} and provide short interactive challenge questions to keep students engaged.`,
    });
  }

  // 4. Instructional Pacing & Delivery Finding
  if (clusters.pacingAndBoredom.length > 0 && findings.length < 3) {
    const groupCount = clusters.pacingAndBoredom.length;
    const topReason = clusters.pacingAndBoredom[0]?.label || "Too slow or repetitive teaching";

    findings.push({
      id: findings.length + 1,
      category: "Instructional Pacing",
      title: `Finding ${findings.length + 1} — Delivery & Pacing`,
      topic: `${topic} Delivery`,
      observation: `Students reported pacing friction during this segment, indicating the delivery was either repetitive or needed clearer structure.`,
      feedbackSummary: `${groupCount} reaction${groupCount > 1 ? "s" : ""}`,
      primaryReason: topReason,
      counts,
      recommendations: [
        `Condense repetitive explanations and vary lecture pacing with live coding demonstrations.`,
        `Connect this topic directly to a real-world software scenario to highlight practical relevance.`,
      ],
      suggestion: `Condense repetitive explanations for ${topic} and connect the topic to a concrete real-world software scenario.`,
    });
  }

  // 5. Positive Engagement Finding
  if (clusters.positiveEngagement.length > 0 && (findings.length < 2 || counts.engaging > counts.difficult)) {
    const groupCount = clusters.positiveEngagement.length;
    const topReason = clusters.positiveEngagement[0]?.label || "Interesting examples (applications)";

    findings.push({
      id: findings.length + 1,
      category: "Engagement & Examples",
      title: `Finding ${findings.length + 1} — High Engagement`,
      topic: `${topic} Examples`,
      observation: `Students responded with strong engagement and positive interest to the explanation style and examples in this segment.`,
      feedbackSummary: `${groupCount} Engaging response${groupCount > 1 ? "s" : ""}`,
      primaryReason: topReason,
      counts,
      recommendations: [
        `Maintain this instructional format of concrete, relatable examples throughout upcoming topics.`,
        `Use this section's explanation structure as a template for more challenging upcoming concepts.`,
      ],
      suggestion: `Maintain this instructional format of concrete examples and use this section as a template for upcoming topics.`,
    });
  }

  // Fallback if no specific clusters triggered but feedback exists
  if (findings.length === 0 && total > 0) {
    findings.push({
      id: 1,
      category: "Lecture Concept Analysis",
      title: `Finding 1 — ${topic}`,
      topic: topic,
      observation: `Students submitted feedback regarding ${topic} during this timeline segment with primary focus on "${topOverallReason}".`,
      feedbackSummary: `${total} total reaction${total > 1 ? "s" : ""}`,
      primaryReason: topOverallReason,
      counts,
      recommendations: [
        `Review the core steps of ${topic} and provide an additional step-by-step example.`,
        `Pause for quick check-in questions to address questions on "${topOverallReason}".`,
      ],
      suggestion: `Review the core steps of ${topic} with a step-by-step example directly addressing "${topOverallReason}".`,
    });
  }

  return findings;
}

/**
 * Controller: GET /api/lessons/:id/ai-analysis
 */
const getAIAnalysis = async (req, res) => {
  try {
    const { id } = req.params;
    const query = isValidObjectId(id) ? { _id: id } : { id };

    const lesson = await Lesson.findOne(query).lean();
    if (!lesson) {
      return res.status(404).json({ success: false, message: "Lesson not found" });
    }

    const minMinutes = parseInt(req.query.min || 0, 10);
    const maxMinutes = parseInt(req.query.max || lesson.minutes || 0, 10);
    const startSec = minMinutes * 60;
    const endSec = maxMinutes > 0 ? maxMinutes * 60 : (lesson.minutes || 10) * 60;

    const timelineLabel = `${formatTime(startSec)} – ${formatTime(endSec)}`;

    // 1. Fetch bookmarks for lesson to check if any match this timeline
    let bookmarkTopic = null;
    if (Array.isArray(lesson.bookmarks) && lesson.bookmarks.length > 0) {
      const bmarks = await Bookmark.find({ _id: { $in: lesson.bookmarks } }).lean();
      const matched = bmarks.find((b) => b.time_from <= endSec && b.time_to >= startSec && b.topic);
      if (matched) bookmarkTopic = matched.topic;
    }

    // 2. Fetch transcript for exact timeline window
    const videoId = extractVideoId(lesson.youtube_link || "");
    const transcriptData = await getTranscriptSnippet(videoId, startSec, endSec);
    const timelineTopic = identifyTimelineTopic(
      lesson,
      bookmarkTopic,
      transcriptData.text,
      startSec,
      endSec
    );

    // 3. Fetch feedbacks for this exact timeline segment
    const allFeedbacks = await Feedback.find({ lesson: lesson._id }).lean();
    const currentFeedbacks = allFeedbacks.filter(
      (fb) => fb.seconds >= startSec && fb.seconds <= endSec
    );

    // 4. Insufficient feedback check (Requirement 6)
    if (currentFeedbacks.length === 0) {
      return res.json({
        success: true,
        hasData: false,
        insufficientData: true,
        message: `There is insufficient feedback data recorded for this video segment (${timelineLabel}) to generate an AI finding.`,
        videoName: lesson.name || "Lecture",
        timeSegment: timelineLabel,
        topic: timelineTopic,
        findings: [],
        finding: null,
      });
    }

    // 5. Analyze student feedback
    const summary = analyzeTimelineFeedback(currentFeedbacks);

    // 6. Generate multiple grounded findings & recommendations
    const findings = generateTimelineFindings(timelineTopic, timelineLabel, summary);

    const primaryFinding = findings[0] || null;

    return res.json({
      success: true,
      hasData: true,
      insufficientData: false,
      videoName: lesson.name || "Lecture",
      timeSegment: timelineLabel,
      topic: timelineTopic,
      findings,
      finding: primaryFinding,
    });
  } catch (error) {
    console.error("[AI Controller] Error:", error.message || error);
    return res.status(500).json({
      success: false,
      message: "AI analysis failed: " + (error.message || "Internal error"),
    });
  }
};

/**
 * Controller: POST /api/lessons/:id/ask-ai
 */
const askAI = async (req, res) => {
  try {
    const { id } = req.params;
    const { question } = req.body;

    if (!question || typeof question !== "string" || !question.trim()) {
      return res.status(400).json({ success: false, message: "Question is required." });
    }

    const query = isValidObjectId(id) ? { _id: id } : { id };
    const lesson = await Lesson.findOne(query).lean();
    if (!lesson) {
      return res.status(404).json({ success: false, message: "Lesson not found." });
    }

    const allFeedbacks = await Feedback.find({ lesson: lesson._id }).lean();
    const summary = analyzeTimelineFeedback(allFeedbacks);

    if (allFeedbacks.length === 0) {
      return res.json({
        success: true,
        answer: `There is currently no student feedback data recorded for "${lesson.name}". Please collect student feedback during video playback.`,
        question,
      });
    }

    const answer = `For "${lesson.name}", student feedback totals: ${summary.counts.difficult} Difficult, ${summary.counts.easy} Easy, ${summary.counts.boring} Boring, ${summary.counts.engaging} Engaging across ${summary.total} total reactions.`;

    return res.json({
      success: true,
      answer,
      question,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Ask AI failed." });
  }
};

module.exports = { getAIAnalysis, askAI };
