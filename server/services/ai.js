import {createOpenAI} from '@ai-sdk/openai'
import { generateObject } from 'ai';
import pMap from "p-map";
import { FileCodeSchema, FilePlanSchema, RevisionResultSchema } from './aiSchemas.js';
import { buildFileCodeSystem, FILE_PLAN_SYSTEM, REVISE_SYSTEM } from './prompts.js';
import { normalizeContent } from './contentNormalizer.js';
import { validateAndFixCode, validateRevisionContent } from './codeValidator.js';

// --- OpenRouter Model Client Setup ---
const MODEL = process.env.OPENROUTER_MODEL || "openrouter/free";
// Free providers are easily saturated by parallel structured-output calls.
// Keep the queue small and bound every request so a project never remains in
// "generating" forever when a provider stops responding.
const MAX_CONCURRENCY = parseInt(process.env.AI_MAX_CONCURRENCY || "3", 10);
const AI_REQUEST_TIMEOUT_MS = parseInt(process.env.AI_REQUEST_TIMEOUT_MS || "15000", 10);
const MAX_PROJECT_FILES = parseInt(process.env.AI_MAX_PROJECT_FILES || "6", 10);

const openrouter = createOpenAI({
    baseURL: "https://openrouter.ai/api/v1",
    apiKey: process.env.OPENROUTER_API_KEY,
})

const model = openrouter(MODEL);

// Some free-provider requests can remain open even when the SDK timeout is
// supplied. Race it against our own deadline so one slow component cannot
// keep the entire project in the generating state.
function generateObjectWithDeadline(options) {
    let timeoutId;
    const deadline = new Promise((_, reject) => {
        timeoutId = setTimeout(
            () => reject(new Error(`AI request timed out after ${AI_REQUEST_TIMEOUT_MS / 1000}s`)),
            AI_REQUEST_TIMEOUT_MS,
        );
    });

    return Promise.race([generateObject(options), deadline]).finally(() => clearTimeout(timeoutId));
}

function createStarterProject(prompt) {
    const title = (prompt || "My Website")
        .replace(/[<>]/g, "")
        .trim()
        .slice(0, 70) || "My Website";
    const safeTitle = JSON.stringify(title);

    return {
        description: title,
        usedFallback: true,
        files: {
            "/App.js": `import React from "react";\nimport "./styles.css";\n\nconst siteTitle = ${safeTitle};\n\nexport default function App() {\n  return (\n    <main>\n      <nav className="nav"><strong>{siteTitle}</strong><a href="#contact">Get started</a></nav>\n      <section className="hero">\n        <p className="eyebrow">BUILT FOR YOU</p>\n        <h1>{siteTitle}</h1>\n        <p className="lead">A polished starter website is ready. Customize it with the project chat when AI is available.</p>\n        <a className="button" href="#contact">Let’s work together</a>\n      </section>\n      <section className="cards">\n        {["Clear strategy", "Thoughtful design", "Ready to launch"].map((item, index) => <article key={item}><span>0{index + 1}</span><h2>{item}</h2><p>Everything you need to turn an idea into a confident online presence.</p></article>)}\n      </section>\n      <footer id="contact">© {new Date().getFullYear()} {siteTitle}</footer>\n    </main>\n  );\n}\n`,
            "/styles.css": `@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&family=Playfair+Display:wght@600;700&display=swap');\n\n* { box-sizing: border-box; }\nbody { margin: 0; background: #101828; color: #f8fafc; font-family: 'DM Sans', sans-serif; }\nmain { min-height: 100vh; background: radial-gradient(circle at 80% 10%, #2c5b80, transparent 33%), #101828; }\n.nav { display: flex; justify-content: space-between; align-items: center; max-width: 1120px; margin: auto; padding: 24px; }\na { color: inherit; text-decoration: none; }\n.nav a { border: 1px solid #93c5fd; border-radius: 99px; padding: 10px 16px; }\n.hero { max-width: 860px; margin: 0 auto; padding: 120px 24px 90px; text-align: center; }\n.eyebrow { color: #93c5fd; letter-spacing: .16em; font-size: .75rem; font-weight: 700; }\nh1 { font-family: 'Playfair Display', serif; font-size: clamp(3.5rem, 9vw, 7rem); line-height: .96; margin: 18px 0; }\n.lead { color: #cbd5e1; font-size: 1.2rem; line-height: 1.7; max-width: 620px; margin: 0 auto 32px; }\n.button { display: inline-block; background: #fbbf24; color: #172033; font-weight: 700; padding: 14px 22px; border-radius: 99px; }\n.cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; max-width: 1120px; margin: auto; padding: 0 24px 100px; }\narticle { background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.13); border-radius: 18px; padding: 28px; }\narticle span { color: #fbbf24; font-weight: 700; }\narticle h2 { margin-bottom: 8px; }\narticle p, footer { color: #cbd5e1; line-height: 1.6; }\nfooter { text-align: center; border-top: 1px solid rgba(255,255,255,.12); padding: 28px; }\n@media (max-width: 700px) { .cards { grid-template-columns: 1fr; } .hero { padding-top: 80px; } }\n`,
        },
    };
}

