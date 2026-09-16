import React from "react";
import { useParams } from "react-router-dom";
import api from "../api/api"
import Loading from "../components/Loading";
import { AlertCircleIcon  } from "lucide-react"
import FullPagePreview from "./FullPagePreview"; "../components/FullPagePreview"

const PublishPage = () => {
  const { id } = useParams();
  const [Project, setProject] = useState(null);
  const [loading, setloading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;

    const fetchPublicProject = async () => {
      try {
        const { data } = await api.get("/api/projects/public/${id}");
        setProject(data);
      } catch (err) {
        console.error("Failed to load Public project:", err);
        setError(
          err?.response?.data?.error ||
            "This website is not available or is not published yet.",
        );
      } finally {
        setloading(false);
      }
    };

    fetchPublicProject();
  }, [id]);

  if (loading) {
    return <Loading/>;
  }

  if (error || !Project) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-zinc-50 px-4 text-center">
        <div className="w-12 h-12 rounded-full bg-red flex items-center justify-center text-red-600 mb-4">
          <AlertCircleIcon size={24} />
        </div>
        <h1 className="text-lg font-semibold text-zinc-900 mb-1.5">
          Website unavailble
          <p className="text-sm text-zinc-500 max-w-sm leading-relaxed mb-6">{error}</p>

          <div className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
            Builder AI
          </div>
        </h1>
      </div>
    );
  }

  return (
  <FullPagePreview files = {Project.files}/>
  )
}

export default PublishPage
