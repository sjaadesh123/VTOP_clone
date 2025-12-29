import { useEffect, useState } from "react";
import "./Admin.css";

function Admin() {
  const [users, setUsers] = useState([]);
  const [studentData, setStudentData] = useState([]);
  const [parentMap, setParentMap] = useState([]);

  const [editingEmail, setEditingEmail] = useState(null);
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("");

  const [parentEmail, setParentEmail] = useState("");
  const [studentEmail, setStudentEmail] = useState("");

  const token = localStorage.getItem("token");

  /* =========================
     FETCH FUNCTIONS
     ========================= */
  const fetchUsers = () => {
    fetch("http://localhost:5000/users", {
      headers: { Authorization: "Bearer " + token }
    })
      .then(res => res.json())
      .then(data => setUsers(data));
  };

  const fetchStudentData = () => {
    fetch("http://localhost:5000/admin/student-data", {
      headers: { Authorization: "Bearer " + token }
    })
      .then(res => res.json())
      .then(data => setStudentData(data));
  };

  const fetchParentMap = () => {
    fetch("http://localhost:5000/admin/parent-map", {
      headers: { Authorization: "Bearer " + token }
    })
      .then(res => res.json())
      .then(data => setParentMap(data));
  };

  useEffect(() => {
    fetchUsers();
    fetchStudentData();
    fetchParentMap();
  }, []);

  /* =========================
     USER MANAGEMENT
     ========================= */
  const editUser = (user) => {
    setEditingEmail(user.email);
    setPassword(user.password);
    setRole(user.role);
  };

  const saveUser = async (email) => {
    await fetch(`http://localhost:5000/users/${email}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token
      },
      body: JSON.stringify({ password, role })
    });

    fetchUsers();
    setEditingEmail(null);
  };

  /* =========================
     REVALUATION APPROVAL
     ========================= */
  const approveReval = async (email, subject) => {
    await fetch("http://localhost:5000/admin/approve-reval", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token
      },
      body: JSON.stringify({ email, subject })
    });

    alert(`Revaluation approved for ${subject}`);
    fetchStudentData();
  };

  /* =========================
     PARENT–STUDENT PAIRING
     ========================= */
  const pairParentStudent = async () => {
    if (!parentEmail || !studentEmail) {
      alert("Select both parent and student");
      return;
    }

    await fetch("http://localhost:5000/admin/pair-parent", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token
      },
      body: JSON.stringify({ parentEmail, studentEmail })
    });

    alert("Parent paired with student");
    setParentEmail("");
    setStudentEmail("");
    fetchParentMap();
  };

  return (
    <div className="admin-page">
      <h1 className="admin-title">Admin Dashboard</h1>

      {/* ================= USER MANAGEMENT ================= */}
      <h2>User Management</h2>
      <div className="user-grid">
        {users.map(user => (
          <div key={user.email} className="user-card">
            <p className="email">{user.email}</p>

            {editingEmail === user.email ? (
              <>
                <input
                  className="input"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                />
                <select
                  className="select"
                  value={role}
                  onChange={e => setRole(e.target.value)}
                >
                  <option value="student">Student</option>
                  <option value="faculty">Faculty</option>
                  <option value="parent">Parent</option>
                  <option value="admin">Admin</option>
                </select>
                <button className="save-btn" onClick={() => saveUser(user.email)}>
                  Save
                </button>
              </>
            ) : (
              <>
                <p>Password: {user.password}</p>
                <p>Role: {user.role}</p>
                <button className="edit-btn" onClick={() => editUser(user)}>
                  Edit
                </button>
              </>
            )}
          </div>
        ))}
      </div>

      {/* ================= REVALUATION REQUESTS ================= */}
      <h2 style={{ marginTop: "40px" }}>Revaluation Requests</h2>

      {studentData.map(student =>
        Object.keys(student.marks.reval || {}).map(key => {
          const approvalKey = key.replace("_reval", "_approval");
          if (
            student.marks.reval[key] === 1 &&
            student.marks.approval[approvalKey] === 0
          ) {
            const subject = key.replace("_reval", "");
            return (
              <div key={student.email + subject} className="user-card">
                <p><b>Student:</b> {student.email}</p>
                <p><b>Subject:</b> {subject}</p>
                <button
                  className="save-btn"
                  onClick={() => approveReval(student.email, subject)}
                >
                  Approve Revaluation
                </button>
              </div>
            );
          }
          return null;
        })
      )}

      {/* ================= PARENT–STUDENT PAIRING ================= */}
      <h2 style={{ marginTop: "40px" }}>Pair Parent & Student</h2>

      <div className="user-card">
        <select className="select" value={parentEmail}
          onChange={e => setParentEmail(e.target.value)}>
          <option value="">Select Parent</option>
          {users.filter(u => u.role === "parent").map(p => (
            <option key={p.email} value={p.email}>{p.email}</option>
          ))}
        </select>

        <select className="select" value={studentEmail}
          onChange={e => setStudentEmail(e.target.value)}>
          <option value="">Select Student</option>
          {users.filter(u => u.role === "student").map(s => (
            <option key={s.email} value={s.email}>{s.email}</option>
          ))}
        </select>

        <button className="save-btn" onClick={pairParentStudent}>
          Pair Parent & Student
        </button>
      </div>

      {/* ================= PARENT–CHILD MAPPINGS ================= */}
      <h2 style={{ marginTop: "40px" }}>Parent–Child Mappings</h2>

      {parentMap.length === 0 && <p>No mappings found</p>}
      
      {parentMap.map(entry => (
  <div key={entry.parentEmail + (entry.studentEmail || "")} className="user-card">
    <p><b>Parent:</b> {entry.parentEmail}</p>
    <p><b>Children:</b></p>
    <ul>
      {(entry.students || [entry.studentEmail]).map(child => (
        <li key={child}>{child}</li>
      ))}
    </ul>
  </div>
))}

      
    </div>
  );
}

export default Admin;