function isProviderUnavailable(error) {
    return /rate limit|statusCode: 429|api.?key|quota|no provider serves this model|no longer available|model.*not found|abort|timeout|timed out/i.test(String(error?.message || error));
}

// Generate a single file's code
async function generateSingleFile(file, allFiles, prompt, alreadyGeneratedFiles){
     const system = buildFileCodeSystem(allFiles, alreadyGeneratedFiles);

     const userMsg = `Project: ${prompt}\n\nWrite the complete code for: ${file.path}\nPurpose: ${file.description}`;

     console.log(`[AI] Creating file: ${file.path}...`);
     const { object } = await generateObjectWithDeadline({
        model,
        schema: FileCodeSchema,
        system,
        prompt: userMsg,
        maxRetries: 0,
        timeout: AI_REQUEST_TIMEOUT_MS,
     })

     let code = normalizeContent(object.code);

     if(code.trim().length === 0){
        throw new Error("Generated code is empty after normalization");
     }

     // Apply post-generation validation and auto-fixing
     const validation = validateAndFixCode(code, file.path, {allPlannedFiles: allFiles});

     code = validation.code;

     if(validation.warnings.length > 0){
        console.log(`[Validator] Code adjustments for ${file.path}:\n  - ${validation.warnings.join("\n  - ")}`);
     }

     console.log(`[AI] Created file: ${file.path} (${code.length} chars)`);
     return {path: file.path, code}
}

