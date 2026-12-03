import { Navigate, Outlet } from "react-router-dom";

const RotaProtegida = () => {
    
    const token = localStorage.getItem("token");

    if (!token) {
        return <Navigate to="/login" replace />;
    }

    return <Outlet />;
};

export default RotaProtegida;