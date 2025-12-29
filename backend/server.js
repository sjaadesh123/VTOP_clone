/*const express = require("express");
const fs = require("fs");
const jwt = require("jsonwebtoken");
const cors = require("cors");
const multer = require("multer");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());


const USERS_FILE = "./users.json";
const STUDENT_FILE = "./studentData.json";
const PARENT_MAP_FILE = "./parentStudentMap.json";
const FACULTY_UPLOADS = "./facultyUploads.json";
const STUDENT_TEACHER_MAP = "./studentTeacherMap.json";
const SECRET = "jwt_secret_key";


const readJSON = (file) => {
  if (!fs.existsSync(file)) {
    fs.writeFileSync(file, JSON.stringify([], null, 2));
  }
  return JSON.parse(fs.readFileSync(file, "utf-8"));
};

const writeJSON = (file, data) => {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
};


const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ message: "Unauthorized" });

  try {
    const token = authHeader.split(" ")[1];
    req.user = jwt.verify(token, SECRET);
    next();
  } catch {
    res.status(403).json({ message: "Invalid token" });
  }
};


const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = `uploads/faculty/${req.user.email}`;
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  }
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowed = [
      "application/pdf",
      "application/vnd.ms-powerpoint",
      "application/vnd.openxmlformats-officedocument.presentationml.presentation"
    ];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only PDF/PPT files allowed"));
    }
  }
});


app.post("/signup", (req, res) => {
  const users = readJSON(USERS_FILE);
  const { email, password, role } = req.body;

  if (users.find(u => u.email === email)) {
    return res.status(400).json({ message: "User already exists" });
  }

  users.push({ email, password, role });
  writeJSON(USERS_FILE, users);
  res.json({ message: "Account created" });
});

app.post("/login", (req, res) => {
  const users = readJSON(USERS_FILE);
  const { email, password } = req.body;

  const user = users.find(u => u.email === email && u.password === password);
  if (!user) return res.status(401).json({ message: "Invalid credentials" });

  const token = jwt.sign({ email, role: user.role }, SECRET, { expiresIn: "1h" });
  res.json({ token, role: user.role });
});


app.post(
  "/faculty/upload",
  verifyToken,
  (req, res, next) => {
    if (req.user.role !== "faculty") {
      return res.status(403).json({ message: "Access denied" });
    }
    next();
  },
  upload.single("file"),
  (req, res) => {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const uploads = readJSON(FACULTY_UPLOADS);

    uploads.push({
      teacherEmail: req.user.email,
      filename: req.file.filename,
      originalName: req.file.originalname,
      subject: req.body.subject,
      uploadedAt: new Date().toISOString()
    });

    writeJSON(FACULTY_UPLOADS, uploads);
    res.json({ message: "File uploaded successfully" });
  }
);

app.get("/student/data", verifyToken, (req, res) => {
  if (req.user.role !== "student") return res.sendStatus(403);

  const data = readJSON(STUDENT_FILE);
  const student = data.find(s => s.email === req.user.email);
  if (!student) return res.status(404).json({ message: "Not found" });

  res.json(student);
});

app.get("/student/notes", verifyToken, (req, res) => {
  if (req.user.role !== "student") return res.sendStatus(403);

  const student = readJSON(STUDENT_FILE)
    .find(s => s.email === req.user.email);

  if (!student) return res.sendStatus(404);

  const subjects = Object.keys(student.marks)
    .filter(k => k !== "reval" && k !== "approval")
    .map(s => s.toLowerCase());

  const notes = readJSON(FACULTY_UPLOADS)
    .filter(n => subjects.includes(n.subject.toLowerCase()));

  res.json(notes);
});

app.post("/student/reval/:subject", verifyToken, (req, res) => {
  if (req.user.role !== "student") return res.sendStatus(403);

  const data = readJSON(STUDENT_FILE);
  const idx = data.findIndex(s => s.email === req.user.email);
  if (idx === -1) return res.sendStatus(404);

  const sub = req.params.subject;
  data[idx].marks.reval[`${sub}_reval`] = 1;
  data[idx].marks.approval[`${sub}_approval`] = 0;

  writeJSON(STUDENT_FILE, data);
  res.json({ message: "Revaluation applied" });
});


app.get("/faculty/data", verifyToken, (req, res) => {
  if (req.user.role !== "faculty") return res.sendStatus(403);

  const map = readJSON(STUDENT_TEACHER_MAP)
    .find(t => t.teacherEmail === req.user.email);

  if (!map) return res.json({ students: [], subject: null });

  const students = readJSON(STUDENT_FILE)
    .filter(s => map.students.includes(s.email));

  res.json({ subject: map.subjects[0], students });
});

app.post("/faculty/update", verifyToken, (req, res) => {
  if (req.user.role !== "faculty") return res.sendStatus(403);

  const { studentEmail, subject, marks, grade } = req.body;
  const data = readJSON(STUDENT_FILE);
  const idx = data.findIndex(s => s.email === studentEmail);
  if (idx === -1) return res.sendStatus(404);

  data[idx].marks[subject] = marks;
  data[idx].grades[subject] = grade;

  writeJSON(STUDENT_FILE, data);
  res.json({ message: "Updated" });
});

app.get("/users", verifyToken, (req, res) => {
  if (req.user.role !== "admin") return res.sendStatus(403);
  res.json(readJSON(USERS_FILE));
});

app.put("/users/:email", verifyToken, (req, res) => {
  if (req.user.role !== "admin") return res.sendStatus(403);

  const users = readJSON(USERS_FILE);
  const idx = users.findIndex(u => u.email === req.params.email);
  if (idx === -1) return res.sendStatus(404);

  users[idx] = { ...users[idx], ...req.body };
  writeJSON(USERS_FILE, users);
  res.json({ message: "User updated" });
});


app.use("/uploads", express.static("uploads"));


app.listen(5000, () => {
  console.log("✅ Backend running at http://localhost:5000");
});*/


