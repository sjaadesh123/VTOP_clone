import { useEffect, useState } from "react";
import "./Parent.css";

function Parent() {
  const [wards, setWards] = useState([]);
  const [selectedWard, setSelectedWard] = useState(null);
  const [view, setView] = useState(null);

  const token = localStorage.getItem("token");

  /* =========================
     FETCH WARDS (CHILDREN)
     ========================= */
  useEffect(() => {
    fetch("http://localhost:5000/parent/data", {
      headers: {
        Authorization: "Bearer " + token
      }
    })
      .then(res => {
        if (!res.ok) throw new Error("Failed to load parent data");
        return res.json();
      })
      .then(data => {
        // ✅ backend returns ARRAY of student objects
        setWards(Array.isArray(data) ? data : []);
      })
      .catch(err => alert(err.message));
  }, [token]);

  return (
    <div className="parent-page">
      <h1 className="parent-title">Parent Dashboard</h1>

      {/* ================= SELECT WARD ================= */}
      <div className="ward-select">
        <h3>Select Child</h3>

        <select
          value={selectedWard?.email || ""}
          onChange={e => {
            const ward = wards.find(w => w.email === e.target.value);
            setSelectedWard(ward || null);
            setView(null);
          }}
        >
          <option value="">-- Select Child --</option>
          {wards.map(ward => (
            <option key={ward.email} value={ward.email}>
              {ward.email}
            </option>
          ))}
        </select>
      </div>

      {/* ================= CHILD DETAILS ================= */}
      {selectedWard && (
        <>
          <div className="option-grid">
            <button onClick={() => setView("marks")} className="option-card">
              📊 Marks
            </button>
            <button onClick={() => setView("grades")} className="option-card">
              🏅 Grades
            </button>
            <button onClick={() => setView("attendance")} className="option-card">
              🧾 Attendance
            </button>
          </div>

          <div className="content-box">
            {!view && <p>Select an option</p>}

            {/* ================= MARKS ================= */}
            {view === "marks" && (
              <>
                <h3>Marks</h3>
                <ul>
                  {Object.entries(selectedWard.marks || {})
                    .filter(([k]) => k !== "reval" && k !== "approval")
                    .map(([sub, val]) => (
                      <li key={sub}>
                        <b>{sub}</b>: {val}
                      </li>
                    ))}
                </ul>
              </>
            )}

            {/* ================= GRADES ================= */}
            {view === "grades" && (
              <>
                <h3>Grades</h3>
                <ul>
                  {Object.entries(selectedWard.grades || {}).map(
                    ([sub, val]) => (
                      <li key={sub}>
                        <b>{sub}</b>: {val}
                      </li>
                    )
                  )}
                </ul>
              </>
            )}

            {/* ================= ATTENDANCE ================= */}
            {view === "attendance" && (
              <>
                <h3>Attendance</h3>
                <ul>
                  {Object.entries(selectedWard.attendance || {}).map(
                    ([sub, val]) => (
                      <li key={sub}>
                        <b>{sub}</b>: {val}
                      </li>
                    )
                  )}
                </ul>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default Parent;




