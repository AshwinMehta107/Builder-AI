import express from "express";
import "dotenv/config";
import cors from "cors";
import cookieParser from "cookie-parser";
import { connectToDatabase } from "./config/db.js";
import authRouter from "./routes/authRoutes.js";
import projectRouter from "./routes/projectRoutes.js";
import { Project } from "./models/Project.js";



const app = express();

await connectToDatabase()

// Generation runs in this Node process. If it restarts, no background job is
// left to finish an in-progress project; mark it clearly instead of keeping
// the UI stuck on "Generating" forever.
await Project.updateMany(
    { status: { $in: ["pending", "generating", "revising"] } },
    {
        $set: {
            status: "failed",
            currentFile: null,
            error: "Generation was interrupted by a server restart. Please create the project again.",
        },
    },
);

// Build the allowlist defensively: trim whitespace, drop trailing slashes and
// any empty entries. A raw process.env.ORIGINS.split(",") leaves spaces and
// slashes on each origin, so no request ever matches and CORS silently blocks
// the response (the browser then surfaces it as a bare "Network Error").
const allowedOrigins = [
  "http://localhost:5173",
  "https://builder-ai-frontend-sooty.vercel.app",
  ...(process.env.ORIGINS || "").split(","),
]
  .map((origin) => origin.trim().replace(/\/+$/, ""))
  .filter(Boolean);

console.log("Allowed Origins:", allowedOrigins);



app.use(
    cors({
        origin(origin, callback) {
            // Allow non-browser tools (curl, server-to-server) that send no Origin.
            if (!origin) return callback(null, true);
            if (allowedOrigins.includes(origin)) return callback(null, true);
            return callback(new Error(`Origin ${origin} not allowed by CORS`));
        },
        credentials: true,
    }),
)
app.use(cookieParser())
app.use(express.json())

app.get("/",(req,res)=> res.send("Server is live"))

app.use("/api/auth",authRouter)
app.use("/api/projects", projectRouter)


// Centralized error handler
app.use((err, _req, res, _next)=>{
     console.error(`[error] ${err.message}`);
     res.status(500).json({error: err.message})
})
const port = process.env.PORT || 3000;

app.listen(port, ()=>{
    console.log(`server is running at http://localhost:${port}`)
})