// Generate project files: plan first, then build files in order with fallback retries
export async function generateProject(prompt, callbacks){
    // Phase 1: Plan
    console.log(`[AI] Phase 1: Planning file structure for: "${prompt.slice(0,80)}..."`);
    let plan;
    try {
        ({ object: plan } = await generateObjectWithDeadline({
            model,
            schema: FilePlanSchema,
            system: FILE_PLAN_SYSTEM,
            prompt: `Plan a React website for: ${prompt}`,
            maxRetries: 0,
            timeout: AI_REQUEST_TIMEOUT_MS,
        }));
    } catch (error) {
        if (!isProviderUnavailable(error)) throw error;

        console.warn("[AI] Provider unavailable; creating a local starter project.");
        const starter = createStarterProject(prompt);
        const starterPlan = {
            projectName: starter.description,
            files: Object.keys(starter.files).map((path) => ({ path, description: "Starter website file" })),
        };
        await callbacks?.onPlan?.(starterPlan);
        for (const [path, code] of Object.entries(starter.files)) {
            await callbacks?.onFileStart?.(path);
            await callbacks?.onFileComplete?.(path, code);
        }
        return starter;
    }

    if(!plan.files.find((f)=> f.path === "/App.js")){
        plan.files.unshift({
            path: "/App.js",
            description: "Main application entry point",
            exports: "default App",
            imports: ["./styles.css"],
        })
    }

    if(!plan.files.find((f)=> f.path === "/styles.css")){
        plan.files.push({
             path: "/styles.css",
            description: "Global CSS: Google Font import, keyframe animations, utility classes",
            exports: "none",
            imports: [],
        })
    }

    // A compact plan produces a complete page much faster and avoids exhausting
    // the free provider with a request per tiny section.
    if (plan.files.length > MAX_PROJECT_FILES) {
        const appFile = plan.files.find((file) => file.path === "/App.js");
        const stylesFile = plan.files.find((file) => file.path === "/styles.css");
        const supportingFiles = plan.files.filter((file) => file.path !== "/App.js" && file.path !== "/styles.css");
        plan.files = [appFile, stylesFile, ...supportingFiles.slice(0, Math.max(0, MAX_PROJECT_FILES - 2))].filter(Boolean);
    }

    if(callbacks?.onPlan){
        await callbacks.onPlan(plan)
    }

    console.log(`[AI] Phase 2: Generating ${plan.files.length} files in parallel (concurrency=${MAX_CONCURRENCY}): ${plan.files.map((f)=> f.path).join(", ")}`);


    const files = {};
    let pendingFiles = plan.files.map((f)=>({...f}));
    let lastFailures = [];

    const maxRetryRounds = 0;

    for (let round = 0; round <= maxRetryRounds; round++) {
        if(pendingFiles.length === 0) break;

        if(round > 0){
            console.log(
                `[AI] Retry round ${round}/${maxRetryRounds} for ${pendingFiles.length} failed files: ${pendingFiles.map((f) => f.path).join(", ")}`,
            );
        }

        const results = await pMap(
            pendingFiles,
            async (file) => {
                try {
                    if (callbacks?.onFileStart){
                        await callbacks.onFileStart(file.path)
                    }

                    const singleResult = await generateSingleFile(file, plan.files, prompt, files)

                    if(callbacks?.onFileComplete){
                        await callbacks.onFileComplete(file.path, singleResult.code)
                    }
                    return {success: true, file, result: singleResult }
                } catch (err) {
                    return { success: false, file, error: err };
                }
            },
            {concurrency: MAX_CONCURRENCY},
        )

         const failedFiles = [];
         lastFailures = [];
         for (const entry of results) {
            if (entry.success) {
                const { path, code } = entry.result;
                files[path.startsWith("/") ? path : "/" + path] = code;
            }else{
                console.warn(`[AI] File ${entry.file.path} failed in round ${round}: ${entry.error?.message || entry.error}`);
                failedFiles.push(entry.file)
                lastFailures.push(entry);
            }
         }
         pendingFiles = failedFiles;
    }

    if(pendingFiles.length > 0){
        const failedPaths = pendingFiles.map((f)=>f.path).join(", ");
        console.error(`[AI] Failed to generate ${pendingFiles.length} files after all retry rounds: ${failedPaths}`);

        // A plan can succeed just before the provider quota is exhausted. In that
        // case every file request fails and there is no application entry point,
        // which previously marked the whole project as failed. Return a usable
        // local project instead of leaving the frontend with no result.
        if (!files["/App.js"] && lastFailures.some((entry) => isProviderUnavailable(entry.error))) {
            console.warn("[AI] Provider became unavailable during file generation; using a local starter project.");
            const starter = createStarterProject(prompt);
            for (const [path, code] of Object.entries(starter.files)) {
                await callbacks?.onFileStart?.(path);
                await callbacks?.onFileComplete?.(path, code);
            }
            return starter;
        }

        // Write a placeholder for every file that still failed, so the project
        // is still viewable instead of collapsing entirely.
        for (const file of pendingFiles) {
            const ext = file.path.split(".").pop()?.toLowerCase();

            if(ext === "css"){
                files[file.path] = `/* ${file.description} — Generation failed, please retry */\n`
            }else{
                files[file.path] = "import React from 'react';\n\n" + 
                `// ⚠️ This file could not be generated. Please retry.\n` +
                `// Purpose: ${file.description}\n\n` + 
                "export default function Placeholder() {\n" +
                "  return (\n" +
                    "    <div className='p-8 text-center text-zinc-400'>\n" +
                    "      <p>⚠️ Component failed to generate. Please try again.</p>\n" +
                    "    </div>\n" +
                    "  );\n" +
                    "}\n";
            }
        }

    }

    if(!files["/App.js"]){
        throw new Error("AI did not generate /App.js entry point");
    }

    return {files, description: plan.projectDescription}
}

