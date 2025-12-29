import { useEffect, useState } from "react";
import "./Student.css";

const MAX_CREDITS = 27.5;

// Slot → Time mapping (VTOP style)
const SLOT_TIME = {
  A1: "08:00 - 08:50",
  B1: "09:00 - 09:50",
  C1: "10:00 - 10:50",
  D1: "11:00 - 11:50",
  E1: "12:00 - 12:50",
  F1: "14:00 - 14:50",
  G1: "15:00 - 15:50"
};

// Add / Drop deadline
const ADD_DROP_DEADLINE = new Date("2025-12-31");

function Student() {
  const [data, setData] = useState(null);
  const [notes, setNotes] = useState([]);
  const [registeredSlots, setRegisteredSlots] = useState([]);
  const [view, setView] = useState(null);
  const [loading, setLoading] = useState(true);

  const token = localStorage.getItem("token");
  const addDropOpen = new Date() <= ADD_DROP_DEADLINE;

  /* =========================
     FETCH ALL DATA
     ========================= */
  const fetchAll = async () => {
    try {
      setLoading(true);

      // Student academic data
      const studentRes = await fetch("http://localhost:5000/student/data", {
        headers: { Authorization: "Bearer " + token }
      });
      setData(await studentRes.json());

      // Notes
      const notesRes = await fetch("http://localhost:5000/student/notes", {
        headers: { Authorization: "Bearer " + token }
      });
      setNotes(await notesRes.json());

      // Slot registration (PERSISTENT)
      const regRes = await fetch(
        "http://localhost:5000/student/registration",
        {
          headers: { Authorization: "Bearer " + token }
        }
      );

      const regData = await regRes.json();
      setRegisteredSlots(regData?.subjects || []);
    } catch {
      alert("Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    // eslint-disable-next-line
  }, []);

  /* =========================
     CREDIT CALCULATION (SAFE)
     ========================= */
  const totalCredits = registeredSlots.reduce(
    (sum, s) => sum + (s.credits || 0),
    0
  );

  /* =========================
     REGISTER SLOTS (RANDOM)
     ========================= */
  const registerSlots = async () => {
    try {
      const res = await fetch(
        "http://localhost:5000/student/register/random",
        {
          method: "POST",
          headers: { Authorization: "Bearer " + token }
        }
      );

      if (!res.ok) throw new Error();

      alert("Slots registered successfully");
      await fetchAll();
      setView("timetable");
    } catch {
      alert("Registration failed");
    }
  };

  /* =========================
     DROP SUBJECT
     ========================= */
  const dropSubject = async (code) => {
    if (!addDropOpen) {
      alert("Add / Drop window closed");
      return;
    }

    await fetch("http://localhost:5000/student/drop", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token
      },
      body: JSON.stringify({ code })
    });

    fetchAll();
  };

  /* =========================
     REVALUATION
     ========================= */
  const applyReval = async (subject) => {
    await fetch(`http://localhost:5000/student/reval/${subject}`, {
      method: "POST",
      headers: { Authorization: "Bearer " + token }
    });

    alert(`Revaluation applied for ${subject}`);
    fetchAll();
  };

  if (loading) return <p className="center">Loading...</p>;
  if (!data) return <p>No data found</p>;

  const marks = data.marks;
  const reval = marks.reval || {};
  const approval = marks.approval || {};
  const subjects = Object.keys(marks).filter(
    k => k !== "reval" && k !== "approval"
  );

  /* =========================
     UI
     ========================= */
  return (
    <div className="student-page">
      <h1 className="student-title">Student Dashboard</h1>

      <p className="credit-box">
        Total Credits: <b>{totalCredits}</b> / {MAX_CREDITS}
      </p>

      {/* OPTIONS */}
      <div className="option-grid">
        <button onClick={() => setView("marks")}>📊 Marks</button>
        <button onClick={() => setView("grades")}>🏅 Grades</button>
        <button onClick={() => setView("attendance")}>🧾 Attendance</button>
        <button onClick={() => setView("notes")}>📁 Notes</button>
        <button onClick={() => setView("timetable")}>🗓️ Timetable</button>
        <button onClick={registerSlots}>➕ Register Slots</button>
      </div>

      <div className="content-box">
        {!view && <p>Select an option</p>}

        {/* ===== TIMETABLE ===== */}
        {view === "timetable" && (
          <>
            <h3>Registered Timetable</h3>

            {registeredSlots.length === 0 ? (
              <p>No subjects registered yet</p>
            ) : (
              <table className="timetable">
                <thead>
                  <tr>
                    <th>Slot</th>
                    <th>Time</th>
                    <th>Subject</th>
                    <th>Credits</th>
                    {addDropOpen && <th>Action</th>}
                  </tr>
                </thead>
                <tbody>
                  {registeredSlots.map(s => (
                    <tr key={s.code}>
                      <td>{s.slot}</td>
                      <td>{SLOT_TIME[s.slot]}</td>
                      <td>{s.name}</td>
                      <td>{s.credits}</td>
                      {addDropOpen && (
                        <td>
                          <button
                            className="drop-btn"
                            onClick={() => dropSubject(s.code)}
                          >
                            Drop
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {!addDropOpen && (
              <p className="warning">Add / Drop window closed</p>
            )}
          </>
        )}

        {/* ===== MARKS ===== */}
        {view === "marks" && (
          <>
            <h3>Marks & Revaluation Status</h3>
            <ul>
              {subjects.map(sub => {
                const applied = reval[`${sub}_reval`] === 1;
                const approved = approval[`${sub}_approval`] === 1;

                return (
                  <li key={sub}>
                    <b>{sub}</b>: {marks[sub]} <br />
                    Revaluation Applied: {applied ? "✅ Yes" : "❌ No"} <br />
                    Approved: {approved ? "✅ Yes" : "❌ No"} <br />

                    {!applied && (
                      <button onClick={() => applyReval(sub)}>
                        Apply for Revaluation
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </>
        )}

        {/* ===== GRADES ===== */}
        {view === "grades" && (
          <>
            <h3>Grades</h3>
            <ul>
              {Object.entries(data.grades).map(([sub, val]) => (
                <li key={sub}>
                  <b>{sub}</b>: {val}
                </li>
              ))}
            </ul>
          </>
        )}

        {/* ===== ATTENDANCE ===== */}
        {view === "attendance" && (
          <>
            <h3>Attendance</h3>
            <ul>
              {Object.entries(data.attendance).map(([sub, val]) => (
                <li key={sub}>
                  <b>{sub}</b>: {val}
                </li>
              ))}
            </ul>
          </>
        )}

        {/* ===== NOTES ===== */}
        {view === "notes" && (
          <>
            <h3>Notes</h3>
            {notes.length === 0 && <p>No notes available</p>}
            <ul>
              {notes.map((n, i) => (
                <li key={i}>
                  <b>{n.subject}</b> — {n.originalName} <br />
                  <a
                    href={`http://localhost:5000/uploads/faculty/${n.teacherEmail}/${n.filename}`}
                    download
                  >
                    Download
                  </a>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}

export default Student;






