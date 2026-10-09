const mongoose = require("mongoose");
const config = require("../config");
const Feedback = require("../database/models/feedback");
const Lesson = require("../database/models/lesson");
const Student = require("../database/models/student");

mongoose.connect(config.db.uri, config.db.options).then(async () => {
  console.log("Connected to MongoDB successfully");

  try {
    const lesson = await Lesson.findOne({ id: "introduction-to-os-Bkgmdn" }) || await Lesson.findOne();
    if (!lesson) {
      console.log("No lesson found!");
      process.exit(1);
    }

    console.log("Found lesson:", lesson.name, "ID:", lesson._id);

    // 1. Remove all existing feedback for this lesson
    const deletedFeedbacks = await Feedback.deleteMany({ lesson: lesson._id });
    console.log("Deleted old feedbacks:", deletedFeedbacks.deletedCount);

    // 2. Remove all students (or just create 5 new demo students)
    // Create 5 demo students
    const students = [];
    for (let i = 1; i <= 5; i++) {
      const student = new Student({
        name: `Demo Student ${i}`,
        email: `student${i}@demo.com`,
        password: "password123"
      });
      await student.save();
      students.push(student);
    }

    // 3. Add demo feedbacks spread across the video
    // Let's create feedbacks for each student at different seconds
    const feedbacks = [];
    let sec = 10;
    
    // Student 1: Easy, Engaging
    feedbacks.push({ seconds: 30, easy: true, details: { none: true }, lesson: lesson._id, student_id: students[0]._id });
    feedbacks.push({ seconds: 120, engaging: true, details: { none: true }, lesson: lesson._id, student_id: students[0]._id });
    
    // Student 2: Difficult, Boring
    feedbacks.push({ seconds: 45, difficult: true, details: { none: true }, lesson: lesson._id, student_id: students[1]._id });
    feedbacks.push({ seconds: 200, boring: true, details: { none: true }, lesson: lesson._id, student_id: students[1]._id });

    // Student 3: Easy, Boring
    feedbacks.push({ seconds: 60, easy: true, details: { none: true }, lesson: lesson._id, student_id: students[2]._id });
    feedbacks.push({ seconds: 150, boring: true, details: { none: true }, lesson: lesson._id, student_id: students[2]._id });

    // Student 4: Difficult, Engaging
    feedbacks.push({ seconds: 90, difficult: true, details: { none: true }, lesson: lesson._id, student_id: students[3]._id });
    feedbacks.push({ seconds: 250, engaging: true, details: { none: true }, lesson: lesson._id, student_id: students[3]._id });

    // Student 5: Easy, Engaging
    feedbacks.push({ seconds: 110, easy: true, details: { none: true }, lesson: lesson._id, student_id: students[4]._id });
    feedbacks.push({ seconds: 180, engaging: true, details: { none: true }, lesson: lesson._id, student_id: students[4]._id });

    await Feedback.insertMany(feedbacks);
    console.log("Inserted 10 demo feedbacks across 5 students!");
    
    // Update lesson.watched
    await Lesson.updateOne({ _id: lesson._id }, { $addToSet: { watched: { $each: students.map(s => s._id) } } });

    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
});