const express = require("express");
const fs = require("fs");
const jwt = require("jsonwebtoken");
const cors = require("cors");
const multer = require("multer");
const path = require("path");

const app = express();
const SECRET = "jwt_secret_key";

app.use(cors());
app.use(express.json());

/* =========================
   FILE PATHS
========================= */
const USERS_FILE = "./users.json";
const STUDENT_FILE = "./studentData.json";
const FACULTY_UPLOADS = "./facultyUploads.json";
const STUDENT_TEACHER_MAP = "./studentTeacherMap.json";
const SUBJECTS_FILE = "./availableSubjects.json";
const REG_FILE = "./studentRegistrations.json";

/* =========================
   SAFE JSON HELPERS
========================= */
const readJSON = (file) => {
  try {
    if (!fs.existsSync(file)) {
      fs.writeFileSync(file, JSON.stringify([], null, 2));
      return [];
    }
    const data = fs.readFileSync(file, "utf-8");
    return data ? JSON.parse(data) : [];
  } catch (err) {
    console.error("Invalid JSON in", file);
    return [];
  }
};

const writeJSON = (file, data) => {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
};

/* =========================
   AUTH MIDDLEWARE
========================= */
const verifyToken = (req, res, next) => {
  const auth = req.headers.authorization;
  if (!auth) return res.status(401).json({ message: "No token" });

  try {
    req.user = jwt.verify(auth.split(" ")[1], SECRET);
    next();
  } catch {
    res.status(401).json({ message: "Invalid token" });
  }
};

const authenticateFaculty = (req, res, next) => {
  verifyToken(req, res, () => {
    if (req.user.role !== "faculty") {
      return res.status(403).json({ message: "Access denied" });
    }
    next();
  });
};

