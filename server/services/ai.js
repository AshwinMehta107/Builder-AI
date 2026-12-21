import {createOpenAI} from '@ai-sdk/openai'
import { generateObject } from 'ai';
import pMap from "p-map";
import { siteVisuals, installVisuals } from './siteVisuals.js';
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

export function createDynamicStarterProject(prompt) {
    const { title } = siteVisuals(prompt);
    const config = JSON.stringify({ title, prompt });
    const files = {
        "/App.js": `import React, { useEffect, useState } from 'react';
import './styles.css';

const site = ${config};
const pages = ['Home','About Us','Services','Testimonials','Blog','Pricing','Gallery','Contact Us','Privacy Policy','Terms and Conditions'];
const services = ['Strategy & consulting','Beautiful web experiences','Growth partnerships'];
const posts = ['Ideas that move business forward','How thoughtful design builds trust','A better way to serve customers'];

export default function App() {
  const [page, setPage] = useState('Home');
  const [user, setUser] = useState(() => localStorage.getItem('site-user') || '');
  const [auth, setAuth] = useState('');
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState({name:'',email:'',message:''});
  useEffect(() => { user ? localStorage.setItem('site-user', user) : localStorage.removeItem('site-user'); }, [user]);
  const go = (next) => { setPage(next); window.scrollTo({top:0,behavior:'smooth'}); };
  const submitContact = (e) => { e.preventDefault(); if (!form.name || !form.email || !form.message) return setNotice('Please complete every field.'); const messages = JSON.parse(localStorage.getItem('site-messages') || '[]'); localStorage.setItem('site-messages', JSON.stringify([{...form,createdAt:Date.now()},...messages])); setForm({name:'',email:'',message:''}); setNotice('Thank you! Your message has been saved.'); };
  const submitAuth = (e) => { e.preventDefault(); const email = new FormData(e.currentTarget).get('email'); if (auth === 'forgot' || auth === 'reset') { setNotice('Demo reset and email-verification link sent to ' + email + '.'); setAuth(''); return; } setUser(String(email).split('@')[0]); setNotice(auth === 'signup' ? 'Account created and email verified.' : 'Welcome back!'); setAuth(''); };
  const heading = page === 'Home' ? 'A better digital home for your best work.' : page;
  return <main>
    <header><button className='brand' onClick={() => go('Home')}><SiteVisual logo /> {site.title}</button><nav>{pages.slice(0,8).map((item) => <button className={page===item?'active':''} key={item} onClick={() => go(item)}>{item}</button>)}</nav><div>{user ? <><span>Hi, {user}</span><button onClick={() => {setUser('');setNotice('You are logged out.')}}>Logout</button></> : <button className='cta small' onClick={() => setAuth('login')}>Login</button>}</div></header>
    {notice && <div className='notice'>{notice}<button onClick={() => setNotice('')}>×</button></div>}
    <section className={page==='Home'?'hero':'page'}>{page==='Home' && <SiteVisual index={0} className='cover' style={{height:'100%'}} />}<p className='eyebrow'>{page==='Home'?'BUILT FOR WHAT IS NEXT':'CLIENT EXPERIENCE'}</p><h1>{heading}</h1><p className='lead'>{page==='Home' ? site.prompt : 'Thoughtful work, clear communication and a polished experience designed around your customers.'}</p>{page==='Home' && <div className='actions'><button className='cta' onClick={() => go('Contact Us')}>Start a conversation</button><button className='outline' onClick={() => go('Services')}>Explore services</button></div>}
      {page==='About Us' && <div className='panel'><h2>Small team. Big care. Clear outcomes.</h2><p>We bring strategy, design and delivery together to create experiences people remember.</p></div>}
      {page==='Services' && <div className='grid'>{services.map((item,i) => <article className='card' key={item}><b>0{i+1}</b><h2>{item}</h2><p>Flexible expertise shaped around your audience, ambitions and next milestone.</p><button onClick={() => go('Contact Us')}>Discuss this service →</button></article>)}</div>}
      {page==='Testimonials' && <div className='grid'>{['A thoughtful, collaborative partner.', 'Clear process, exceptional results.', 'Our customers noticed immediately.'].map((quote,i) => <article className='card' key={quote}><b>CLIENT STORIES</b><h2>{quote}</h2><p>{['Alex','Priya','Sam'][i]}</p></article>)}</div>}
      {page==='Blog' && <div className='grid'>{posts.map((item,i) => <article className='card' key={item}><SiteVisual index={i} className='image' loading='lazy' /><b>INSIGHTS</b><h2>{item}</h2><button onClick={() => setNotice('Article opened: '+item)}>Read article →</button></article>)}</div>}
      {page==='Pricing' && <div className='grid'>{[['Starter','$499'],['Growth','$1,499'],['Partner','Custom']].map(([name,price]) => <article className='card price' key={name}><b>{name}</b><h2>{price}</h2><p>Clear roadmap, responsive delivery and dedicated support.</p><button className='cta' onClick={() => go('Contact Us')}>Choose plan</button></article>)}</div>}
      {page==='Gallery' && <div className='gallery'>{[1,2,3,4,5,6].map((n) => <button key={n} className={'tile tile-'+n} onClick={() => setNotice('Project '+n+' selected.')}><SiteVisual index={n-1} style={{height:'100%',objectPosition:(n*15)+'% center'}} alt={'Gallery photo '+n} loading='lazy'/></button>)}</div>}
      {page==='Contact Us' && <form className='contact' onSubmit={submitContact}><label>Name<input value={form.name} onChange={(e)=>setForm({...form,name:e.target.value})}/></label><label>Email<input type='email' value={form.email} onChange={(e)=>setForm({...form,email:e.target.value})}/></label><label>How can we help?<textarea rows='5' value={form.message} onChange={(e)=>setForm({...form,message:e.target.value})}/></label><button className='cta'>Send message</button></form>}
      {(page==='Privacy Policy'||page==='Terms and Conditions') && <article className='legal'><h2>Your privacy and trust matter.</h2><p>This demo stores form submissions and sign-in state only in browser local storage. A production website should use a secure backend, real email provider, consent management and business-specific legal text.</p><h2>Terms of use</h2><p>Contact the business before relying on pricing or service information displayed on this demonstration site.</p></article>}
    </section>
    <footer><div><button className='brand' onClick={() => go('Home')}><SiteVisual logo /> {site.title}</button><p>Built with clarity, care and momentum.</p></div><div>{['Privacy Policy','Terms and Conditions','Contact Us'].map((item)=><button key={item} onClick={()=>go(item)}>{item}</button>)}</div></footer>
    {auth && <div className='backdrop'><form className='modal' onSubmit={submitAuth}><button type='button' className='close' onClick={()=>setAuth('')}>×</button><p className='eyebrow'>CLIENT ACCESS</p><h2>{auth==='signup'?'Sign Up':auth==='forgot'?'Forgot Password':auth==='reset'?'Reset Password':'Login'}</h2>{auth==='signup'&&<label>Name<input required/></label>}<label>Email<input name='email' type='email' required/></label>{auth!=='forgot'&&<label>Password<input type='password' required/></label>}<button className='cta'>Continue</button><div className='auth-links'>{auth!=='login'&&<button type='button' onClick={()=>setAuth('login')}>Login</button>}{auth!=='signup'&&<button type='button' onClick={()=>setAuth('signup')}>Sign Up</button>}{auth!=='forgot'&&<button type='button' onClick={()=>setAuth('forgot')}>Forgot Password?</button>}{auth==='forgot'&&<button type='button' onClick={()=>setAuth('reset')}>Reset Password</button>}</div><small>Demo authentication and email verification run locally in the browser.</small></form></div>}
  </main>;
}`,
        "/styles.css": `@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Playfair+Display:wght@600;700&display=swap');
:root{--ink:#102033;--muted:#607086;--paper:#f5f7fb;--line:#dbe4ee;--accent:#ef5c3d}
*{box-sizing:border-box}
body{margin:0;background:var(--paper);color:var(--ink);font-family:'DM Sans',sans-serif}
button,input,textarea{font:inherit}
button{cursor:pointer}
header{height:76px;display:flex;align-items:center;justify-content:space-between;gap:18px;padding:0 clamp(20px,6vw,110px);background:#fff;border-bottom:1px solid var(--line);position:sticky;top:0;z-index:4}
.brand{border:0;background:transparent;color:var(--ink);font-weight:700;font-size:1rem}
nav{display:flex;gap:17px}
nav button,footer button,.card>button{border:0;background:transparent;color:var(--muted);font-size:.86rem}
nav button:hover,nav .active,.card>button:hover{color:var(--accent)}
.cta,.outline{border:0;border-radius:99px;padding:13px 20px;font-weight:700}
.cta{background:var(--accent);color:#fff;box-shadow:0 12px 25px #ef5c3d44}
.cta.small{padding:9px 15px}
.outline{background:transparent;color:var(--ink);border:1px solid #90a3b8}
.hero,.page{padding:clamp(70px,10vw,135px) clamp(22px,9vw,145px);min-height:600px}
.hero{color:#fff;background:radial-gradient(circle at 12% 12%,#4d88a7 0,transparent 34%),radial-gradient(circle at 86% 74%,#d56952 0,transparent 27%),#102033}
.eyebrow{color:#ec9b87;letter-spacing:.17em;font-size:.72rem;font-weight:700}
.hero h1,.page>h1{max-width:920px;margin:15px 0 22px;font:700 clamp(3.4rem,8vw,7rem)/.92 'Playfair Display',serif;letter-spacing:-.05em}
.lead{max-width:690px;font-size:1.15rem;line-height:1.7;color:#c8d8e7}
.page .lead,.page p{color:var(--muted)}
.actions{display:flex;gap:12px;margin-top:32px}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;margin-top:42px}
.card,.panel,.contact,.legal{background:#fff;border:1px solid var(--line);border-radius:18px;padding:28px;box-shadow:0 13px 28px #1020330b}
.card h2,.panel h2,.legal h2{font:700 1.45rem 'DM Sans',sans-serif}
.card p,.panel p,.legal p{line-height:1.7;color:var(--muted)}
.card b{color:var(--accent);font-size:.75rem;letter-spacing:.1em}
.image{height:145px;border-radius:12px;margin-bottom:20px;background:linear-gradient(135deg,#1b4c6a,#df7058)}
.image-1{background:linear-gradient(135deg,#b5805d,#332a4b)}
.image-2{background:linear-gradient(135deg,#396d70,#15263d)}
.price h2{font:700 2.2rem 'Playfair Display',serif;margin:14px 0}
.gallery{display:grid;grid-template-columns:repeat(3,1fr);grid-auto-rows:180px;gap:15px;margin-top:42px}
.tile{border:0;border-radius:16px;padding:20px;text-align:left;color:white;font-weight:700;background:linear-gradient(135deg,#1d4966,#dd725b)}
.tile:nth-child(even){background:linear-gradient(135deg,#b5805f,#34294b)}
.contact{display:grid;gap:15px;max-width:650px;margin-top:38px}
.contact label,.modal label{display:grid;gap:7px;font-size:.88rem;font-weight:700}
input,textarea{padding:11px;border:1px solid var(--line);border-radius:9px;resize:vertical}
.legal{max-width:850px;margin-top:35px}
.notice{position:fixed;right:20px;top:88px;z-index:10;max-width:360px;padding:13px 16px;border-radius:12px;background:#102033;color:#fff}
.notice button{float:right;border:0;background:transparent;color:#fff}
.backdrop{position:fixed;inset:0;z-index:20;display:grid;place-items:center;padding:20px;background:#102033aa}
.modal{position:relative;display:grid;gap:14px;width:min(430px,100%);padding:28px;border-radius:18px;background:#fff}
.modal h2{margin:0;font:700 2rem 'Playfair Display',serif}
.close{position:absolute;right:15px;top:10px;border:0;background:none;font-size:1.4rem}
.auth-links{display:flex;flex-wrap:wrap;gap:10px}
.auth-links button{border:0;background:none;padding:0;color:var(--accent);font-size:.82rem}
.modal small{color:var(--muted);line-height:1.5}
footer{display:flex;justify-content:space-between;gap:20px;padding:52px clamp(22px,9vw,145px);background:#102033;color:#c8d8e7}
footer .brand,footer button{color:#fff;margin-right:15px}
@media(max-width:900px){nav{display:none}
.grid{grid-template-columns:1fr}
.gallery{grid-template-columns:1fr 1fr}
header{padding:0 20px}
.hero h1,.page>h1{font-size:3.6rem}
}
@media(max-width:520px){.gallery{grid-template-columns:1fr}
.actions{flex-direction:column}
.cta,.outline{width:100%}
footer{flex-direction:column}
}


.brand{display:inline-flex;align-items:center;gap:10px}
header{height:auto;min-height:76px;flex-wrap:wrap;padding-block:12px}
nav{flex-wrap:wrap;gap:8px}
.hero{position:relative;isolation:isolate;background:#102033}
.cover,.hero:after{position:absolute;inset:0;z-index:-2}
.hero:after{content:'';background:linear-gradient(95deg,#091427ee,#09142799 60%,#09142744);z-index:-1}
.hero .outline{color:white}
.tile{padding:0;overflow:hidden}
@media(max-width:900px){nav{display:flex;order:3;flex-wrap:nowrap;overflow:auto;width:100%;white-space:nowrap;padding-bottom:6px}}`,
    };
    installVisuals(files, prompt);
    return { description: title, usedFallback: true, files };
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
        const starter = createDynamicStarterProject(prompt);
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
            const starter = createDynamicStarterProject(prompt);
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

    installVisuals(files, prompt);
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
