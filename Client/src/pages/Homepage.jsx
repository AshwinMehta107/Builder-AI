import { useEffect } from "react";
import { ArrowRight, Clock3, Trash2 } from "lucide-react";
import moment from "moment";
import { useNavigate } from "react-router-dom";
import Promptinginput from "../components/Promptinginput";
import { homeTags } from "../assets/assets";
import { useAppContext } from "../context/AppContext";

export default function Homepage() {
  const navigate = useNavigate();
  const {
    user,
    projects,
    loadingProjects,
    generatingProject,
    loadProjects,
    handleGenerate,
    handleDelete,
    logout,
  } = useAppContext();
  useEffect(() => {
    loadProjects();
  }, [loadProjects]);
  return (
    <main className="min-h-screen overflow-x-hidden text-white home-background">
      <nav className="mx-auto flex max-w-[1400px] items-center justify-between px-7 py-6">
        <div className="flex items-center gap-2.5">
          <img
            src="/logo.svg"
            alt="Builder AI"
            className="size-8 brightness-0 invert"
          />
          <span className="text-2xl font-semibold tracking-tight">
            BuilderAI
          </span>
        </div>
        <div className="flex items-center gap-4 text-sm text-white/80">
          <span>{user?.name || "John Doe"}</span>
          <button
            onClick={logout}
            className="rounded-md border border-white/20 px-3 py-1.5 text-xs text-white transition hover:bg-white/10"
          >
            Sign out
          </button>
        </div>
      </nav>
      <section className="mx-auto flex w-full max-w-4xl flex-col items-center px-6 pb-20 pt-6 text-center sm:pt-12">
        <div className="mb-6 flex items-center rounded-full border border-white/15 bg-white/10 text-xs text-white/85">
          <span className="rounded-full bg-red-600 px-3 py-1.5 font-semibold tracking-wide text-white">
            PROMO
          </span>
          <span className="px-3">Create your first project for free</span>
        </div>
        <h1 className="max-w-3xl text-5xl font-medium leading-[.96] tracking-tight sm:text-7xl">
          Let’s build your app
          <br />
          together
        </h1>
        <p className="mt-7 max-w-2xl text-base leading-relaxed text-white/75 sm:text-lg">
          Describe your idea and watch AI design, structure and launch your
          website instantly. No coding required.
        </p>
        <div className="mt-12 w-full max-w-3xl">
          <Promptinginput
            onSubmit={handleGenerate}
            loading={generatingProject}
            placeholder="Create a portfolio website..."
            variant="glass"
            autoFocus
          />
        </div>
        <div className="masked-marquee mt-5 w-full max-w-3xl overflow-hidden">
          <div className="animate-marquee gap-3">
            {[...homeTags, ...homeTags].map((tag, index) => (
              <button
                key={`${tag}-${index}`}
                onClick={() => handleGenerate(tag)}
                disabled={generatingProject}
                className="shrink-0 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-medium text-white/90 transition hover:bg-white/20 disabled:opacity-50"
              >
                {tag}
              </button>
            ))}
          </div>
        </div>
        {!loadingProjects && projects.length > 0 && (
          <section className="mt-14 w-full max-w-3xl text-left">
            <div className="mb-3 flex items-center justify-between border-b border-white/20 pb-4">
              <p className="text-xs font-bold uppercase tracking-[.14em]">
                All projects
              </p>
              <span className="text-xs text-white/75">
                {projects.length}{" "}
                {projects.length === 1 ? "project" : "projects"}
              </span>
            </div>
            <div className="space-y-2">
              {projects.map((project) => (
                <article
                  key={project._id}
                  onClick={() => navigate(`/builder/${project._id}`)}
                  className="group flex cursor-pointer items-center justify-between rounded-xl border border-white/20 bg-white/10 px-5 py-4 backdrop-blur-sm transition hover:bg-white/15"
                >
                  <div className="min-w-0">
                    <p className="truncate text-base font-semibold">
                      {project.name}
                    </p>
                    <div className="mt-1 flex items-center gap-3 text-xs text-white/70">
                      <span className="flex items-center gap-1">
                        <Clock3 size={12} />
                        {moment(
                          project.updatedAt || project.createdAt,
                        ).fromNow()}
                      </span>
                      <span>v{project.version}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={(event) => {
                        event.stopPropagation();
                        handleDelete(project._id);
                      }}
                      aria-label={`Delete ${project.name}`}
                      className="rounded-md p-2 text-white/65 opacity-0 transition hover:bg-white/10 hover:text-red-200 group-hover:opacity-100"
                    >
                      <Trash2 size={16} />
                    </button>
                    <ArrowRight size={18} />
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
      </section>
    </main>
  );
}
