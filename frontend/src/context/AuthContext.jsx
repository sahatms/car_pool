
import { createContext, useContext, useEffect, useState } from "react";
import {
    loginAdmin,
    getCurrentUser,
    logoutAdmin,
    getToken,
    removeToken,
} from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    // Memeriksa sesi login ketika aplikasi dibuka
    useEffect(() => {
        async function checkLogin() {
            if (!getToken()) {
                setLoading(false);
                return;
            }

            try {
                const result = await getCurrentUser();
                setUser(result.user);
            } catch (error) {
                removeToken();
                setUser(null);
            } finally {
                setLoading(false);
            }
        }

        checkLogin();
    }, []);

    // Login Admin
    async function login(email, password) {
        const result = await loginAdmin({ email, password });
        setUser(result.user);
        return result;
    }

    // Logout Admin
    async function logout() {
        try {
            await logoutAdmin();
        } finally {
            removeToken();
            setUser(null);
        }
    }

    return (
        <AuthContext.Provider
            value={{
                user,
                loading,
                isAuthenticated: Boolean(user),
                login,
                logout,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error("useAuth harus digunakan di dalam AuthProvider.");
    }

    return context;
}