/* =========================
   MULTER CONFIG
========================= */
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join("uploads", "faculty", req.user.email);
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  }
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowed = [
      "application/pdf",
      "application/vnd.ms-powerpoint",
      "application/vnd.openxmlformats-officedocument.presentationml.presentation"
    ];
    allowed.includes(file.mimetype)
      ? cb(null, true)
      : cb(new Error("Only PDF/PPT allowed"));
  }
});

/* =========================
   AUTH ROUTES
========================= */
app.post("/signup", (req, res) => {
  const users = readJSON(USERS_FILE);
  const { email, password, role } = req.body;

  if (users.find(u => u.email === email)) {
    return res.status(400).json({ message: "User exists" });
  }

  users.push({ email, password, role });
  writeJSON(USERS_FILE, users);
  res.json({ message: "Account created" });
});

app.post("/login", (req, res) => {
  const users = readJSON(USERS_FILE);
  const { email, password } = req.body;

  const user = users.find(u => u.email === email && u.password === password);
  if (!user) return res.status(401).json({ message: "Invalid credentials" });

  const token = jwt.sign(
    { email: user.email, role: user.role },
    SECRET,
    { expiresIn: "1h" }
  );

  res.json({ token, role: user.role });
});

/* =========================
   FACULTY ROUTES
========================= */
app.get("/faculty/data", authenticateFaculty, (req, res) => {
  const map = readJSON(STUDENT_TEACHER_MAP)
    .find(t => t.teacherEmail === req.user.email);

  if (!map) return res.json({ subject: "", students: [] });

  const students = readJSON(STUDENT_FILE)
    .filter(s => map.students.includes(s.email));

  res.json({
    subject: map.subjects[0],
    students
  });
});

app.post(
  "/faculty/upload",
  authenticateFaculty,
  upload.single("file"),
  (req, res) => {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const uploads = readJSON(FACULTY_UPLOADS);

    uploads.push({
      teacherEmail: req.user.email,
      subject: req.body.subject,
      filename: req.file.filename,
      originalName: req.file.originalname,
      uploadedAt: new Date().toISOString()
    });

    writeJSON(FACULTY_UPLOADS, uploads);
    res.json({ message: "File uploaded successfully" });
  }
);

app.post("/faculty/update", authenticateFaculty, (req, res) => {
  const { studentEmail, subject, marks, grade } = req.body;

  const students = readJSON(STUDENT_FILE);
  const idx = students.findIndex(s => s.email === studentEmail);

  if (idx === -1) {
    return res.status(404).json({ message: "Student not found" });
  }

  students[idx].marks[subject] = marks;
  students[idx].grades[subject] = grade;

  writeJSON(STUDENT_FILE, students);
  res.json({ message: "Marks updated" });
});

app.get("/student/data", verifyToken, (req, res) => {
  if (req.user.role !== "student") {
    return res.status(403).json({ message: "Access denied" });
  }

  const students = readJSON(STUDENT_FILE);
  const student = students.find(s => s.email === req.user.email);

  if (!student) {
    return res.status(404).json({ message: "Student not found" });
  }

  res.json(student);
});

/* =========================
   STUDENT NOTES
========================= */
app.get("/student/notes", verifyToken, (req, res) => {
  if (req.user.role !== "student") {
    return res.status(403).json({ message: "Access denied" });
  }

  const students = readJSON(STUDENT_FILE);
  const student = students.find(s => s.email === req.user.email);

  if (!student || !student.marks) {
    return res.json([]);
  }

  // Subjects student is enrolled in
  const studentSubjects = Object.keys(student.marks)
    .map(s => s.trim().toLowerCase());

  // Match uploaded notes by subject
  const notes = readJSON(FACULTY_UPLOADS).filter(n =>
    studentSubjects.includes(n.subject.trim().toLowerCase())
  );

  res.json(notes);
});
app.get("/users", verifyToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied" });
  }
  res.json(readJSON(USERS_FILE));
});
app.get("/admin/student-data", verifyToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied" });
  }

  res.json(readJSON(STUDENT_FILE));
});