function createLocalRevision(prompt, relevantFiles) {
    const app = relevantFiles["/App.js"];
    const wantsAppointment = /appointment|booking|schedule|consultation/i.test(prompt);

    if (wantsAppointment && typeof app === "string" && app.includes("</main>")) {
        return {
            operations: [{
                op: "update",
                path: "/App.js",
                search: "</main>",
                replace: `      <section id="appointment" style={{ padding: "64px 24px", textAlign: "center", background: "#eff6ff" }}>
        <p style={{ color: "#2563eb", fontWeight: 700, letterSpacing: ".08em" }}>BOOK A TIME</p>
        <h2 style={{ fontSize: "2.25rem", margin: "12px 0" }}>Let's plan your next step.</h2>
        <p style={{ marginBottom: "24px" }}>Choose a convenient time and we will get back to you shortly.</p>
        <a className="button" href="mailto:hello@example.com?subject=Appointment request">Book an appointment</a>
      </section>
    </main>`,
            }],
            description: "Added an appointment section with a booking call-to-action.",
        };
    }

    return {
        operations: [],
        description: "The AI revision service is temporarily unavailable, so your project was left unchanged. Please try again shortly.",
    };
}

export async function reviseProject(prompt, manifest, relevantFiles, recentMessages){
    const contextParts = [];

    contextParts.push("## Current Project Files (manifest)");
    contextParts.push("```");
    for (const f of manifest) {
        contextParts.push(`${f.path} (${f.hash}, ${f.size}B)`)
    }
    contextParts.push("```");

    if(Object.keys(relevantFiles).length > 0){
        contextParts.push("\n## File Contents (for reference)");
        for (const [path, content] of Object.entries(relevantFiles)) {
        contextParts.push(`\n### ${path}\n\`\`\`\n${content}\n\`\`\``)
    }
    }

    if(recentMessages.length > 0){
        contextParts.push("\n## Recent Conversation");
        for (const msg of recentMessages.slice(-3)) {
        contextParts.push(`${msg.role}: ${msg.content}`)
    }
    }

    contextParts.push(`\n## Revision Request\n${prompt}`);

    console.log("[AI] Revising project...");

    let rawParsed;
    try {
        ({ object: rawParsed } = await generateObjectWithDeadline({
            model,
            schema: RevisionResultSchema,
            system: REVISE_SYSTEM,
            prompt: contextParts.join("\n"),
            maxRetries: 0,
            timeout: AI_REQUEST_TIMEOUT_MS,
        }));
    } catch (error) {
        console.warn(`[AI] Revision provider failed: ${error.message}`);
        return createLocalRevision(prompt, relevantFiles);
    }

    if(rawParsed && Array.isArray(rawParsed.operations)){
        rawParsed.operations = rawParsed.operations.map((op)=>{
            if(!op || typeof op !== "object") return op;

            let opStr = String(op.op || "").trim().toLowerCase();

            if(["create", "add", "new"].includes(opStr)) op.op = "create";
            else if (["update", "edit", "modify", "patch"].includes(opStr)) op.op = "update";
            else if (["delete", "remove", "del", "rm"].includes(opStr)) op.op = "delete";

            if(op.path && typeof op.path === "string" && !op.path.startsWith("/")){
                op.path = "/" + op.path;
            }

            if (op.content) op.content = normalizeContent(op.content);
            if (op.search) op.search = normalizeContent(op.search);
            if (op.replace) op.replace = normalizeContent(op.replace);

            if (op.op === "create" && op.content){
                const validation = validateRevisionContent(op.content, op.path, "create");
                op.content = validation.content;
                if(validation.warnings.length > 0){
                    console.log(`[Validator] Revision Create adjustments for ${op.path}:\n  - ${validation.warnings.join("\n  - ")}`);
                }
            }else if(op.op === "update" && op.replace){
                 const validation = validateRevisionContent(op.replace, op.path, "update");
                 op.replace = validation.content;
                 if(validation.warnings.length > 0){
                    console.log(`[Validator] Revision Update adjustments for ${op.path}:\n  - ${validation.warnings.join("\n  - ")}`);
                 }
            }
            return op;
        })
    }
    return rawParsed;
}
