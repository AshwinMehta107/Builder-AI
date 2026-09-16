import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_BASE_URL || "",
    withCredentials: true,
});


export const dummyUser = {
    _id: "user-1",
    name: "Alex Rivera",
    email: "alex@example.com",
};

export const initialProjects = [
    {
        _id: "proj-1",
        name: "SaaSify Landing Page",
        description:
            "A modern SaaS landing page with dark mode accents, hero section, bento grid features, pricing table, and testimonials.",
        version: 1,
        status: "completed",
        published: true,
        createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
        updatedAt: new Date(Date.now() - 3600000 * 3).toISOString(),
        messages: [
            {
                role: "user",
                content: "Create a modern SaaS landing page for an AI productivity platform called SaaSify",
                timestamp: new Date(Date.now() - 86400000 * 2).toISOString(),
            },
            {
                role: "assistant",
                content:
                    "I have built the SaaSify landing page with a modern design system including Hero, Features, Pricing, and Testimonial components.",
                timestamp: new Date(Date.now() - 86400000 * 2 + 5000).toISOString(),
            },
        ],
        files: {
            "/App.js": `import React from 'react';
import Header from './components/Header';
import Hero from './components/Hero';
import Features from './components/Features';
import Pricing from './components/Pricing';
import Footer from './components/Footer';
import './styles.css';

export default function App() {
  return (
    <div className='min-h-screen bg-white text-zinc-900 font-sans antialiased selection:bg-red-500 selection:text-white'>
      <Header />
      <main>
        <Hero />
        <Features />
        <Pricing />
      </main>
      <Footer />
    </div>
  );
}`,
            "/components/Header.js": `import React from 'react';

export default function Header() {
  return (
    <header className='sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-zinc-100'>
      <div className='max-w-7xl mx-auto px-6 h-16 flex items-center justify-between'>
        <div className='flex items-center gap-2'>
          <div className='size-8 bg-red-600 rounded-lg flex items-center justify-center text-white font-bold text-lg shadow-sm'>
            S
          </div>
          <span className='font-bold text-xl tracking-tight text-zinc-900'>SaaSify</span>
        </div>
        <nav className='hidden md:flex items-center gap-8 text-sm font-medium text-zinc-600'>
          <a href='#features' className='hover:text-zinc-900 transition'>Features</a>
          <a href='#pricing' className='hover:text-zinc-900 transition'>Pricing</a>
          <a href='#about' className='hover:text-zinc-900 transition'>About</a>
        </nav>
        <div className='flex items-center gap-4'>
          <button className='text-sm font-medium text-zinc-700 hover:text-zinc-900 transition hidden sm:block'>Sign in</button>
          <button className='px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-lg shadow-sm transition cursor-pointer'>
            Get Started
          </button>
        </div>
      </div>
    </header>
  );
}`,
            "/components/Hero.js": `import React from 'react';

export default function Hero() {
  return (
    <section className='relative py-20 md:py-28 max-w-7xl mx-auto px-6 text-center overflow-hidden'>
      <div className='inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-50 border border-red-100 text-red-700 text-xs font-semibold mb-6'>
        <span className='size-2 rounded-full bg-red-600 animate-pulse'></span>
        Introducing SaaSify v2.0 AI Platform
      </div>
      <h1 className='text-5xl md:text-7xl font-bold tracking-tighter text-zinc-950 leading-[1.08] max-w-4xl mx-auto mb-6'>
        Build AI Workflows <br className='hidden sm:block' />
        <span className='bg-linear-to-r from-red-600 to-pink-600 bg-clip-text text-transparent'>10x Faster Than Ever</span>
      </h1>
      <p className='text-lg md:text-xl text-zinc-600 max-w-2xl mx-auto mb-10 leading-relaxed'>
        Automate your business processes, analyze data instantly, and scale your operations with enterprise-grade autonomous AI agents.
      </p>
      <div className='flex flex-col sm:flex-row items-center justify-center gap-4'>
        <button className='w-full sm:w-auto px-8 py-3.5 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-xl text-base shadow-lg hover:shadow-red-500/25 transition cursor-pointer'>
          Start Free Trial
        </button>
        <button className='w-full sm:w-auto px-8 py-3.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-800 font-semibold rounded-xl text-base transition cursor-pointer'>
          Watch Demo
        </button>
      </div>
    </section>
  );
}`,
            "/components/Features.js": `import React from 'react';

export default function Features() {
  const features = [
    { title: "Autonomous Agents", desc: "Deploy intelligent agents that handle complex multi-step workflows automatically." },
    { title: "Real-time Analytics", desc: "Gain deep insights into your operations with live telemetry and custom dashboards." },
    { title: "Enterprise Security", desc: "SOC2 Type II compliant with end-to-end encryption for all data in transit." }
  ];

  return (
    <section id='features' className='py-20 bg-zinc-50/80 border-y border-zinc-100'>
      <div className='max-w-7xl mx-auto px-6'>
        <div className='text-center max-w-2xl mx-auto mb-16'>
          <h2 className='text-3xl font-bold tracking-tight text-zinc-900 mb-3'>Engineered for Modern Teams</h2>
          <p className='text-zinc-600 text-base'>Everything you need to deploy, monitor, and scale your AI automation infrastructure.</p>
        </div>
        <div className='grid grid-cols-1 md:grid-cols-3 gap-8'>
          {features.map((f, i) => (
            <div key={i} className='p-8 bg-white rounded-2xl border border-zinc-200/80 shadow-sm hover:shadow-md transition'>
              <div className='size-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center font-bold text-xl mb-6'>
                0{i + 1}
              </div>
              <h3 className='text-xl font-bold text-zinc-900 mb-2'>{f.title}</h3>
              <p className='text-zinc-600 text-sm leading-relaxed'>{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}`,
            "/components/Pricing.js": `import React from 'react';

export default function Pricing() {
  return (
    <section id='pricing' className='py-20 max-w-7xl mx-auto px-6'>
      <div className='text-center max-w-2xl mx-auto mb-16'>
        <h2 className='text-3xl font-bold tracking-tight text-zinc-900 mb-3'>Simple, Transparent Pricing</h2>
        <p className='text-zinc-600 text-base'>No hidden fees. Scale up or down anytime.</p>
      </div>
      <div className='grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto'>
        <div className='p-8 rounded-2xl border border-zinc-200 bg-white shadow-sm'>
          <h3 className='text-xl font-bold text-zinc-900 mb-2'>Starter</h3>
          <p className='text-zinc-500 text-sm mb-6'>Perfect for small projects and side hustles</p>
          <div className='text-4xl font-bold text-zinc-950 mb-6'>$29 <span className='text-base font-normal text-zinc-500'>/mo</span></div>
          <button className='w-full py-3 bg-zinc-100 hover:bg-zinc-200 text-zinc-900 font-semibold rounded-xl transition'>Choose Starter</button>
        </div>
        <div className='p-8 rounded-2xl border-2 border-red-600 bg-white shadow-md relative'>
          <span className='absolute -top-3 right-6 px-3 py-1 bg-red-600 text-white text-xs font-semibold rounded-full'>POPULAR</span>
          <h3 className='text-xl font-bold text-zinc-900 mb-2'>Pro</h3>
          <p className='text-zinc-500 text-sm mb-6'>For growing businesses demanding full power</p>
          <div className='text-4xl font-bold text-zinc-950 mb-6'>$79 <span className='text-base font-normal text-zinc-500'>/mo</span></div>
          <button className='w-full py-3 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-xl shadow-sm transition'>Choose Pro</button>
        </div>
      </div>
    </section>
  );
}`,
            "/components/Footer.js": `import React from 'react';

export default function Footer() {
  return (
    <footer className='py-12 bg-zinc-900 text-zinc-400 text-sm border-t border-zinc-800'>
      <div className='max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4'>
        <div className='flex items-center gap-2'>
          <span className='font-bold text-white text-lg'>SaaSify</span>
          <span className='text-zinc-500'>— Built with BuilderAI</span>
        </div>
        <p className='text-zinc-500'>© {new Date().getFullYear()} SaaSify Inc. All rights reserved.</p>
      </div>
    </footer>
  );
}`,
            "/styles.css": `@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap');

body {
  font-family: 'Inter', sans-serif;
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}`,
        },
    },
    {
        _id: "proj-2",
        name: "Personal Portfolio",
        description: "Minimalist personal portfolio website for designers and developers.",
        version: 1,
        status: "completed",
        published: false,
        createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
        updatedAt: new Date(Date.now() - 86400000 * 1).toISOString(),
        messages: [
            {
                role: "user",
                content: "Create a minimalist personal portfolio website",
                timestamp: new Date(Date.now() - 86400000 * 5).toISOString(),
            },
        ],
        files: {
            "/App.js": `import React from 'react';
import './styles.css';

export default function App() {
  return (
    <div className='min-h-screen bg-zinc-950 text-zinc-100 font-sans p-8 md:p-16'>
      <div className='max-w-4xl mx-auto'>
        <header className='mb-16'>
          <h1 className='text-4xl font-bold tracking-tight mb-2'>Alex Rivera</h1>
          <p className='text-zinc-400 text-lg'>Product Designer & Creative Developer</p>
        </header>
        <section className='mb-16'>
          <h2 className='text-xs font-semibold uppercase tracking-widest text-zinc-500 mb-6'>Selected Projects</h2>
          <div className='space-y-6'>
            <div className='p-6 rounded-xl border border-zinc-800 bg-zinc-900/50 hover:border-zinc-700 transition'>
              <h3 className='text-xl font-bold mb-2'>Antigravity Studio</h3>
              <p className='text-zinc-400 text-sm mb-4'>AI design system and generative interface framework.</p>
              <span className='text-xs font-mono text-red-400'>React • Tailwind • WebGL</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}`,
            "/styles.css": `@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap');
body { font-family: 'Inter', sans-serif; background-color: #09090b; color: #fafafa; }`,
        },
    },
];

