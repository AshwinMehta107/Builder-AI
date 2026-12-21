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

// A usable prompt-aware fallback for provider outages. Unlike the old static
// landing page, this includes real client-side CRUD and persistence.
function createDynamicStarterProject(prompt) {
    const project = createClientWebsiteStarter(prompt);
    project.files["/App.js"] = project.files["/App.js"]
        .replace("'Services','Blog'", "'Services','Testimonials','Blog'")
        .replace(
            "{page==='Blog' &&",
            "{page==='Testimonials' && <div className='grid'><article className='card'><b>CLIENT STORIES</b><h2>\"A thoughtful, collaborative partner.\"</h2><p>— Alex, Founder</p></article><article className='card'><b>CLIENT STORIES</b><h2>\"Clear process, exceptional results.\"</h2><p>— Priya, Director</p></article><article className='card'><b>CLIENT STORIES</b><h2>\"Our customers noticed immediately.\"</h2><p>— Sam, Owner</p></article></div>} {page==='Blog' &&",
        );
    return project;

    const title = (prompt || "My Website").replace(/[<>]/g, "").trim().slice(0, 70) || "My Website";
    const intent = prompt.toLowerCase();
    const isBlog = /blog|article|news|journal/.test(intent);
    const isShop = /shop|store|e-?commerce|product/.test(intent);
    const itemName = isBlog ? "post" : isShop ? "item" : "entry";
    const config = JSON.stringify({
        title,
        itemName,
        pluralName: `${itemName}s`,
        heading: isBlog ? "Stories worth sharing" : isShop ? "Your curated collection" : `Manage your ${itemName}s`,
        description: isBlog ? "Write, search, favourite, and manage posts in a working local blog." : isShop ? "Add and manage collection items in this interactive storefront." : "Add, search, favourite, and manage content in this interactive workspace.",
    });

    return {
        description: title,
        usedFallback: true,
        files: {
            "/App.js": `import React, { useEffect, useMemo, useState } from 'react';\nimport './styles.css';\n\nconst config = ${config};\nconst storageKey = 'builder-dynamic-' + config.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');\nconst starterItems = [\n  { id: 1, title: 'A better way to begin', body: 'This is a real, editable starter entry. Add your own content below.', favourite: true },\n  { id: 2, title: 'Designed for momentum', body: 'Search, save, and delete entries. Your changes stay after refresh.', favourite: false },\n];\n\nexport default function App() {\n  const [items, setItems] = useState(() => {\n    try { return JSON.parse(localStorage.getItem(storageKey)) || starterItems; } catch { return starterItems; }\n  });\n  const [query, setQuery] = useState('');\n  const [form, setForm] = useState({ title: '', body: '' });\n  const [notice, setNotice] = useState('');\n\n  useEffect(() => { localStorage.setItem(storageKey, JSON.stringify(items)); }, [items]);\n  const visibleItems = useMemo(() => items.filter((item) => (item.title + item.body).toLowerCase().includes(query.toLowerCase())), [items, query]);\n  const addItem = (event) => {\n    event.preventDefault();\n    if (!form.title.trim() || !form.body.trim()) { setNotice('Please add a title and description.'); return; }\n    setItems((current) => [{ id: Date.now(), title: form.title.trim(), body: form.body.trim(), favourite: false }, ...current]);\n    setForm({ title: '', body: '' });\n    setNotice('Published successfully.');\n  };\n  const toggleFavourite = (id) => setItems((current) => current.map((item) => item.id === id ? { ...item, favourite: !item.favourite } : item));\n  const removeItem = (id) => { setItems((current) => current.filter((item) => item.id !== id)); setNotice('Entry removed.'); };\n\n  return (\n    <main>\n      <header className='site-header'><a className='brand' href='#top'>{config.title}</a><a className='header-link' href='#create'>Create {config.itemName}</a></header>\n      <section id='top' className='hero'>\n        <p className='eyebrow'>INTERACTIVE BY DESIGN</p><h1>{config.heading}</h1><p>{config.description}</p>\n        <div className='hero-actions'><a className='primary-button' href='#create'>Create a {config.itemName}</a><button className='text-button' onClick={() => setQuery('')}>View all {config.pluralName}</button></div>\n      </section>\n      <section className='workspace'>\n        <div className='section-heading'><div><p className='eyebrow'>YOUR CONTENT</p><h2>{items.length} {config.pluralName}</h2></div><input aria-label={'Search ' + config.pluralName} value={query} onChange={(event) => setQuery(event.target.value)} placeholder={'Search ' + config.pluralName + '...'} /></div>\n        <div className='content-grid'>\n          <form id='create' className='editor-card' onSubmit={addItem}><p className='eyebrow'>NEW {config.itemName.toUpperCase()}</p><h2>Create something useful</h2><label>Title<input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder={'Your ' + config.itemName + ' title'} /></label><label>Description<textarea value={form.body} onChange={(event) => setForm({ ...form, body: event.target.value })} placeholder='Write a short description...' rows='5' /></label><button className='primary-button' type='submit'>Publish {config.itemName}</button>{notice && <p className='notice' role='status'>{notice}</p>}</form>\n          <div className='item-list'>{visibleItems.length ? visibleItems.map((item) => <article className='item-card' key={item.id}><div className='item-meta'><span>{config.itemName}</span><button className={item.favourite ? 'favourite active' : 'favourite'} onClick={() => toggleFavourite(item.id)} aria-label='Toggle favourite'>{item.favourite ? '★ Saved' : '☆ Save'}</button></div><h3>{item.title}</h3><p>{item.body}</p><button className='delete-button' onClick={() => removeItem(item.id)}>Delete</button></article>) : <p className='empty-state'>No matching {config.pluralName}. Create one above.</p>}</div>\n        </div>\n      </section>\n    </main>\n  );\n}\n`,
            "/styles.css": `@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Playfair+Display:wght@600;700&display=swap');\n\n:root { --ink: #102033; --muted: #607086; --paper: #f7f9fc; --line: #dce5ef; --accent: #e85d3f; --accent-dark: #c84228; }\n* { box-sizing: border-box; } body { margin: 0; color: var(--ink); background: var(--paper); font-family: 'DM Sans', sans-serif; } button, input, textarea { font: inherit; } button { cursor: pointer; } .site-header { display: flex; justify-content: space-between; align-items: center; max-width: 1180px; margin: auto; padding: 24px; } .brand { color: var(--ink); font-weight: 700; text-decoration: none; font-size: 1.1rem; } .header-link, .text-button { color: var(--ink); background: transparent; border: 0; text-decoration: none; font-weight: 700; } .hero { padding: 92px 24px 110px; text-align: center; color: white; background: radial-gradient(circle at 14% 15%, #4b85a6 0, transparent 35%), radial-gradient(circle at 85% 75%, #e85d3f 0, transparent 28%), #102033; } .hero h1 { max-width: 850px; margin: 14px auto; font: 700 clamp(3.2rem, 8vw, 6.8rem)/.98 'Playfair Display', serif; } .hero > p:not(.eyebrow) { max-width: 600px; margin: auto; color: #d8e4f0; font-size: 1.15rem; line-height: 1.7; } .eyebrow { margin: 0; color: #f1ae9d; font-size: .72rem; font-weight: 700; letter-spacing: .16em; } .hero-actions { display: flex; justify-content: center; gap: 18px; align-items: center; margin-top: 34px; } .primary-button { display: inline-block; border: 0; border-radius: 999px; padding: 13px 21px; color: white; background: var(--accent); font-weight: 700; text-decoration: none; box-shadow: 0 12px 25px rgba(232, 93, 63, .24); transition: transform .2s, background .2s; } .primary-button:hover { transform: translateY(-2px); background: var(--accent-dark); } .hero .text-button { color: white; } .workspace { max-width: 1180px; margin: auto; padding: 72px 24px; } .section-heading { display: flex; justify-content: space-between; gap: 24px; align-items: end; margin-bottom: 30px; } h2 { margin: 8px 0 0; font: 700 clamp(2rem, 4vw, 3rem)/1.05 'Playfair Display', serif; } .section-heading input { width: min(320px, 100%); border: 1px solid var(--line); border-radius: 10px; padding: 12px 14px; background: white; outline-color: var(--accent); } .content-grid { display: grid; grid-template-columns: minmax(280px, .8fr) 1.2fr; gap: 24px; align-items: start; } .editor-card, .item-card { padding: 28px; border: 1px solid var(--line); border-radius: 18px; background: white; box-shadow: 0 14px 35px rgba(16, 32, 51, .06); } .editor-card label { display: grid; gap: 8px; margin: 19px 0; font-weight: 700; } input, textarea { width: 100%; border: 1px solid var(--line); border-radius: 9px; padding: 11px; color: var(--ink); outline-color: var(--accent); resize: vertical; } .notice { color: #19734a; font-weight: 700; } .item-list { display: grid; gap: 16px; } .item-card { transition: transform .2s, box-shadow .2s; } .item-card:hover { transform: translateY(-3px); box-shadow: 0 18px 40px rgba(16, 32, 51, .12); } .item-meta { display: flex; justify-content: space-between; text-transform: uppercase; color: var(--muted); font-size: .72rem; font-weight: 700; letter-spacing: .08em; } .favourite, .delete-button { border: 0; background: transparent; font-weight: 700; } .favourite { color: var(--muted); } .favourite.active { color: #d78400; } .delete-button { margin-top: 10px; color: #bd3434; } .item-card h3 { margin: 13px 0 7px; font-size: 1.3rem; } .item-card p { margin: 0; color: var(--muted); line-height: 1.65; } .empty-state { padding: 32px; color: var(--muted); text-align: center; } @media (max-width: 760px) { .hero { padding: 70px 20px 82px; } .content-grid { grid-template-columns: 1fr; } .section-heading { align-items: stretch; flex-direction: column; } .site-header { padding: 18px; } }\n`,
        },
    };
}