app.get("/admin/parent-map", verifyToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied" });
  }

  const PARENT_MAP_FILE = "./parentStudentMap.json";
  if (!fs.existsSync(PARENT_MAP_FILE)) {
    fs.writeFileSync(PARENT_MAP_FILE, JSON.stringify([], null, 2));
  }

  res.json(JSON.parse(fs.readFileSync(PARENT_MAP_FILE, "utf-8")));
});

app.post("/admin/pair-parent", verifyToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied" });
  }

  const { parentEmail, studentEmail } = req.body;
  const FILE = "./parentStudentMap.json";

  if (!parentEmail || !studentEmail) {
    return res.status(400).json({ message: "Missing data" });
  }

  const map = readJSON(FILE);
  map.push({ parentEmail, studentEmail });
  writeJSON(FILE, map);

  res.json({ message: "Parent paired successfully" });
});
/*
app.post("/admin/approve-reval", verifyToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied" });
  }

  const { studentEmail, subject } = req.body;

  const students = readJSON(STUDENT_FILE);
  const idx = students.findIndex(s => s.email === studentEmail);

  if (idx === -1) {
    return res.status(404).json({ message: "Student not found" });
  }

  students[idx].revaluationApproved = students[idx].revaluationApproved || {};
  students[idx].revaluationApproved[subject] = true;

  writeJSON(STUDENT_FILE, students);
  res.json({ message: "Revaluation approved" });
});
*/

app.put("/users/:email", verifyToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied" });
  }

  const { email } = req.params;
  const users = readJSON(USERS_FILE);

  const idx = users.findIndex(u => u.email === email);
  if (idx === -1) {
    return res.status(404).json({ message: "User not found" });
  }

  users[idx] = { ...users[idx], ...req.body };
  writeJSON(USERS_FILE, users);

  res.json({ message: "User updated successfully" });
});
//added now

/*
app.get("/parent/data", (req, res) => {
  res.json({
    message: "Parent data loaded successfully",
    data: []
  });
});
*/
// =========================
// PARENT: GET WARD DATA
// =========================
app.get("/parent/data", verifyToken, (req, res) => {
  if (req.user.role !== "parent") {
    return res.status(403).json({ message: "Access denied" });
  }

  const parentEmail = req.user.email;

  const PARENT_MAP_FILE = "./parentStudentMap.json";
  const STUDENT_FILE = "./studentData.json";

  const parentMap = readJSON(PARENT_MAP_FILE);

  // 🔹 Find parent entry
  const entry = parentMap.find(p => p.parentEmail === parentEmail);

  if (!entry || !Array.isArray(entry.students)) {
    return res.json([]); // parent has no linked students
  }

  // 🔹 Get full student objects
  const studentsData = readJSON(STUDENT_FILE);

  const wards = studentsData.filter(s =>
    entry.students.includes(s.email)
  );

  res.json(wards); // ✅ ARRAY of student objects
});



/* =========================
   ADMIN: APPROVE REVALUATION
   ========================= */
app.post("/admin/approve-reval", verifyToken, (req, res) => {
  // Only admin allowed
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied" });
  }

  const { email, subject } = req.body;

  if (!email || !subject) {
    return res.status(400).json({ message: "Missing data" });
  }

  const students = readJSON(STUDENT_FILE);

  const student = students.find(s => s.email === email);
  if (!student) {
    return res.status(404).json({ message: "Student not found" });
  }

  // Ensure approval object exists
  if (!student.marks.approval) {
    student.marks.approval = {};
  }

  student.marks.approval[`${subject}_approval`] = 1;

  writeJSON(STUDENT_FILE, students);

  res.json({ message: "Revaluation approved successfully" });
});





/* =========================
   STATIC FILES
========================= */
app.use("/uploads", express.static("uploads"));

/* =========================
   START SERVER
========================= */
app.listen(5000, () => {
  console.log("✅ Backend running at http://localhost:5000");
});
