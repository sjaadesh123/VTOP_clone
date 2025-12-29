import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./components/Login.jsx";
import Signup from "./components/Signup.jsx";
import Dashboard from "./components/Dashboard.jsx";
import PrivateRoute from "./components/PrivateRoute.jsx";
import Admin from "./components/admin.jsx";
import Faculty from "./components/faculty.jsx";
import Student from "./components/student.jsx";
//import faculty from "./components/faculty.jsx";
import Parent from "./components/Parent.jsx";




function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route
          path="/dashboard"
          element={
            <PrivateRoute>
              <Dashboard />
            </PrivateRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <PrivateRoute>
              <Admin />
            </PrivateRoute>
          }
          
        />
        <Route
          path="/faculty"
          element={
            <PrivateRoute>
              <Faculty/>
            </PrivateRoute>
          }
          
        />
        <Route
          path="/student"
          element={
            <PrivateRoute>
              <Student/>
            </PrivateRoute>
          }
          
        />
        <Route
  path="/parent"
  element={
    <PrivateRoute role="parent">
      <Parent />
    </PrivateRoute>
  }
/>





      </Routes>
    </BrowserRouter>
  );
}

export default App;



