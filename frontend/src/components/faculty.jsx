import { useEffect, useState } from "react";
import "./Faculty.css";

function Faculty() {
  const [file, setFile] = useState(null);

  const [students, setStudents] = useState([]);
  const [subject, setSubject] = useState("");
  const [editing, setEditing] = useState(null);
  const [marks, setMarks] = useState("");
  const [grade, setGrade] = useState("");

  const token = localStorage.getItem("token");
  const uploadFile = async () => {
  if (!file) {
    alert("Select a file");
    return;
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("subject", subject);

  await fetch("http://localhost:5000/faculty/upload", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + token
    },
    body: formData
  });

  alert("File uploaded successfully");
  setFile(null);
};


  useEffect(() => {
    fetch("http://localhost:5000/faculty/data", {
      headers: {
        Authorization: "Bearer " + token
      }
    })
      .then(res => res.json())
      .then(data => {
        setStudents(data.students);
        setSubject(data.subject);
      });
  }, []);

  const editStudent = (student) => {
    setEditing(student.email);
    setMarks(student.marks[subject]);
    setGrade(student.grades[subject]);
  };

  const saveStudent = async (email) => {
    await fetch("http://localhost:5000/faculty/update", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token
      },
      body: JSON.stringify({
        studentEmail: email,
        subject,
        marks,
        grade
      })
    });

    alert("Updated successfully");

    setStudents(students.map(s =>
      s.email === email
        ? {
            ...s,
            marks: { ...s.marks, [subject]: marks },
            grades: { ...s.grades, [subject]: grade }
          }
        : s
    ));

    setEditing(null);
  };

  return (
    <div className="faculty-page">
      <h1 className="faculty-title">Faculty Dashboard</h1>
      <div className="student-card">
  <h3>Upload Notes (PDF / PPT)</h3>

  <input
    type="file"
    accept=".pdf,.ppt,.pptx"
    onChange={e => setFile(e.target.files[0])}
  />

  <button onClick={uploadFile}>
    Upload
  </button>
</div>

      <h3>Subject: {subject}</h3>

      {students.map(student => (
        <div key={student.email} className="student-card">
          <p><b>{student.email}</b></p>

          {editing === student.email ? (
            <>
              <input
                type="number"
                value={marks}
                onChange={e => setMarks(e.target.value)}
                placeholder="Marks"
              />

              <input
                value={grade}
                onChange={e => setGrade(e.target.value)}
                placeholder="Grade"
              />

              <button onClick={() => saveStudent(student.email)}>
                Save
              </button>
            </>
          ) : (
            <>
              <p>Marks: {student.marks[subject]}</p>
              <p>Grade: {student.grades[subject]}</p>

              <button onClick={() => editStudent(student)}>
                Edit
              </button>
            </>
          )}
        </div>
      ))}
    </div>
  );
}

export default Faculty;
