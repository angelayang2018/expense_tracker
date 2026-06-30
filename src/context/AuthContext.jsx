import { createContext, useContext, useMemo, useState } from "react";

const USERS_KEY = "receipto_users";
const SESSION_KEY = "receipto_session";

const AuthContext = createContext(null);

function readUsers() {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function readSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeSession(user) {
  if (user) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(SESSION_KEY);
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => readSession());
  const [authView, setAuthView] = useState("login");

  const signUp = ({ name, email, password }) => {
    const trimmedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (!trimmedName || !normalizedEmail || !password) {
      throw new Error("All fields are required.");
    }
    if (password.length < 6) {
      throw new Error("Password must be at least 6 characters.");
    }

    const users = readUsers();
    if (users.some((u) => u.email === normalizedEmail)) {
      throw new Error("An account with this email already exists.");
    }

    const newUser = {
      id: crypto.randomUUID(),
      name: trimmedName,
      email: normalizedEmail,
      password,
      createdAt: new Date().toISOString(),
    };

    writeUsers([...users, newUser]);

    const session = {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      createdAt: newUser.createdAt,
    };
    writeSession(session);
    setUser(session);
    setAuthView("login");
    return session;
  };

  const login = ({ email, password }) => {
    const normalizedEmail = email.trim().toLowerCase();
    const match = readUsers().find(
      (u) => u.email === normalizedEmail && u.password === password
    );

    if (!match) {
      throw new Error("Invalid email or password.");
    }

    const session = {
      id: match.id,
      name: match.name,
      email: match.email,
      createdAt: match.createdAt,
    };
    writeSession(session);
    setUser(session);
    return session;
  };

  const logout = () => {
    writeSession(null);
    setUser(null);
    setAuthView("login");
  };

  const resetPassword = ({ currentPassword, newPassword }) => {
    if (!user) {
      throw new Error("You must be signed in to reset your password.");
    }
    if (!currentPassword || !newPassword) {
      throw new Error("All password fields are required.");
    }
    if (newPassword.length < 6) {
      throw new Error("New password must be at least 6 characters.");
    }
    if (currentPassword === newPassword) {
      throw new Error("New password must be different from your current password.");
    }

    const users = readUsers();
    const index = users.findIndex((u) => u.id === user.id);
    if (index === -1) {
      throw new Error("Account not found.");
    }
    if (users[index].password !== currentPassword) {
      throw new Error("Current password is incorrect.");
    }

    users[index] = { ...users[index], password: newPassword };
    writeUsers(users);
  };

  const deleteAccount = ({ password }) => {
    if (!user) {
      throw new Error("You must be signed in to delete your account.");
    }
    if (!password) {
      throw new Error("Enter your password to confirm deletion.");
    }

    const users = readUsers();
    const match = users.find((u) => u.id === user.id);
    if (!match) {
      throw new Error("Account not found.");
    }
    if (match.password !== password) {
      throw new Error("Password is incorrect.");
    }

    writeUsers(users.filter((u) => u.id !== user.id));
    logout();
  };

  const value = useMemo(
    () => ({
      user,
      authView,
      setAuthView,
      signUp,
      login,
      logout,
      resetPassword,
      deleteAccount,
    }),
    [user, authView]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider.");
  }
  return context;
}
