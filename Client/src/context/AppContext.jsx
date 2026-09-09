import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../api/api";

const AppContext = createContext(undefined);

export function AppContextProvider({ children }) {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [projects, setProjects] = useState([]);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [activeProject, setActiveProject] = useState(null);
  const [loadingActiveProject, setLoadingActiveProject] = useState(false);
  const [chatLoading, setChatLoading] = useState(false);
  const [generatingProject, setGeneratingProject] = useState(false);
  const [activeFile, setActiveFile] = useState("/App.js");
  const [showCode, setShowCode] = useState(false);

  useEffect(() => { api.get("/api/auth/me").then(({ data }) => setUser(data.user)).catch(() => setUser(null)).finally(() => setLoadingUser(false)); }, []);
  const login = async (email, password) => { const { data } = await api.post("/api/auth/login", { email, password }); setUser(data.user); return data.user; };
  const register = async (name, email, password) => { const { data } = await api.post("/api/auth/register", { name, email, password }); setUser(data.user); return data.user; };
  const logout = async () => { await api.post("/api/auth/logout"); setUser(null); setProjects([]); navigate("/login"); toast.success("Signed out"); };
  const loadProjects = useCallback(async () => { if (!user) return; setLoadingProjects(true); try { const { data } = await api.get("/api/projects"); setProjects(data); } catch { toast.error("Could not load projects"); } finally { setLoadingProjects(false); } }, [user]);
  const loadProject = useCallback(async (id, silent = false) => { if (!user) return; if (!silent) setLoadingActiveProject(true); try { const { data } = await api.get(`/api/projects/${id}`); setActiveProject(data); setActiveFile((previous) => data.files?.[previous] ? previous : Object.keys(data.files || {})[0] || "/App.js"); return data; } catch { if (!silent) { toast.error("Could not load project"); navigate("/"); } } finally { if (!silent) setLoadingActiveProject(false); } }, [navigate, user]);
  const handleGenerate = useCallback(async (prompt) => { if (!user) return; setGeneratingProject(true); try { const { data } = await api.post("/api/projects", { prompt }); setProjects((current) => [data, ...current]); toast.success("Your project is ready"); navigate(`/builder/${data._id}`); } catch { toast.error("Could not create project"); } finally { setGeneratingProject(false); } }, [navigate, user]);
  const handleDelete = useCallback(async (id) => { try { await api.delete(`/api/projects/${id}`); setProjects((current) => current.filter((project) => project._id !== id)); toast.success("Project deleted"); } catch { toast.error("Could not delete project"); } }, []);

  return <AppContext.Provider value={{ user, loadingUser, login, register, logout, projects, Projects: projects, loadingProjects, activeProject, loadingActiveProject, chatLoading, generatingProject, activeFile, showCode, ShowCode: showCode, setActiveFile, setShowCode, loadProjects, loadProject, handleGenerate, handleDelete }}>{children}</AppContext.Provider>;
}

export function useAppContext() { const context = useContext(AppContext); if (!context) throw new Error("useAppContext must be used within an AppContextProvider"); return context; }