const showcaseSites = {
    saas: {
        name: "SaaSify Landing Page", accent: "#635bff", glow: "#b9b5ff", mark: "S",
        eyebrow: "AI OPERATIONS PLATFORM", headline: "Move your best work\ninto autopilot.",
        copy: "SaaSify gives ambitious teams one calm, intelligent place to build workflows, measure momentum, and ship faster.",
        cta: "Start building free", visual: "Your Monday,\nautomated.",
        nav: ["Product", "Solutions", "Customers", "Pricing"],
        stats: [["42%", "less busywork"], ["3.2x", "faster launches"], ["99.9%", "uptime SLA"]],
        cards: [["Workflow studio", "Turn repeatable work into dependable systems."], ["Live intelligence", "See what is moving the business in real time."], ["Team-ready by default", "Permissions, audit trails, and handoffs included."]],
    },
    portfolio: {
        name: "Personal Portfolio", accent: "#e4572e", glow: "#ffcfbf", mark: "AR",
        eyebrow: "ALEX RIVERA — INDEPENDENT DESIGNER", headline: "Useful digital products\nwith a point of view.",
        copy: "I help thoughtful teams turn complex ideas into clear, human interfaces that people genuinely enjoy using.",
        cta: "View selected work", visual: "Designing for\nwhat matters.",
        nav: ["Work", "About", "Notes", "Contact"],
        stats: [["08", "years designing"], ["31", "shipped products"], ["12", "global teams"]],
        cards: [["01 / Bramble", "A warmer financial home for modern families."], ["02 / Forma", "A flexible system for independent studios."], ["03 / Kin", "Better care coordination, one moment at a time."]],
    },
    blog: {
        name: "Field Notes Journal", accent: "#18794e", glow: "#b9efd2", mark: "FN",
        eyebrow: "FIELD NOTES — VOL. 24", headline: "Ideas for a more\nconsidered internet.",
        copy: "Essays, conversations, and small observations about design, work, culture, and the tools shaping our days.",
        cta: "Read the latest issue", visual: "Slow thoughts\nfor fast times.",
        nav: ["Essays", "Conversations", "Archive", "About"],
        stats: [["124", "published essays"], ["28k", "curious readers"], ["Every", "Sunday morning"]],
        cards: [["The generosity of a blank page", "On making room for better questions."], ["What good tools leave behind", "A conversation with Mira Chen."], ["Keeping a small internet", "Notes from a quieter corner of the web."]],
    },
    education: {
        name: "Northstar Academy", accent: "#2563eb", glow: "#bfdbfe", mark: "N",
        eyebrow: "NORTHSTAR ACADEMY", headline: "Learn skills that\nchange your trajectory.",
        copy: "Practical, mentor-led programs for people ready to do more meaningful work in design, technology, and business.",
        cta: "Explore programs", visual: "A clearer path\nforward.",
        nav: ["Programs", "How it works", "Mentors", "Stories"],
        stats: [["94%", "career progress"], ["1:8", "mentor ratio"], ["16k", "alumni worldwide"]],
        cards: [["Product design", "Build a portfolio of work that opens doors."], ["Data & AI", "Learn to make confident decisions with data."], ["Leadership", "Grow the habits of an exceptional manager."]],
    },
};

