import { useEffect, useState } from "react";
import { ArrowLeft, Code2, Eye, Send } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import FullPagePreview from "../components/FullPagePreview.jsx";
import Loading from "../components/Loading.jsx";
import { useAppContext } from "../context/AppContext.jsx";

const isProcessing = (status) => ["pending", "generating", "revising"].includes(status);

export default function Builderpage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [prompt, setPrompt] = useState("");
  const [showPreview, setShowPreview] = useState(true);
  const { activeProject, loadingActiveProject, loadProject, handleChat, chatLoading, activeFile, setActiveFile } = useAppContext();

  useEffect(() => { loadProject(id); }, [id, loadProject]);
  useEffect(() => {
    if (!activeProject || !isProcessing(activeProject.status)) return;
    const timer = window.setInterval(() => loadProject(id, true), 1500);
    return () => window.clearInterval(timer);
  }, [activeProject?.status, id, loadProject]);

  if (loadingActiveProject || !activeProject) return <Loading />;

  const files = Object.keys(activeProject.files || {});
  const websiteReady = activeProject.status === "completed" && files.length > 0;
  const submit = (event) => {
    event.preventDefault();
    if (prompt.trim()) {
      handleChat(prompt);
      setPrompt("");
    }
  };

  return (
    <main className="flex h-screen flex-col bg-zinc-950 text-zinc-100">
      <header className="flex h-14 items-center justify-between border-b border-white/10 px-5">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate("/")} className="rounded p-1 hover:bg-white/10"><ArrowLeft size={18} /></button>
          <span className="font-semibold">{activeProject.name}</span><span className="text-xs text-zinc-400">v{activeProject.version}</span>
        </div>
        <div className="flex items-center gap-2">
          {websiteReady && <button onClick={() => setShowPreview((current) => !current)} className="flex items-center gap-2 rounded-md border border-white/15 px-3 py-1.5 text-sm hover:bg-white/10">{showPreview ? <Code2 size={15} /> : <Eye size={15} />}{showPreview ? "Code" : "Preview"}</button>}
          <button onClick={() => window.open(`/preview/${id}`, "_blank")} className="flex items-center gap-2 rounded-md bg-white px-3 py-1.5 text-sm font-medium text-zinc-900"><Eye size={15} />Open preview</button>
        </div>
      </header>
      <div className="flex min-h-0 flex-1">
        <aside className="flex w-80 shrink-0 flex-col border-r border-white/10 bg-zinc-900/50">
          <div className="border-b border-white/10 px-4 py-3 text-sm font-medium">Project chat</div>
          <div className="flex-1 space-y-4 overflow-auto p-4">{(activeProject.messages || []).map((message, index) => <div key={index} className={`rounded-lg p-3 text-sm ${message.role === "user" ? "ml-6 bg-red-600" : "mr-4 bg-white/10 text-zinc-200"}`}>{message.content}</div>)}</div>
          <form onSubmit={submit} className="border-t border-white/10 p-3"><div className="flex gap-2"><input value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder="Ask for a change..." className="min-w-0 flex-1 rounded-md bg-white/10 px-3 py-2 text-sm outline-none placeholder:text-zinc-500 focus:ring-1 focus:ring-red-500" /><button disabled={chatLoading} className="rounded-md bg-red-600 p-2 disabled:opacity-50"><Send size={16} /></button></div></form>
        </aside>
        <section className="flex min-w-0 flex-1 flex-col">
          {isProcessing(activeProject.status) && <div className="border-b border-amber-400/20 bg-amber-400/10 px-4 py-2 text-sm text-amber-200">Generating your website{activeProject.currentFile ? `: ${activeProject.currentFile}` : "…"}</div>}
          {activeProject.status === "failed" && <div className="border-b border-red-400/20 bg-red-400/10 px-4 py-2 text-sm text-red-200">Generation failed: {activeProject.error || "Unknown error"}</div>}
          {websiteReady && showPreview ? <FullPagePreview files={activeProject.files} embedded /> : <>
            <div className="flex gap-1 overflow-auto border-b border-white/10 bg-zinc-900 px-3 py-2">{files.map((file) => <button key={file} onClick={() => setActiveFile(file)} className={`rounded px-3 py-1.5 text-xs ${activeFile === file ? "bg-white/10 text-white" : "text-zinc-400 hover:text-white"}`}><Code2 size={13} className="mr-1 inline" />{file.split("/").pop()}</button>)}</div>
            <pre className="min-h-0 flex-1 overflow-auto p-6 text-sm leading-6 text-zinc-300">{activeProject.files?.[activeFile] || (activeProject.status === "failed" ? "No files were generated." : "Waiting for generated files…")}</pre>
          </>}
        </section>
      </div>
    </main>
  );
}
