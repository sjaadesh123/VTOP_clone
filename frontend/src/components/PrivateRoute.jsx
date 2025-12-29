import { Navigate } from "react-router-dom";
import { getToken } from "../services/auth";

const PrivateRoute = ({ children }) => {
  return getToken() ? children : <Navigate to="/login" />;
};

export default PrivateRoute;



