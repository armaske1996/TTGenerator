import Groq from "groq-sdk";
import Course from "../models/course.js";
import Faculty from "../models/Faculty.js";
import Room from "../models/Room.js";
import Timetable from "../models/Timetable.js";
import Notification from "../models/Notification.js";
import dotenv from "dotenv";

dotenv.config();

// ===============================
// Initialize Groq Properly
// ===============================
const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

// ===============================
// CONFIG
// ===============================
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

const TIME_SLOTS = [
  { start: "09:00", end: "10:00" },
  { start: "10:00", end: "11:00" },
  { start: "11:15", end: "12:15" },
  { start: "14:15", end: "15:15" },
  { start: "15:15", end: "16:15" },
  { start: "16:30", end: "17:30" },
];

// ===============================
// HELPER FUNCTION
// ===============================
function parseAIResponse(text) {
  try {
    const clean = text.replace(/```json|```/g, "").trim();
    return JSON.parse(clean);
  } catch (err) {
    console.error("JSON Parse Error:", err);
    return [];
  }
}

// ===============================
// MAIN FUNCTION
// ===============================
export async function generateTimetableWithAI(request) {
  try {
    const { department, semester, academicYear } = request;

    if (!department || !semester || !academicYear) {
      throw new Error("Department, semester and academicYear are required");
    }

    // ===============================
    // Fetch DB Data
    // ===============================
    const courses = await Course.find({
      department,
      semester,
    });

    const faculty = await Faculty.find({ department });
    const rooms = await Room.find({});

    if (courses.length === 0) {
      throw new Error("No courses found for this department & semester");
    }

    // ===============================
    // AI PROMPT
    // ===============================
    const prompt = `
You are a strict JSON generator.

Generate a university weekly timetable.

Department: ${department}
Semester: ${semester}

Days: ${JSON.stringify(DAYS)}
Time Slots: ${JSON.stringify(TIME_SLOTS)}

Courses:
${courses.map(c => `CourseId: ${c._id}, Name: ${c.name}`).join("\n")}

Faculty:
${faculty.map(f => `FacultyId: ${f._id}, Name: ${f.name}`).join("\n")}

Rooms:
${rooms.map(r => `RoomId: ${r._id}, Name: ${r.name}`).join("\n")}

IMPORTANT RULES:
- Return ONLY valid JSON.
- Do NOT add explanation.
- Do NOT add markdown.
- Do NOT wrap in \`\`\`json.
- Output must be a pure JSON array.
- Do NOT include text before or after JSON.

Output format EXACTLY like this:

[
  {
    "courseId": "COURSE_ID_FROM_LIST",
    "facultyId": "FACULTY_ID_FROM_LIST",
    "roomId": "ROOM_ID_FROM_LIST",
    "day": "Monday",
    "startTime": "09:00",
    "endTime": "10:00"
  }
]

Return only JSON.
`;

    // ===============================
    // GROQ API CALL (Correct Method)
    // ===============================
    const completion = await groq.chat.completions.create({
  messages: [{ role: "user", content: prompt }],
  model: "llama-3.1-8b-instant",
  temperature: 0.3,
});

    const aiText = completion.choices[0].message.content;

    const schedule = parseAIResponse(aiText);

    if (!Array.isArray(schedule) || schedule.length === 0) {
      throw new Error("AI returned invalid timetable format");
    }

    // ===============================
    // Save Timetable
    // ===============================
    const timetable = new Timetable({
      name: `${department} Semester ${semester} ${academicYear}`,
      department,
      semester,
      year: academicYear,
      schedule,
      status: "draft",
    });

    const saved = await timetable.save();

    await new Notification({
      title: "Timetable Generated",
      message: `Timetable created successfully`,
      type: "success",
    }).save();

    return saved;

  } catch (error) {
    console.error("Timetable Generation Error:", error);

    await new Notification({
      title: "Generation Failed",
      message: error.message,
      type: "error",
    }).save();

    throw error;
  }
}