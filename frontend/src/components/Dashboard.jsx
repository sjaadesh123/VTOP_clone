import { useEffect, useState } from "react";
import axios from "axios";
import { logout, getRole } from "../services/auth";
import { useNavigate } from "react-router-dom";

function Dashboard() {
  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    axios
      .get("http://localhost:5000/users", {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      })
      .then((res) => setUsers(res.data))
      .catch(() => setError("Failed to load users"));
  }, []);

  return (
    <div>
      <h2>Dashboard</h2>

      {error && <p style={{ color: "red" }}>{error}</p>}

      <ul>
        {users.map((u, i) => (
          <li key={i}>{u.email} — {u.role}</li>
        ))}
      </ul>
    </div>
  );
}


export default Dashboard;