function createClientWebsiteStarter(prompt) {
    const title = (prompt || "Your Business").replace(/[<>]/g, "").trim().slice(0, 64) || "Your Business";
    const config = JSON.stringify({ title, prompt });
    return {
        description: title,
        usedFallback: true,
        files: {
            "/App.js": `import React, { useEffect, useState } from 'react';\nimport './styles.css';\n\nconst site = ${config};\nconst pages = ['Home','About Us','Services','Blog','Pricing','Gallery','Contact Us','Privacy Policy','Terms and Conditions'];\nconst services = ['Strategy & consulting','Beautiful web experiences','Growth partnerships'];\nconst posts = ['Ideas that move business forward','How thoughtful design builds trust','A better way to serve customers'];\n\nexport default function App() {\n  const [page, setPage] = useState('Home');\n  const [user, setUser] = useState(() => localStorage.getItem('site-user') || '');\n  const [auth, setAuth] = useState('');\n  const [notice, setNotice] = useState('');\n  const [form, setForm] = useState({name:'',email:'',message:''});\n  useEffect(() => { user ? localStorage.setItem('site-user', user) : localStorage.removeItem('site-user'); }, [user]);\n  const go = (next) => { setPage(next); window.scrollTo({top:0,behavior:'smooth'}); };\n  const submitContact = (e) => { e.preventDefault(); if (!form.name || !form.email || !form.message) return setNotice('Please complete every field.'); const messages = JSON.parse(localStorage.getItem('site-messages') || '[]'); localStorage.setItem('site-messages', JSON.stringify([{...form,createdAt:Date.now()},...messages])); setForm({name:'',email:'',message:''}); setNotice('Thank you! Your message has been saved.'); };\n  const submitAuth = (e) => { e.preventDefault(); const email = new FormData(e.currentTarget).get('email'); if (auth === 'forgot' || auth === 'reset') { setNotice('Demo reset and email-verification link sent to ' + email + '.'); setAuth(''); return; } setUser(String(email).split('@')[0]); setNotice(auth === 'signup' ? 'Account created and email verified.' : 'Welcome back!'); setAuth(''); };\n  const heading = page === 'Home' ? 'A better digital home for your best work.' : page;\n  return <main>\n    <header><button className='brand' onClick={() => go('Home')}>{site.title}</button><nav>{pages.slice(0,6).map((item) => <button className={page===item?'active':''} key={item} onClick={() => go(item)}>{item}</button>)}</nav><div>{user ? <><span>Hi, {user}</span><button onClick={() => {setUser('');setNotice('You are logged out.')}}>Logout</button></> : <button className='cta small' onClick={() => setAuth('login')}>Login</button>}</div></header>\n    {notice && <div className='notice'>{notice}<button onClick={() => setNotice('')}>×</button></div>}\n    <section className={page==='Home'?'hero':'page'}><p className='eyebrow'>{page==='Home'?'BUILT FOR WHAT IS NEXT':'CLIENT EXPERIENCE'}</p><h1>{heading}</h1><p className='lead'>{page==='Home' ? site.prompt : 'Thoughtful work, clear communication and a polished experience designed around your customers.'}</p>{page==='Home' && <div className='actions'><button className='cta' onClick={() => go('Contact Us')}>Start a conversation</button><button className='outline' onClick={() => go('Services')}>Explore services</button></div>}\n      {page==='About Us' && <div className='panel'><h2>Small team. Big care. Clear outcomes.</h2><p>We bring strategy, design and delivery together to create experiences people remember.</p></div>}\n      {page==='Services' && <div className='grid'>{services.map((item,i) => <article className='card' key={item}><b>0{i+1}</b><h2>{item}</h2><p>Flexible expertise shaped around your audience, ambitions and next milestone.</p><button onClick={() => go('Contact Us')}>Discuss this service →</button></article>)}</div>}\n      {page==='Blog' && <div className='grid'>{posts.map((item,i) => <article className='card' key={item}><div className={'image image-'+i}></div><b>INSIGHTS</b><h2>{item}</h2><button onClick={() => setNotice('Article opened: '+item)}>Read article →</button></article>)}</div>}\n      {page==='Pricing' && <div className='grid'>{[['Starter','$499'],['Growth','$1,499'],['Partner','Custom']].map(([name,price]) => <article className='card price' key={name}><b>{name}</b><h2>{price}</h2><p>Clear roadmap, responsive delivery and dedicated support.</p><button className='cta' onClick={() => go('Contact Us')}>Choose plan</button></article>)}</div>}\n      {page==='Gallery' && <div className='gallery'>{[1,2,3,4,5,6].map((n) => <button key={n} className={'tile tile-'+n} onClick={() => setNotice('Project '+n+' selected.')}>View project {n}</button>)}</div>}\n      {page==='Contact Us' && <form className='contact' onSubmit={submitContact}><label>Name<input value={form.name} onChange={(e)=>setForm({...form,name:e.target.value})}/></label><label>Email<input type='email' value={form.email} onChange={(e)=>setForm({...form,email:e.target.value})}/></label><label>How can we help?<textarea rows='5' value={form.message} onChange={(e)=>setForm({...form,message:e.target.value})}/></label><button className='cta'>Send message</button></form>}\n      {(page==='Privacy Policy'||page==='Terms and Conditions') && <article className='legal'><h2>Your privacy and trust matter.</h2><p>This demo stores form submissions and sign-in state only in browser local storage. A production website should use a secure backend, real email provider, consent management and business-specific legal text.</p><h2>Terms of use</h2><p>Contact the business before relying on pricing or service information displayed on this demonstration site.</p></article>}\n    </section>\n    <footer><div><button className='brand' onClick={() => go('Home')}>{site.title}</button><p>Built with clarity, care and momentum.</p></div><div>{['Privacy Policy','Terms and Conditions','Contact Us'].map((item)=><button key={item} onClick={()=>go(item)}>{item}</button>)}</div></footer>\n    {auth && <div className='backdrop'><form className='modal' onSubmit={submitAuth}><button type='button' className='close' onClick={()=>setAuth('')}>×</button><p className='eyebrow'>CLIENT ACCESS</p><h2>{auth==='signup'?'Sign Up':auth==='forgot'?'Forgot Password':auth==='reset'?'Reset Password':'Login'}</h2>{auth==='signup'&&<label>Name<input required/></label>}<label>Email<input name='email' type='email' required/></label>{auth!=='forgot'&&<label>Password<input type='password' required/></label>}<button className='cta'>Continue</button><div className='auth-links'>{auth!=='login'&&<button type='button' onClick={()=>setAuth('login')}>Login</button>}{auth!=='signup'&&<button type='button' onClick={()=>setAuth('signup')}>Sign Up</button>}{auth!=='forgot'&&<button type='button' onClick={()=>setAuth('forgot')}>Forgot Password?</button>}{auth==='forgot'&&<button type='button' onClick={()=>setAuth('reset')}>Reset Password</button>}</div><small>Demo authentication and email verification run locally in the browser.</small></form></div>}\n  </main>;\n}\n`,
            "/styles.css": `@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Playfair+Display:wght@600;700&display=swap');\n:root{--ink:#102033;--muted:#607086;--paper:#f5f7fb;--line:#dbe4ee;--accent:#ef5c3d}*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font-family:'DM Sans',sans-serif}button,input,textarea{font:inherit}button{cursor:pointer}header{height:76px;display:flex;align-items:center;justify-content:space-between;gap:18px;padding:0 clamp(20px,6vw,110px);background:#fff;border-bottom:1px solid var(--line);position:sticky;top:0;z-index:4}.brand{border:0;background:transparent;color:var(--ink);font-weight:700;font-size:1rem}nav{display:flex;gap:17px}nav button,footer button,.card>button{border:0;background:transparent;color:var(--muted);font-size:.86rem}nav button:hover,nav .active,.card>button:hover{color:var(--accent)}.cta,.outline{border:0;border-radius:99px;padding:13px 20px;font-weight:700}.cta{background:var(--accent);color:#fff;box-shadow:0 12px 25px #ef5c3d44}.cta.small{padding:9px 15px}.outline{background:transparent;color:var(--ink);border:1px solid #90a3b8}.hero,.page{padding:clamp(70px,10vw,135px) clamp(22px,9vw,145px);min-height:600px}.hero{color:#fff;background:radial-gradient(circle at 12% 12%,#4d88a7 0,transparent 34%),radial-gradient(circle at 86% 74%,#d56952 0,transparent 27%),#102033}.eyebrow{color:#ec9b87;letter-spacing:.17em;font-size:.72rem;font-weight:700}.hero h1,.page>h1{max-width:920px;margin:15px 0 22px;font:700 clamp(3.4rem,8vw,7rem)/.92 'Playfair Display',serif;letter-spacing:-.05em}.lead{max-width:690px;font-size:1.15rem;line-height:1.7;color:#c8d8e7}.page .lead,.page p{color:var(--muted)}.actions{display:flex;gap:12px;margin-top:32px}.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;margin-top:42px}.card,.panel,.contact,.legal{background:#fff;border:1px solid var(--line);border-radius:18px;padding:28px;box-shadow:0 13px 28px #1020330b}.card h2,.panel h2,.legal h2{font:700 1.45rem 'DM Sans',sans-serif}.card p,.panel p,.legal p{line-height:1.7;color:var(--muted)}.card b{color:var(--accent);font-size:.75rem;letter-spacing:.1em}.image{height:145px;border-radius:12px;margin-bottom:20px;background:linear-gradient(135deg,#1b4c6a,#df7058)}.image-1{background:linear-gradient(135deg,#b5805d,#332a4b)}.image-2{background:linear-gradient(135deg,#396d70,#15263d)}.price h2{font:700 2.2rem 'Playfair Display',serif;margin:14px 0}.gallery{display:grid;grid-template-columns:repeat(3,1fr);grid-auto-rows:180px;gap:15px;margin-top:42px}.tile{border:0;border-radius:16px;padding:20px;text-align:left;color:white;font-weight:700;background:linear-gradient(135deg,#1d4966,#dd725b)}.tile:nth-child(even){background:linear-gradient(135deg,#b5805f,#34294b)}.contact{display:grid;gap:15px;max-width:650px;margin-top:38px}.contact label,.modal label{display:grid;gap:7px;font-size:.88rem;font-weight:700}input,textarea{padding:11px;border:1px solid var(--line);border-radius:9px;resize:vertical}.legal{max-width:850px;margin-top:35px}.notice{position:fixed;right:20px;top:88px;z-index:10;max-width:360px;padding:13px 16px;border-radius:12px;background:#102033;color:#fff}.notice button{float:right;border:0;background:transparent;color:#fff}.backdrop{position:fixed;inset:0;z-index:20;display:grid;place-items:center;padding:20px;background:#102033aa}.modal{position:relative;display:grid;gap:14px;width:min(430px,100%);padding:28px;border-radius:18px;background:#fff}.modal h2{margin:0;font:700 2rem 'Playfair Display',serif}.close{position:absolute;right:15px;top:10px;border:0;background:none;font-size:1.4rem}.auth-links{display:flex;flex-wrap:wrap;gap:10px}.auth-links button{border:0;background:none;padding:0;color:var(--accent);font-size:.82rem}.modal small{color:var(--muted);line-height:1.5}footer{display:flex;justify-content:space-between;gap:20px;padding:52px clamp(22px,9vw,145px);background:#102033;color:#c8d8e7}footer .brand,footer button{color:#fff;margin-right:15px}@media(max-width:900px){nav{display:none}.grid{grid-template-columns:1fr}.gallery{grid-template-columns:1fr 1fr}header{padding:0 20px}.hero h1,.page>h1{font-size:3.6rem}}@media(max-width:520px){.gallery{grid-template-columns:1fr}.actions{flex-direction:column}.cta,.outline{width:100%}footer{flex-direction:column}}\n`,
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