function createShowcaseFiles(site) {
    return {
        "/App.js": `import React from 'react';
import './styles.css';

const site = ${JSON.stringify(site)};

export default function App() {
  return (
    <div className='site' style={{ '--accent': site.accent, '--glow': site.glow }}>
      <header className='nav shell'>
        <a className='brand' href='#top'><span>{site.mark}</span>{site.name}</a>
        <nav>{site.nav.map((item) => <a href={'#' + item.toLowerCase().replaceAll(' ', '-') } key={item}>{item}</a>)}</nav>
        <button className='nav-button'>Let’s talk <b>↗</b></button>
      </header>
      <main id='top'>
        <section className='hero shell'>
          <div className='hero-copy'>
            <p className='eyebrow'><i /> {site.eyebrow}</p>
            <h1>{site.headline.split('\\n').map((line, i) => <React.Fragment key={line}>{line}{i === 0 && <br />}</React.Fragment>)}</h1>
            <p className='lede'>{site.copy}</p>
            <div className='actions'><button className='primary'>{site.cta} <b>→</b></button><a href='#stories'>See what’s possible <span>↓</span></a></div>
          </div>
          <aside className='feature-card'>
            <div className='card-top'><span className='pulse' /> <span>LIVE / 01</span><button>•••</button></div>
            <div className='orbit orbit-one' /><div className='orbit orbit-two' />
            <p className='feature-number'>01</p><h2>{site.visual.split('\\n').map((line) => <React.Fragment key={line}>{line}<br /></React.Fragment>)}</h2>
            <div className='feature-footer'><span>Explore the story</span><b>↗</b></div>
          </aside>
        </section>
        <section className='stats shell'>{site.stats.map(([value, label]) => <div key={label}><strong>{value}</strong><span>{label}</span></div>)}</section>
        <section className='stories shell' id='stories'>
          <div className='section-heading'><p className='eyebrow'><i /> SELECTED HIGHLIGHTS</p><h2>Made for momentum,<br />not more noise.</h2><a href='#all'>View all <b>→</b></a></div>
          <div className='story-grid'>{site.cards.map(([title, text], index) => <article key={title}><div className={'art art-' + index}><span>0{index + 1}</span><div /></div><p className='category'>{site.nav[index] || 'Featured'}</p><h3>{title}</h3><p>{text}</p><a href='#read'>Read more <b>↗</b></a></article>)}</div>
        </section>
        <section className='closing shell'><p className='eyebrow'><i /> READY WHEN YOU ARE</p><h2>Make your next move<br /><em>your best one.</em></h2><button className='primary'>Get started today <b>→</b></button></section>
      </main>
      <footer className='shell'><a className='brand' href='#top'><span>{site.mark}</span>{site.name}</a><p>© 2026. Built with intention.</p><a href='#top'>Back to top ↑</a></footer>
    </div>
  );
}`,
        "/styles.css": `@import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Manrope:wght@400;500;600;700;800&family=Playfair+Display:ital,wght@0,600;0,700;1,600&display=swap');
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:#f7f7f3;color:#171817;font-family:Manrope,Arial,sans-serif}.site{min-height:100vh;overflow:hidden}.shell{max-width:1180px;margin:auto;padding-left:30px;padding-right:30px}.nav{height:92px;display:flex;align-items:center;justify-content:space-between}.brand{display:flex;gap:10px;align-items:center;color:#171817;font-size:14px;font-weight:800;letter-spacing:-.5px;text-decoration:none}.brand span{display:grid;place-items:center;width:29px;height:29px;border-radius:50%;background:var(--accent);color:white;font-size:10px;letter-spacing:-1px}.nav nav{display:flex;gap:28px}.nav nav a,.nav-button{color:#555750;text-decoration:none;font-size:12px;font-weight:600;background:none;border:0}.nav-button{border:1px solid #d8d8d1;border-radius:99px;padding:10px 15px;cursor:pointer}.nav-button b{margin-left:4px}.hero{display:grid;grid-template-columns:1.12fr .88fr;gap:70px;padding-top:74px;padding-bottom:86px;align-items:center}.eyebrow{font:500 10px 'DM Mono',monospace;letter-spacing:1.1px;color:#71736b;margin:0 0 22px}.eyebrow i{display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--accent);margin-right:8px}.hero h1,.closing h2{font-size:clamp(47px,5.3vw,76px);line-height:1.02;letter-spacing:-4px;margin:0;font-weight:800}.lede{max-width:480px;color:#656860;font-size:16px;line-height:1.7;margin:27px 0 30px}.actions{display:flex;gap:25px;align-items:center}.primary{border:0;border-radius:5px;background:var(--accent);color:#fff;padding:14px 18px;font:700 12px Manrope;cursor:pointer;box-shadow:0 10px 24px color-mix(in srgb,var(--accent) 25%,transparent)}.primary b{font-size:16px;margin-left:13px}.actions a{font-size:12px;color:#242621;font-weight:700;text-decoration:none}.actions a span{margin-left:8px}.feature-card{position:relative;min-height:450px;border-radius:9px;background:#20221f;color:#fff;overflow:hidden;padding:20px;box-shadow:18px 22px 0 var(--glow)}.card-top,.feature-footer{position:relative;z-index:2;display:flex;align-items:center;gap:8px;font:10px 'DM Mono',monospace;letter-spacing:1px}.card-top button{margin-left:auto;color:#fff;background:transparent;border:0}.pulse{width:7px;height:7px;border-radius:50%;background:#c9ff64;box-shadow:0 0 0 5px #c9ff642b}.orbit{position:absolute;border:1px solid #ffffff33;border-radius:50%;width:440px;height:440px;right:-95px;bottom:-150px}.orbit-two{width:290px;height:290px;right:-25px;bottom:-70px;border-color:var(--glow)}.feature-number{position:absolute;right:24px;top:68px;color:#ffffff3b;font:100px/1 'DM Mono',monospace;margin:0}.feature-card h2{position:relative;z-index:2;margin:190px 0 0;font:600 42px/1.05 'Playfair Display',serif;letter-spacing:-1.5px}.feature-footer{position:absolute;bottom:20px;left:20px;right:20px;border-top:1px solid #ffffff44;padding-top:15px}.feature-footer b{margin-left:auto;font-size:18px}.stats{display:grid;grid-template-columns:repeat(3,1fr);border-top:1px solid #dbdcd5;border-bottom:1px solid #dbdcd5}.stats div{padding:28px 0;border-right:1px solid #dbdcd5;display:flex;gap:10px;align-items:baseline}.stats div:last-child{border:0;padding-left:22px}.stats strong{font-size:29px;letter-spacing:-1.5px}.stats span{font-size:11px;color:#777970}.stories{padding-top:115px;padding-bottom:110px}.section-heading{position:relative}.section-heading h2{font-size:42px;letter-spacing:-2px;line-height:1.08;margin:0 0 47px}.section-heading>a{position:absolute;right:0;bottom:50px;color:#171817;text-decoration:none;font-size:12px;font-weight:800}.section-heading>a b{margin-left:9px}.story-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}.art{height:250px;border-radius:6px;position:relative;overflow:hidden;background:var(--glow)}.art span{position:absolute;right:16px;top:13px;font:11px 'DM Mono';color:#232522}.art div{position:absolute;width:220px;height:220px;border:24px solid var(--accent);border-radius:50%;left:50%;top:52%;transform:translate(-50%,-50%)}.art-1{background:#222420}.art-1 div{width:145px;height:310px;border-radius:80px;border-color:#edece4;transform:translate(-50%,-43%) rotate(28deg)}.art-2{background:#deded5}.art-2 div{width:300px;height:150px;border-radius:50%;border-color:var(--accent);transform:translate(-35%,-28%)}.category{font:500 10px 'DM Mono';letter-spacing:1px;color:var(--accent);margin:20px 0 9px;text-transform:uppercase}.story-grid h3{font-size:18px;line-height:1.25;letter-spacing:-.7px;margin:0 0 8px}.story-grid>article>p:not(.category){font-size:12px;line-height:1.6;color:#6d6f68;margin:0 0 16px}.story-grid a{font-size:11px;color:#171817;text-decoration:none;font-weight:800}.story-grid a b{margin-left:7px}.closing{margin-bottom:70px;padding-top:86px;padding-bottom:85px;text-align:center;background:#e6e6df;border-radius:8px}.closing h2{font-size:54px;margin-bottom:27px}.closing em{font-family:'Playfair Display';font-weight:600}.closing .primary{background:#222420}footer{border-top:1px solid #dbdcd5;padding-top:28px!important;padding-bottom:34px!important;display:flex;align-items:center}footer p{margin:auto;color:#777970;font-size:10px}footer>a:last-child{font-size:11px;color:#171817;text-decoration:none;font-weight:700}@media(max-width:720px){.shell{padding-left:20px;padding-right:20px}.nav{height:70px}.nav nav{display:none}.nav-button{padding:8px 10px}.hero{grid-template-columns:1fr;padding-top:50px;gap:45px}.hero h1{letter-spacing:-2.5px}.feature-card{min-height:360px}.feature-card h2{margin-top:135px}.stats strong{font-size:21px}.stats div{display:block;padding:18px 10px 18px 0}.stats span{display:block}.stories{padding-top:75px}.section-heading h2{font-size:34px}.section-heading>a{display:none}.story-grid{grid-template-columns:1fr;gap:40px}.art{height:210px}.closing{margin:0 20px 50px;padding:55px 15px}.closing h2{font-size:39px;letter-spacing:-2px}footer{flex-wrap:wrap;gap:15px}footer p{margin-left:0;order:3;width:100%}}`,
    };
}

function createShowcaseProject(id, site, ageInDays) {
    return {
        _id: id,
        designVersion: 2,
        name: site.name,
        description: site.copy,
        version: 1,
        status: "completed",
        published: false,
        createdAt: new Date(Date.now() - 86400000 * ageInDays).toISOString(),
        updatedAt: new Date(Date.now() - 3600000 * ageInDays).toISOString(),
        messages: [{ role: "assistant", content: `Created a premium ${site.name} experience.`, timestamp: new Date().toISOString() }],
        files: createShowcaseFiles(site),
    };
}

// Make the dashboard examples reflect the quality of websites the builder can produce.
initialProjects.splice(0, initialProjects.length,
    createShowcaseProject("proj-1", showcaseSites.saas, 2),
    createShowcaseProject("proj-2", showcaseSites.portfolio, 5),
    createShowcaseProject("proj-3", showcaseSites.blog, 8),
    createShowcaseProject("proj-4", showcaseSites.education, 11),
);

const showcaseProjectById = Object.fromEntries(
    initialProjects.map((project) => [project._id, project]),
);

// Setup Mock API adapter on Axios
api.defaults.adapter = async (config) => {
    // Simulate natural 150ms network latency
    await new Promise((resolve) => setTimeout(resolve, 150));

    const method = (config.method || "get").toLowerCase();
    const url = config.url || "";
    const body = config.data ? (typeof config.data === "string" ? JSON.parse(config.data) : config.data) : {};

    const getProjects = () => {
        try {
            const saved = localStorage.getItem("mock_projects");
            if (!saved) return initialProjects;

            const projects = JSON.parse(saved);
            const legacyDescriptions = {
                "proj-1": "A modern SaaS landing page with dark mode accents, hero section, bento grid features, pricing table, and testimonials.",
                "proj-2": "Minimalist personal portfolio website for designers and developers.",
            };
            const upgraded = projects.map((project) =>
                legacyDescriptions[project._id] === project.description
                    ? showcaseProjectById[project._id]
                    : project,
            );
            for (const project of initialProjects.slice(2)) {
                if (!upgraded.some((savedProject) => savedProject._id === project._id)) {
                    upgraded.push(project);
                }
            }
            return upgraded;
        } catch {
            return initialProjects;
        }
    };

    const saveProjects = (projects) => {
        localStorage.setItem("mock_projects", JSON.stringify(projects));
    };

    const getUser = () => {
        try {
            const saved = localStorage.getItem("mock_user");
            // Start in a ready-to-explore demo session so a fresh local run opens
            // directly on the builder dashboard shown in the product preview.
            return saved ? JSON.parse(saved) : { ...dummyUser, name: "John Doe" };
        } catch {
            return null;
        }
    };

    const saveUser = (user) => {
        if (user) {
            localStorage.setItem("mock_user", JSON.stringify(user));
        } else {
            localStorage.removeItem("mock_user");
        }
    };

    let responseData = null;
    let status = 200;

    // 1. Auth routes
    if (url === "/api/auth/me") {
        const user = getUser();
        if (user) {
            responseData = { user };
        } else {
            status = 401;
            responseData = { error: "Unauthorized" };
        }
    } else if (url === "/api/auth/login") {
        const loggedInUser = { _id: "user-1", name: body.email?.split("@")[0] || "User", email: body.email };
        saveUser(loggedInUser);
        responseData = { user: loggedInUser };
    } else if (url === "/api/auth/register") {
        const newUser = { _id: `user-${Date.now()}`, name: body.name || "User", email: body.email };
        saveUser(newUser);
        responseData = { user: newUser };
    } else if (url === "/api/auth/logout") {
        saveUser(null);
        responseData = { message: "Logged out" };
    }

    // 2. Project routes
    else if (url === "/api/projects" && method === "get") {
        const projects = getProjects();
        responseData = projects.map((p) => ({
            _id: p._id,
            name: p.name,
            description: p.description,
            version: p.version,
            createdAt: p.createdAt,
            updatedAt: p.updatedAt,
        }));
    } else if (url === "/api/projects" && method === "post") {
        const prompt = body.prompt || "New Project";
        const projName = prompt.length > 28 ? prompt.slice(0, 28) + "..." : prompt;
        const newProject = {
            _id: `proj-${Date.now()}`,
            name: projName,
            description: prompt,
            version: 1,
            status: "completed",
            published: false,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            messages: [
                { role: "user", content: prompt, timestamp: new Date().toISOString() },
                {
                    role: "assistant",
                    content: `Generated custom website structure for: "${prompt}".`,
                    timestamp: new Date().toISOString(),
                },
            ],
            files: {
                "/App.js": `import React from 'react';\nimport Header from './components/Header';\nimport Hero from './components/Hero';\nimport Footer from './components/Footer';\nimport './styles.css';\n\nexport default function App() {\n  return (\n    <div className='min-h-screen bg-white text-zinc-900 font-sans'>\n      <Header />\n      <Hero />\n      <Footer />\n    </div>\n  );\n}`,
                "/components/Header.js": `import React from 'react';\n\nexport default function Header() {\n  return (\n    <header className='px-6 py-4 border-b border-zinc-100 flex justify-between items-center max-w-7xl mx-auto'>\n      <span className='font-bold text-xl tracking-tight text-zinc-900'>${projName}</span>\n      <button className='px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-lg shadow-xs transition'>Get Started</button>\n    </header>\n  );\n}`,
                "/components/Hero.js": `import React from 'react';\n\nexport default function Hero() {\n  return (\n    <section className='py-20 max-w-7xl mx-auto px-6 text-center'>\n      <h1 className='text-5xl font-bold tracking-tight text-zinc-950 mb-6'>${prompt}</h1>\n      <p className='text-zinc-600 text-lg max-w-2xl mx-auto mb-8'>Welcome to your new custom application generated with AI.</p>\n      <button className='px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-medium rounded-xl text-base shadow-md transition'>Explore Features</button>\n    </section>\n  );\n}`,
                "/components/Footer.js": `import React from 'react';\n\nexport default function Footer() {\n  return (\n    <footer className='py-8 max-w-7xl mx-auto px-6 text-center text-sm text-zinc-400 border-t border-zinc-100'>\n      © ${new Date().getFullYear()} ${projName}. All rights reserved.\n    </footer>\n  );\n}`,
                "/styles.css": `@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap');\nbody { font-family: 'Inter', sans-serif; }`,
            },
        };

        const projects = getProjects();
        const updated = [newProject, ...projects];
        saveProjects(updated);
        responseData = newProject;
        status = 201;
    } else if (url.match(/\/api\/projects\/public\/[^/]+$/) && method === "get") {
        const id = url.split("/").pop();
        const projects = getProjects();
        const found = projects.find((p) => p._id === id);
        if (found) {
            responseData = found;
        } else {
            status = 404;
            responseData = { error: "Website unavailable or not published yet" };
        }
    } else if (url.match(/\/api\/projects\/[^/]+\/chat$/) && method === "post") {
        const id = url.split("/")[3];
        const prompt = body.prompt || "";
        const projects = getProjects();
        const foundIndex = projects.findIndex((p) => p._id === id);
        if (foundIndex !== -1) {
            const found = projects[foundIndex];
            const updatedMessages = [
                ...found.messages,
                { role: "user", content: prompt, timestamp: new Date().toISOString() },
                {
                    role: "assistant",
                    content: `Updated project for: "${prompt}". Applied layout and component adjustments!`,
                    timestamp: new Date().toISOString(),
                },
            ];
            const updatedProject = {
                ...found,
                version: found.version + 1,
                status: "completed",
                updatedAt: new Date().toISOString(),
                messages: updatedMessages,
            };
            projects[foundIndex] = updatedProject;
            saveProjects(projects);
            responseData = updatedProject;
        } else {
            status = 404;
            responseData = { error: "Project not found" };
        }
    } else if (url.match(/\/api\/projects\/[^/]+\/publish$/) && method === "post") {
        const id = url.split("/")[3];
        const projects = getProjects();
        const foundIndex = projects.findIndex((p) => p._id === id);
        if (foundIndex !== -1) {
            projects[foundIndex].published = true;
            saveProjects(projects);
            responseData = { published: true };
        } else {
            status = 404;
            responseData = { error: "Project not found" };
        }
    } else if (url.match(/\/api\/projects\/[^/]+\/files$/) && method === "put") {
        const id = url.split("/")[3];
        const files = body.files;
        const projects = getProjects();
        const foundIndex = projects.findIndex((p) => p._id === id);
        if (foundIndex !== -1) {
            projects[foundIndex].files = files;
            projects[foundIndex].updatedAt = new Date().toISOString();
            saveProjects(projects);
            responseData = { success: true };
        } else {
            status = 404;
            responseData = { error: "Project not found" };
        }
    } else if (url.match(/\/api\/projects\/[^/]+$/) && method === "get") {
        const id = url.split("/").pop();
        const projects = getProjects();
        const found = projects.find((p) => p._id === id);
        if (found) {
            responseData = found;
        } else {
            status = 404;
            responseData = { error: "Project not found" };
        }
    } else if (url.match(/\/api\/projects\/[^/]+$/) && method === "delete") {
        const id = url.split("/").pop();
        const projects = getProjects();
        const filtered = projects.filter((p) => p._id !== id);
        saveProjects(filtered);
        responseData = { message: "Project deleted" };
    }

    if (status >= 400) {
        const err = new Error(responseData?.error || "Request failed");
        err.response = { data: responseData, status, headers: {}, config };
        throw err;
    }

    return {
        data: responseData,
        status,
        statusText: "OK",
        headers: {},
        config,
    };
};

export default api;
