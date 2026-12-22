// tests/shots/data.js — the screenshot scenes (made-up people, sample data): what each shows, its resume, the chat's
// conversation. Read by shoot.js (Node) and scenes.js (the browser bundle).
const THIN = { // the bug as reported: the old score says 100%, the page is half empty
  _id: "bug1", template: "modern_ats", settings: { track: "experienced", gate: true },
  personalInfo: { firstName: "Ayesha", lastName: "Example", email: "ayesha.example@example.com", phone: "0300 1234567", city: "Lahore", title: "HR Intern" },
  professionalSummary: { summary: "Motivated BBA student looking for an HR role." },
  workExperience: [{ _id: "w1", company: "Sample Company", position: "Intern", startDate: "2025-06-01T00:00:00.000Z", description: "Helped HR team." }],
  education: [{ _id: "e1", institution: "Sample University", degree: "BBA", startDate: "2022-09-01T00:00:00.000Z", endDate: "2026-06-01T00:00:00.000Z" }],
  projects: [{ _id: "p1", name: "FYP", description: "HR survey app" }],
  skills: ["Excel", "Word", "Teamwork", "Communication", "HR"].map((name) => ({ name })),
  languages: [{ name: "Urdu" }], activities: [], volunteering: [], awards: [], certifications: [],
};
const STRONG = { // a fresher with no work experience, every minimum met
  _id: "ok1", template: "campus", settings: { track: "fresher", gate: true },
  personalInfo: { firstName: "Sara", lastName: "Example", email: "sara.example@example.com", phone: "+92 300 7654321", city: "Karachi", linkedin: "linkedin.com/in/sara-example" },
  professionalSummary: { summary: "Final-year BBA student at Sample University who ran the marketing society's Instagram and built two class projects in Excel and Canva. Looking for a marketing internship." },
  targetJob: { jobTitle: "Marketing intern" },
  education: [{ _id: "e1", institution: "Sample University", degree: "BBA", fieldOfStudy: "Marketing", startDate: "2022-09-01T00:00:00.000Z", endDate: "2026-06-01T00:00:00.000Z", grade: "3.5/4", description: "- Dean's list in 2 semesters" }],
  coursework: ["Digital Marketing", "Consumer Behaviour", "Business Statistics"],
  projects: [
    { _id: "p1", name: "Cafe business plan", technologies: ["Excel"], description: "A class business plan for a campus cafe: researched demand from 120 students and wrote the pricing section; graded A." },
    { _id: "p2", name: "Society Instagram page", technologies: ["Canva"], description: "Designed weekly posts for the marketing society page; followers grew from 300 to 900 in one semester." },
  ],
  skills: [{ name: "Excel", group: "tools" }, { name: "Canva", group: "tools" }, { name: "Google Analytics", group: "tools" }, { name: "Market research", group: "technical" }, { name: "Copywriting", group: "technical" }, { name: "Teamwork", group: "soft" }, { name: "Presenting", group: "soft" }],
  activities: [{ _id: "a1", organisation: "Marketing Society", role: "Social media lead", startDate: "2023-09-01T00:00:00.000Z", current: true, bullets: ["Ran the society's Instagram with 900 followers", "Organised welcome week for 300 students", "Led a team of 4 designers for weekly posts"] }],
  volunteering: [{ _id: "v1", organisation: "Sample Food Drive", role: "Volunteer", startDate: "2024-03-01T00:00:00.000Z", endDate: "2024-04-01T00:00:00.000Z", bullets: ["Packed and delivered 200 food boxes during Ramadan"] }],
  awards: [{ title: "Best business plan", issuer: "Sample University", date: "2024-05-01T00:00:00.000Z" }],
  certifications: [{ name: "Google Digital Marketing", organization: "Coursera", issueDate: "2024-02-01T00:00:00.000Z" }],
  languages: [{ name: "English", proficiency: "Fluent" }, { name: "Urdu", proficiency: "Native" }],
  workExperience: [],
};
const UPLOADED = {
  _id: "up1", template: "modern_ats", settings: { track: "experienced", gate: true },
  personalInfo: { firstName: "Hamza", lastName: "Ali Example", email: "hamza.example@example.com", phone: "0301 2223334", city: "Lahore" },
  professionalSummary: { summary: "Computer science student who builds web apps." },
  workExperience: [{ _id: "w1", company: "Sample Labs", position: "", startDate: "2024-01-01T00:00:00.000Z", endDate: "2024-01-01T00:00:00.000Z", achievements: ["Wrote tests for the billing page"] }],
  education: [{ _id: "e1", institution: "Sample University", degree: "BS Computer Science", startDate: "2021-01-01T00:00:00.000Z", endDate: "2025-01-01T00:00:00.000Z", description: "- Data Structures" }],
  skills: [{ name: "React" }, { name: "Node.js" }], languages: [{ name: "English", proficiency: "" }],
  activities: [{ _id: "a1", organisation: "ACM Chapter", role: "Events lead", bullets: ["Organised a coding contest"] }],
  volunteering: [], awards: [{ title: "Dean's Honour List", issuer: "Sample University" }], projects: [], certifications: [],
  importReport: { status: "ok", uncertain: [{ section: "experience", index: 0, field: "position", reason: "no job title was found for this role" }, { section: "experience", index: 0, field: "dates", reason: "only the year was in your file: check the month" }, { section: "personal", index: null, field: "name", reason: "we split your name from one line: check first and last name" }] },
};
const PROFILE = {
  _id: "pr1", template: "modern_ats", settings: { track: "fresher", gate: true },
  personalInfo: { firstName: "Sara", lastName: "Example", email: "sara.example@example.com", phone: "+92 300 7654321", city: "", title: "Marketing student", linkedin: "https://linkedin.com/in/sara-example" },
  professionalSummary: { summary: "BBA student who runs the marketing society page." },
  education: [{ _id: "e1", institution: "Sample University", degree: "BBA", fieldOfStudy: "Marketing", startDate: "2022-01-01T00:00:00.000Z", endDate: "2026-01-01T00:00:00.000Z" }],
  workExperience: [{ _id: "w1", company: "Sample Mart", position: "Sales intern", achievements: [] }],
  skills: [{ name: "Canva" }, { name: "Excel" }], projects: [], activities: [], volunteering: [], awards: [], certifications: [], languages: [],
};
const FRESH = { ...JSON.parse(JSON.stringify(STRONG)), _id: "fr1", projects: [STRONG.projects[0]] };
const CHAT = {
  _id: "ch1", template: "modern_ats", settings: { track: "fresher", gate: true },
  personalInfo: { firstName: "Bilal", lastName: "Example", email: "bilal.example@example.com", phone: "+92 321 0000003", city: "Karachi" },
  education: [{ _id: "e1", institution: "Sample University", degree: "BS Computer Science" }],
  projects: [{ _id: "p1", name: "Quiz app", technologies: ["React Native"], description: "" }], skills: [], workExperience: [], activities: [], volunteering: [], awards: [], certifications: [], languages: [],
};
const CHAT_ALL = [
  { from: "tdc", text: "hi! let's build your resume together, one question at a time. what are you studying, and where? (e.g. \"BBA at IBA Karachi\")" },
  { from: "me", text: "BS CS kar raha hun Sample University se" },
  { from: "tdc", text: "added to education ✓", card: { section: "education", field: "education", entryId: "e1", title: "BS Computer Science, Sample University", lines: [] } },
  { from: "tdc", text: "when did you start, and when do you finish (or expect to)? e.g. 2022 – 2026" },
  { from: "me", text: "skip" },
  { from: "tdc", text: "tell me about a project: a class, final-year or personal one. what was it called, and what did it do?" },
  { from: "me", text: "ek quiz app banai thi class ke liye" },
  { from: "tdc", text: "added to projects ✓", card: { section: "projects", field: "projects", entryId: "p1", title: "Quiz app", lines: [] } },
  { from: "tdc", text: "what did you build or do in it, and what does it do?" },
  { from: "me", text: "maine scoring aur login banaya" },
  { from: "tdc", text: "which tools, languages or software did you use? (e.g. Excel, Canva, React)" },
  { from: "me", text: "React Native" },
  { from: "tdc", text: "any result or number? e.g. \"120 users\", \"grade A\", \"3 events\" (or say skip)" },
  { from: "me", text: "class ke 40 students ne use kiya" },
  { from: "tdc", text: "here's how i'd write it. keep what's right:" },
];
const CHAT_SUGGESTIONS = { kind: "bullets", section: "projects", field: "projects", entryId: "p1", items: ["Built the scoring and login for a class quiz app in React Native", "Launched the app to 40 classmates, who used it for weekly quizzes"] };

// owner's screenshot case: a fresher with 18 required items left, 51% of the page
const M18 = {
  _id: "m18", template: "campus", settings: { track: "fresher", gate: true },
  personalInfo: { firstName: "Hira", lastName: "Example", email: "hira.example@example.com", phone: "", city: "" },
  professionalSummary: { summary: "BS IT student." },
  education: [{ _id: "e1", institution: "Sample University", degree: "" }],
  workExperience: [{ _id: "w1", company: "Sample Studio", position: "Design intern", description: "Made posts." }, { _id: "w2", company: "Family shop", position: "Helper", achievements: [] }],
  projects: [{ _id: "p1", name: "Portfolio Website", description: "My personal website" }],
  skills: [{ name: "Figma" }, { name: "HTML" }], activities: [], volunteering: [], awards: [], certifications: [], languages: [],
};

// feat/coach-v3-ux: the coach chat's new look (a made-up fresher), what the server sends with each answer
const COACH = {
  _id: "cx1", template: "campus", settings: { track: "fresher", gate: true, waived: ["experience"] },
  personalInfo: { firstName: "Ali", lastName: "Example", email: "ali.example@example.com", phone: "0300 0000000", city: "Karachi" },
  education: [{ _id: "e1", institution: "Sample University", degree: "BS Computer Science", startDate: "2022-09-01T00:00:00.000Z", endDate: "2026-06-01T00:00:00.000Z" }],
  projects: [{ _id: "p1", name: "Cafe website", description: "" }], workExperience: [], activities: [], skills: [{ name: "HTML" }, { name: "CSS" }], languages: [], volunteering: [], awards: [], certifications: [],
};
const KNOWN = { from: "tdc", text: "", card: { section: "known", title: "what i already have", items: [{ label: "name", value: "Ali Example", step: "contact" }, { label: "email", value: "ali.example@example.com", step: "contact" }, { label: "city", value: "Karachi", step: "contact" }] } };
const C_START = [KNOWN, { from: "tdc", text: "here's what i already have. tap edit on anything that's wrong: i'll only ask about what's missing." }, { from: "tdc", text: "what job or internship do you want next?" }];
const C_MID = [...C_START,
  { from: "me", text: "Software Engineer Intern" },
  { from: "tdc", text: "what are you studying, where, and until when? e.g. BBA at IBA Karachi, 2022 – 2026" },
  { from: "me", text: "BS CS at Sample University, 2022 – 2026" },
  { from: "tdc", text: "added to education ✓", card: { section: "education", field: "education", entryId: "e1", title: "BS Computer Science, Sample University", lines: [] } },
  { from: "tdc", text: "tell me about your best project: what was it, and what did you make? e.g. a food delivery app in React Native" },
  { from: "me", text: "a cafe website for a class project" },
  { from: "tdc", text: "what did you do yourself in Cafe website? e.g. \"i built the menu page in html\"" },
];
const C_BULLET = [...C_MID, { from: "me", text: "i made the menu and order page, 40 class fellows tried it" }, { from: "tdc", text: "here's your new line. keep it, edit it, or ask me to try again." }];
const SECTIONS = (done) => [["role", "target"], ["education", "education"], ["projects", "projects"], ["experience", "experience"], ["summary", "summary"]].map(([key, step]) => ({ key, label: key, step, status: key === "experience" ? "na" : done.includes(key) ? "done" : "todo" }));
const TIPS = [
  { key: "project_empty", entryId: "p1", text: "say what you did in Cafe website", why: "one line on what you built is enough", required: true },
  { key: "summary", entryId: null, text: "add a short summary", why: "2–3 lines on what you study and want", required: false },
  { key: "skills", entryId: null, text: "add 3 more skills you've used", why: "tools from your projects count", required: false },
  { key: "linkedin", entryId: null, text: "add your LinkedIn or GitHub", why: "recruiters check it", required: false },
];
const UX = (score, label, done, n, extra = {}) => ({ progress: { score, label, sections: SECTIONS(done), question: { n, of: 8, extended: false } }, tips: TIPS, chips: [], ...extra });

// coach v4 (22 Dec): the new builder flow, made-up data only
const V4Q = { // a quarter page: what most students start with
  _id: "v4q", template: "modern_ats", settings: { track: "fresher" },
  targetJobs: [{ jobTitle: "Marketing intern" }],
  personalInfo: { firstName: "Ayesha", lastName: "Example", email: "ayesha.example@example.com", phone: "+92 300 0000000", city: "Lahore" },
  professionalSummary: {},
  education: [{ _id: "e1", institution: "Sample University", degree: "BBA", fieldOfStudy: "Marketing", startDate: "2022-09-01T00:00:00.000Z", endDate: "2026-06-01T00:00:00.000Z" }],
  projects: [{ _id: "p1", name: "Cafe business plan", description: "A marketing plan for a campus cafe" }],
  skills: [{ name: "Canva" }, { name: "Excel" }],
  workExperience: [], activities: [], volunteering: [], awards: [], certifications: [], languages: [],
};
const V4S = { ...JSON.parse(JSON.stringify(STRONG)), _id: "v4s", settings: { track: "fresher" } };
const ASSIST = {
  bullets: { options: ["Ran the marketing society's Instagram and grew event turnout by [X]%", "Planned and promoted 4 society events with a team of 6", "Wrote and scheduled the posts for every society event"], placeholders: 1 },
  summary: { options: ["Final-year BBA student at Sample University with hands-on social media work for the marketing society, looking for a marketing intern role.", "BBA (Marketing) student who has planned campus events and built a cafe business plan; aiming for a marketing internship."] },
  skills: { suggestions: ["Social media marketing", "Copywriting", "Google Analytics", "Market research", "SEO", "Presentation"], ai: true },
};
const NOTES = { type: ["your notes for the AI", "ran the society instagram, more people came to our events"] };

// coach polish (22 Dec): the resume from the phone, rebuilt with made-up contact details (server: tests/resume-coach-polish)
const pid = (n) => "0000000000000000000000" + String(n).padStart(2, "0");
const POL = {
  _id: "pol", template: "modern_ats", settings: { track: "fresher" },
  targetJob: { jobTitle: "MERN Stack Developer" }, targetJobs: [{ jobTitle: "MERN Stack Developer" }],
  personalInfo: { firstName: "Hamza", lastName: "Example", email: "hamza.example@example.com", phone: "+92 300 0000000", city: "Karachi", linkedin: "linkedin.com/in/hamza-example", github: "github.com/hamza-example", title: "MERN Stack Developer" },
  professionalSummary: { summary: "Final-year BS Computer Science student building full-stack web apps with the MERN stack, aiming for a MERN Stack Developer role. Built a legal help platform with a RAG chatbot and a ride-booking app, and works as an intern on the tdc team." },
  education: [{ _id: pid(2), institution: "Sample University", degree: "BS Computer Science", startDate: "2021-09-01T00:00:00.000Z", endDate: "2025-06-01T00:00:00.000Z" }],
  workExperience: [{ _id: pid(3), company: "tdc company", position: "software engineer intern", current: true, achievements: ["Built 6 React Native screens for the student app used by 2,000 students", "Fixed 25 bugs reported by the QA team across the booking and events flows", "Wrote REST APIs in Node.js and Express for the events module"] }],
  projects: [
    { _id: pid(4), name: "Legalsahulat", description: "Build website using mern stack and rag based system.", technologies: ["MERN", "RAG"] },
    { _id: pid(5), name: "Legal Sahulat", description: "Made a legal help website where users ask questions and a RAG chatbot answers from Pakistani law documents.", technologies: ["React", "Node.js", "MongoDB"] },
    { _id: pid(6), name: "Raftar", description: "Ride booking app for students.", technologies: ["raftar application", "Raftar", "React Native", "Firebase"], needsFix: true },
  ],
  skills: ["JavaScript", "React", "React Native", "Node.js", "Express", "MongoDB", "Git", "REST APIs", "Firebase", "Teamwork"].map((name) => ({ name })),
  activities: [{ _id: pid(7), organisation: "Sample University Computing Society", role: "Web Lead", startDate: "2023-09-01T00:00:00.000Z", endDate: "2024-06-01T00:00:00.000Z", bullets: ["Led a team of 4 to build the society's event website", "Ran 3 web development workshops for 120 first-year students"] }],
  certifications: [{ _id: pid(8), name: "Meta Front-End Developer", organization: "Coursera" }],
  languages: [{ name: "English", proficiency: "Fluent" }, { name: "Urdu", proficiency: "Native" }], volunteering: [], awards: [],
};
const POL_AFTER = (() => {
  const r = JSON.parse(JSON.stringify(POL));
  const legal = { ...r.projects[0], technologies: ["MERN", "RAG", "React", "Node.js", "MongoDB"], bullets: ["Built Legalsahulat, a legal help website on the MERN stack where users ask legal questions", "Added a RAG chatbot that answers from Pakistani law documents", "Designed the question flow in React and the API in Node.js with MongoDB"] };
  legal.description = legal.bullets.join("\n");
  const raftar = { ...r.projects[2], needsFix: false, bullets: ["Built Raftar, a ride booking app for students in React Native", "Set up Firebase sign-in and live ride requests", "Tested it with [X] students on campus"] };
  raftar.description = raftar.bullets.join("\n");
  r.projects = [legal, raftar];
  r.workExperience[0] = { ...r.workExperience[0], company: "tdc Company", position: "Software Engineer Intern", startDate: "2024-07-01T00:00:00.000Z" };
  return r;
})();
const POL_UX = (extra = {}) => ({ progress: { score: 0, label: "", sections: SECTIONS(["role", "education", "projects", "experience", "summary"]), question: { n: 8, of: 8, extended: false } }, polishTips: true, chips: [], ...extra });
const POL_CHAT = [{ from: "tdc", text: "your resume has what it needs. a few fixes will make it ready to send." }];
const POL_DUP = [{ from: "me", text: "i made legal sahulat, a legal help site with a RAG chatbot" }, { from: "tdc", text: "you already added Legalsahulat. should i update it with this new detail?" }];
const POL_NEEDS = [{ from: "me", text: "raftar is a ride app for students" }, { from: "tdc", text: "i couldn't rewrite this right now, so i saved your words as a draft marked \"needs fix\". you can make it professional from your fixes.", card: { kind: "entry", field: "projects", entryId: pid(6), section: "projects", title: "Raftar", lines: ["Ride booking app for students."], note: "needs fix: tap \"make this professional\" later" } }];
const POL_ASSIST = { entry: { lines: ["Built Raftar, a ride booking app for students in React Native", "Set up Firebase sign-in and live ride requests", "Tested it with [X] students on campus"], placeholders: 1, field: "projects", entryId: pid(6) } };
const V4UX = (resume) => ({ progress: { score: 30, label: "needs work", sections: SECTIONS(["role", "education"]), question: { n: 3, of: 8, extended: false } }, tips: TIPS.slice(0, 2), chips: [], resume });

// coach fix (22 Dec): each answer in the right section, made-up data only
const SORT = { ...JSON.parse(JSON.stringify(V4Q)), _id: "srt",
  projects: [{ _id: "p1", name: "Cafe business plan", description: "A marketing plan for a campus cafe" }, { _id: "p9", name: "Shopify store for a family business", description: "Built a Shopify store for my cousin's clothing brand", technologies: ["Shopify", "Canva"], achievements: ["Built the store and set up the theme, product pages and payments", "Got 30 orders in the first month"] }],
};
const ASKED_CERT = { from: "tdc", text: "any course or certificate you've done? e.g. Google Digital Marketing on Coursera" };
const SORT_MOVED = [...C_START, { from: "me", text: "Marketing intern" }, ASKED_CERT,
  { from: "me", text: "I built a Shopify store for my cousin's clothing brand, set up the theme, product pages and payments, and it got 30 orders in the first month" },
  { from: "tdc", text: "that sounds like a project, so i saved it in projects.", card: { section: "projects", field: "projects", entryId: "p9", moved: true, note: "saved in projects, not certificates", title: "Shopify store for a family business", lines: ["Built the store and set up the theme, product pages and payments", "Got 30 orders in the first month"] } },
  ASKED_CERT];
const SORT_CONFIRM = [...C_START, { from: "me", text: "Marketing intern" }, { from: "tdc", text: "are you part of any society, club or team at uni?" },
  { from: "me", text: "maine ek shopify store banaya cousin ke liye, 30 orders aaye" },
  { from: "tdc", text: "Shopify store for my cousin", card: { confirm: true, section: "projects", title: "Shopify store for my cousin", text: "maine ek shopify store banaya cousin ke liye, 30 orders aaye", lines: ["Built a Shopify store for a family business", "Got 30 orders"] } }];
const SORT_UNCLEAR = [...C_START, { from: "me", text: "Marketing intern" }, ASKED_CERT, { from: "me", text: "Python" },
  { from: "tdc", text: "is Python a course you did, a project, or a skill?" }];
const SORT_SKILLS = [...C_START, { from: "me", text: "Web developer" }, { from: "tdc", text: "which skills do you have? pick from these, or type your own." }];
const SKILL_ITEMS = { suggestions: [], ai: true, more: true, items: [
  ["HTML", "technical", "used in Portfolio site"], ["CSS", "technical", "used in Portfolio site"], ["JavaScript", "technical", "web development roles ask for it"], ["React", "technical", "web development roles ask for it"],
  ["Responsive Design", "technical", "web development roles ask for it"], ["REST APIs", "technical", "web development roles ask for it"], ["Node.js", "technical", "web development roles ask for it"],
  ["Git", "tools", "web development roles ask for it"], ["GitHub", "tools", "where your code lives"], ["Figma", "tools", "for page designs"], ["Tailwind CSS", "tools", "common in web jobs"],
  ["Teamwork", "soft", "group projects"], ["Communication", "soft", "every role asks for it"], ["Debugging", "technical", "fixing what breaks"],
].map(([name, group, why]) => ({ name, group, why })) };
const WEBDEV = { ...JSON.parse(JSON.stringify(V4Q)), _id: "wdv", targetJobs: [{ jobTitle: "Web developer" }], education: [{ _id: "e1", institution: "Sample University", degree: "BS Computer Science", startDate: "2022-09-01T00:00:00.000Z", endDate: "2026-06-01T00:00:00.000Z" }],
  projects: [{ _id: "p1", name: "Portfolio site", description: "My portfolio in HTML and CSS", technologies: ["HTML", "CSS"] }], skills: [] };
const WRONG_CERT = { ...JSON.parse(JSON.stringify(V4Q)), _id: "wrc", certifications: [{ _id: "c1", name: "Shopify store for my cousin", issuer: "Shopify" }, { _id: "c2", name: "Google Digital Marketing", issuer: "Coursera" }] };
const WRONG_MOVED = { ...JSON.parse(JSON.stringify(WRONG_CERT)), certifications: [WRONG_CERT.certifications[1]], projects: [...V4Q.projects, { _id: "c1", name: "Shopify store for my cousin", technologies: ["Shopify"] }] };
const SORT_UX = (extra = {}) => ({ ...V4UX(), v4: { score: 33, label: "needs work", labelKey: "needs_work", parts: [], top: [], caps: [], page: null, check: null }, ...extra });
// feat/coach-agent: the agent chat (made-up data; the server's answers are the scene's own, no AI)
const AG = { _id: "agt", template: "modern_ats", settings: { track: "fresher" }, targetJob: { jobTitle: "Backend Developer" },
  personalInfo: { firstName: "Sana", lastName: "Example", email: "sana.example@example.com", phone: "+92 300 0000000", city: "Hyderabad" },
  education: [{ _id: pid(40), institution: "Mehran University", degree: "BE Software Engineering", startDate: "2021-09-01T00:00:00.000Z", endDate: "2025-06-01T00:00:00.000Z" }],
  projects: [{ _id: pid(41), name: "Hisaab", technologies: ["Flutter", "SQLite"], bullets: ["Built an expense tracker for students with Flutter and SQLite", "Added monthly spending charts used by 200 students"] }],
  workExperience: [], activities: [], volunteering: [], certifications: [], awards: [], languages: [], skills: ["Flutter", "Node.js", "SQL"].map((name) => ({ name })) };
const AG_JOB1 = { ...AG, workExperience: [{ _id: pid(42), company: "tdc", position: "Backend Intern", draft: true, achievements: [] }] };
const AG_JOB2 = { ...AG, workExperience: [{ _id: pid(42), company: "tdc", position: "Backend Intern", achievements: ["Handled the REST APIs for the student app", "Built the admin dashboard for the support team"] }] };
const agCard = (kind, label, field, id, title) => ({ kind, label, field, entryId: id, title, section: field === "workExperience" ? "experience" : field });
const AG_HELLO = { from: "tdc", agent: true, text: "Hi! Tell me about anything for your resume: a project, a job, your skills, or ask me what's missing. You can type or speak in English, Urdu, Sindhi or Roman Urdu." };
const AG_MULTI = [AG_HELLO,
  { from: "me", agent: true, text: "I worked at tdc" },
  { from: "tdc", agent: true, text: "Nice! I added tdc under experience. What was your role there?", changes: [agCard("added", "added tdc (job)", "workExperience", pid(42), "tdc")], turn: 1 },
  { from: "me", agent: true, text: "I was a backend intern" },
  { from: "tdc", agent: true, text: "Got it: Backend Intern. What did you do there?", changes: [agCard("updated", "updated tdc (1 more detail)", "workExperience", pid(42), "tdc")], turn: 2 }];
const AG_REAL = (() => {
  const r = JSON.parse(JSON.stringify(POL));
  const legal = { ...r.projects[0], technologies: ["MERN", "RAG", "React", "Node.js", "MongoDB"], bullets: ["Built Legalsahulat, a legal help website on the MERN stack", "Added a RAG chatbot that answers from Pakistani law documents"] };
  legal.description = legal.bullets.join("\n");
  const raftar = { ...r.projects[2], needsFix: false, technologies: ["React Native", "Firebase"], bullets: ["Built Raftar, a ride booking app for students in React Native", "Set up live ride requests with Firebase"] };
  raftar.description = raftar.bullets.join("\n");
  r.projects = [legal, raftar];
  r.workExperience = [{ ...r.workExperience[0], startDate: "2024-03-01T00:00:00.000Z" }];
  return r;
})();

const BROWSER = {
  
  "v4-role": { screen: "ResumeBuilder", params: { resumeId: "v4q" }, resumes: [V4Q] },
  "v4-personal": { screen: "ResumeBuilder", params: { resumeId: "v4q", stepKey: "personal" }, resumes: [V4Q] },
  "v4-education": { screen: "ResumeBuilder", params: { resumeId: "v4q", stepKey: "education" }, resumes: [V4Q] },
  "v4-experience": { screen: "ResumeBuilder", params: { resumeId: "v4q", step: 3 }, resumes: [V4Q], assist: ASSIST },
  "v4-activities": { screen: "ResumeBuilder", params: { resumeId: "v4q", stepKey: "activities" }, resumes: [V4Q], assist: ASSIST },
  "v4-volunteering": { screen: "ResumeBuilder", params: { resumeId: "v4q", stepKey: "volunteering" }, resumes: [V4Q], assist: ASSIST },
  "v4-projects": { screen: "ResumeBuilder", params: { resumeId: "v4q", stepKey: "projects" }, resumes: [V4Q], assist: ASSIST },
  "v4-skills": { screen: "ResumeBuilder", params: { resumeId: "v4q", stepKey: "skills" }, resumes: [V4Q], assist: ASSIST },
  "v4-summary": { screen: "ResumeBuilder", params: { resumeId: "v4q", stepKey: "summary" }, resumes: [V4Q], assist: ASSIST },
  "v4-review-quarter": { screen: "ResumeBuilder", params: { resumeId: "v4q", stepKey: "review" }, resumes: [V4Q] },
  "v4-review-strong": { screen: "ResumeBuilder", params: { resumeId: "v4s", stepKey: "review" }, resumes: [V4S] },
  "v4-awards": { screen: "ResumeBuilder", params: { resumeId: "v4q", stepKey: "awards" }, resumes: [V4Q] },
  "sort-moved": { screen: "ResumeCoachChat", params: { resumeId: "srt" }, resumes: [SORT], chat: { all: SORT_MOVED, extra: SORT_UX() } },
  "sort-confirm": { screen: "ResumeCoachChat", params: { resumeId: "srt" }, resumes: [SORT], chat: { all: SORT_CONFIRM, extra: SORT_UX() } },
  "sort-unclear": { screen: "ResumeCoachChat", params: { resumeId: "srt" }, resumes: [SORT], chat: { all: SORT_UNCLEAR, extra: SORT_UX({ chips: ["a course or certificate", "a project", "a skill"] }) } },
  "sort-chat-skills": { screen: "ResumeCoachChat", params: { resumeId: "wdv" }, resumes: [WEBDEV], assist: { skills: SKILL_ITEMS }, chat: { all: SORT_SKILLS, extra: SORT_UX({ state: { topic: "skills" } }) } },
  "sort-builder-skills": { screen: "ResumeBuilder", params: { resumeId: "wdv", stepKey: "skills" }, resumes: [WEBDEV], assist: { ...ASSIST, skills: SKILL_ITEMS } },
  "sort-builder-move": { screen: "ResumeBuilder", params: { resumeId: "wrc", stepKey: "certifications" }, resumes: [WRONG_CERT], moved: WRONG_MOVED },
  "sort-boundary": { screen: "BoundaryShot", params: {}, resumes: [V4Q] },
  "v4-chat": { screen: "ResumeCoachChat", params: { resumeId: "v4q" }, resumes: [V4Q], chat: { all: C_START, extra: V4UX() } },
  "pol-chat": { screen: "ResumeCoachChat", params: { resumeId: "pol" }, resumes: [POL], assist: POL_ASSIST, chat: { all: POL_CHAT, extra: POL_UX() } },
  "pol-dup": { screen: "ResumeCoachChat", params: { resumeId: "pol" }, resumes: [POL], chat: { all: POL_DUP, extra: POL_UX({ chips: ["update", "keep both", "cancel"] }) } },
  "pol-needs": { screen: "ResumeCoachChat", params: { resumeId: "pol" }, resumes: [POL], chat: { all: POL_NEEDS, extra: POL_UX() } },
  "pol-builder": { screen: "ResumeBuilder", params: { resumeId: "pol", stepKey: "projects" }, resumes: [POL], assist: POL_ASSIST },
  "pol-education": { screen: "ResumeBuilder", params: { resumeId: "pol", stepKey: "education" }, resumes: [POL] },
  "pol-view": { screen: "ViewResume", params: { resumeId: "pol" }, resumes: [POL], assist: POL_ASSIST },
  "pol-view-after": { screen: "ViewResume", params: { resumeId: "pol" }, resumes: [{ ...POL_AFTER }] },

  "templates-tab": { screen: "TemplateStudio", params: { resumeId: "m18" }, resumes: [M18] },
  "missing-tab": { screen: "TemplateStudio", params: { resumeId: "m18", tab: "missing" }, resumes: [M18] },
  "blocked-download": { screen: "ViewResume", params: { resumeId: "m18" }, resumes: [M18] },
  start: { screen: "ResumeStart", params: {}, resumes: [] },
  "start-track": { screen: "ResumeStart", params: {}, resumes: [] },
  "upload-review": { screen: "ResumeImportReview", params: { resumeId: "up1", from: "upload" }, resumes: [UPLOADED] },
  "profile-review": { screen: "ResumeImportReview", params: { resumeId: "pr1", from: "profile", report: { source: "profile" } }, resumes: [PROFILE] },
  "fresh-step": { screen: "ResumeBuilder", params: { resumeId: "fr1", stepKey: "projects" }, resumes: [FRESH] },
  chat: { screen: "ResumeCoachChat", params: { resumeId: "ch1" }, resumes: [CHAT], chat: { all: CHAT_ALL, suggestions: CHAT_SUGGESTIONS } },
  "gap-thin": { screen: "ResumeGapCheck", params: { resumeId: "bug1", next: "finish" }, resumes: [THIN] },
  "gap-pass": { screen: "ResumeGapCheck", params: { resumeId: "ok1", next: "finish" }, resumes: [STRONG] },
  "coach-start": { screen: "ResumeCoachChat", params: { resumeId: "cx1" }, resumes: [COACH], chat: { all: C_START, extra: { ...UX(19, "getting started", [], 1, { chips: ["Software Engineer Intern", "Data Analyst Intern", "Marketing Intern", "Graphic Designer", "Business Analyst Intern", "skip"] }), messages: [C_START[2]] } } },
  "coach-mid": { screen: "ResumeCoachChat", params: { resumeId: "cx1" }, resumes: [COACH], chat: { all: C_MID, extra: UX(38, "getting started", ["role", "education"], 4, { chips: ["skip"] }) } },
  "coach-tips": { screen: "ResumeCoachChat", params: { resumeId: "cx1" }, resumes: [COACH], chat: { all: C_MID, extra: { ...UX(38, "getting started", ["role", "education"], 4, { chips: ["skip"] }), messages: [C_MID[C_MID.length - 1]] } } },
  "coach-bullet": { screen: "ResumeCoachChat", params: { resumeId: "cx1" }, resumes: [COACH], chat: { all: C_BULLET, suggestions: { kind: "bullets", field: "projects", entryId: "p1", items: ["Built the menu and order pages of a cafe website in HTML and CSS, tried by 40 classmates"], cards: [{ before: "i made the menu and order page, 40 class fellows tried it", after: "Built the menu and order pages of a cafe website in HTML and CSS, tried by 40 classmates" }] }, extra: { ...UX(38, "getting started", ["role", "education"], 5), messages: [C_BULLET[C_BULLET.length - 1]] } } },
  // fix/coach-input: the answer bar (made-up data; the "transcribed" Urdu is the scene's own text, no audio)
  "input-mid": { screen: "ResumeCoachChat", params: { resumeId: "cx1" }, resumes: [COACH], chat: { all: C_MID, extra: UX(38, "getting started", ["role", "education"], 4, { chips: ["skip"] }) }, transcribe: "میں نے اپنی یونیورسٹی کے داخلہ دفتر کے لیے ایک ویب سائٹ بنائی جس پر طلبہ آن لائن فارم بھر سکتے ہیں۔" },
  "input-denied": { screen: "ResumeCoachChat", params: { resumeId: "cx1" }, resumes: [COACH], chat: { all: C_MID, extra: UX(38, "getting started", ["role", "education"], 4, { chips: ["skip"] }) }, micDenied: true },
  "coach-finish": { screen: "ResumeCoachChat", params: { resumeId: "cx1" }, resumes: [COACH], chat: { all: C_BULLET, extra: { ...UX(66, "good", ["role", "education", "projects", "summary"], 8), done: true, messages: [{ from: "tdc", text: "done!" }], finish: { before: 19, after: 66, beforeLabel: "getting started", afterLabel: "good", added: [{ section: "education", n: 1 }, { section: "projects", n: 2 }, { section: "summary", n: 1 }], next: [TIPS[2], TIPS[3]] } } } },
  // feat/coach-agent
  "agent-start": { screen: "AgentChat", params: { resumeId: "agt" }, resumes: [AG], agent: { start: { messages: [AG_HELLO], buttons: [], working: null, resume: AG },
    say: { "suggest skills": { messages: [{ from: "me", agent: true, text: "suggest skills" }, { from: "tdc", agent: true, text: "For a Backend Developer, these fit what you've built. Tap the ones you have.", next: "then tell me about an internship or a job" }], changes: [], buttons: ["Express", "MongoDB", "REST APIs", "Git", "Docker", "PostgreSQL"].map((x) => ({ label: x, value: x, action: "skill" })), resume: AG } } } },
  "agent-multi": { screen: "AgentChat", params: { resumeId: "agt" }, resumes: [AG_JOB1], agent: { start: { messages: AG_MULTI, buttons: [], working: { field: "workExperience", section: "experience", entryId: pid(42), title: "tdc" }, resume: AG_JOB1 },
    say: { "*": { messages: [{ from: "me", agent: true, text: "I handled APIs and also built the admin dashboard" }, { from: "tdc", agent: true, text: "Added both to your tdc internship, written as resume lines.", next: "when did you work there? (e.g. 2024 to 2025)", changes: [agCard("updated", "updated tdc (2 more details)", "workExperience", pid(42), "tdc")], turn: 3 }], changes: [{}], buttons: [], turn: 3, working: { field: "workExperience", section: "experience", entryId: pid(42), title: "tdc" }, resume: AG_JOB2 } } } },
  "agent-real": { screen: "AgentChat", params: { resumeId: "pol" }, resumes: [AG_REAL], agent: { start: { messages: [AG_HELLO,
      { from: "me", agent: true, text: "fix the problems on my resume. raftar is a ride booking app in react native with firebase, and i started at tdc in march 2024" },
      { from: "tdc", agent: true, text: "Done: the two Legalsahulat entries are one now, Raftar has real lines, and your tdc internship has its start date.", next: "add a number to one Raftar line (how many students used it?)",
        changes: [agCard("merged", "merged Legalsahulat entries into one", "projects", POL.projects[0]._id, "Legalsahulat"), agCard("rewritten", "rewrote Raftar", "projects", POL.projects[2]._id, "Raftar"), agCard("updated", "updated tdc company (1 more detail)", "workExperience", POL.workExperience[0]._id, "tdc company")], turn: 4 }],
    buttons: [], working: null, resume: AG_REAL },
    undo: { messages: [{ from: "tdc", agent: true, text: "Undone. Your resume is back the way it was before that change." }], undone: 4, resume: POL } } },
  "agent-choice": { screen: "AgentChat", params: { resumeId: "agt" }, resumes: [AG], agent: { start: { messages: [AG_HELLO], buttons: [], working: null, resume: AG },
    say: { "*": { messages: [{ from: "me", agent: true, text: "I made a dashboard at tdc", input: "voice" }, { from: "tdc", agent: true, text: "Was the dashboard part of a job or internship at tdc, or your own project?" }], changes: [], turn: null, working: null, resume: AG,
      buttons: [{ label: "a job", value: "experience", action: "choice", id: "s2" }, { label: "a project", value: "projects", action: "choice", id: "s2" }] } } } },
};
const SCENES = [
  { id: "v4-role", file: "v4-01-role", title: "coach v4: step 1, the job you want (why it matters, page bar, V4 score)", height: 1200 },
  { id: "v4-role", file: "v4-01b-role-guide-open", title: "coach v4: the tip, example and common mistake (tap)", height: 1200, steps: [{ click: "show a tip, an example and the common mistake" }] },
  { id: "v4-personal", file: "v4-02-personal", title: "coach v4: personal", height: 1500 },
  { id: "v4-education", file: "v4-03-education", title: "coach v4: education", height: 1600 },
  { id: "v4-experience", file: "v4-04-experience-ai", title: "coach v4: experience with 'Improve with AI' (3 options, [X] note)", height: 2300, steps: [NOTES, { click: "improve with AI", wait: 600 }] },
  { id: "v4-activities", file: "v4-05-activities-ai", title: "coach v4: activities (a fresher's experience) with AI options", height: 2300, steps: [NOTES, { click: "improve with AI", wait: 600 }] },
  { id: "v4-volunteering", file: "v4-06-volunteering", title: "coach v4: volunteering", height: 1800 },
  { id: "v4-projects", file: "v4-07-projects-ai", title: "coach v4: projects with AI options", height: 2300, steps: [NOTES, { click: "improve with AI", wait: 600 }] },
  { id: "v4-skills", file: "v4-08-skills-chips", title: "coach v4: skills with the role's skill chips", height: 1800 },
  { id: "v4-summary", file: "v4-09-summary-ai", title: "coach v4: summary with 2 AI options", height: 2000, steps: [{ click: "write my summary with AI", wait: 600 }] },
  { id: "v4-review-quarter", file: "v4-10-review-quarter-page", title: "coach v4: Review of a ¼-page resume (score ≤35, likely rejected, breakdown)", height: 3400 },
  { id: "v4-review-strong", file: "v4-11-review-strong-fresher", title: "coach v4: Review of a strong fresher (ready to send, likely shortlisted)", height: 3400 },
  { id: "v4-awards", file: "v4-12-extra-awards", title: "coach v4: an extra section opened from Review", height: 1400 },
  { id: "sort-moved", file: "fix-01-project-at-cert-question-moved", title: "coach fix: a project told at the certificate question is saved in Projects (note + edit / move / undo), then the certificate question again", height: 1500, scroll: 4000 },
  { id: "sort-confirm", file: "fix-02-confirm-card-roman-urdu", title: "coach fix: medium confidence: \"here's what i'll add\" (save / edit / move), Roman Urdu in", height: 1400, scroll: 4000 },
  { id: "sort-unclear", file: "fix-03-unclear-buttons", title: "coach fix: unclear (\"Python\"): buttons to say where it goes", height: 1300, scroll: 4000 },
  { id: "sort-chat-skills", file: "fix-04-chat-skill-chips-grouped", title: "coach fix: skills in the chat: 14 chips grouped Technical / Tools / Soft skills, a why each, add selected, more", height: 1900, scroll: 4000, steps: [{ click: "HTML" }, { click: "Git" }] },
  { id: "sort-builder-skills", file: "fix-05-builder-skill-chips", title: "coach fix: the builder's skills step: the same grouped chips (old AI button hidden)", height: 2000 },
  { id: "sort-builder-move", file: "fix-06-builder-move-picker", title: "coach fix: an old wrong certificate in the builder: edit / move / delete; move opens the section picker", height: 1600, steps: [{ click: "move Shopify store for my cousin to another section", wait: 400 }] },
  { id: "sort-builder-move", file: "fix-07-builder-moved-to-projects", title: "coach fix: after move → a project: gone from certificates (the projects step shows it; the score updates)", height: 1600, steps: [{ click: "move Shopify store for my cousin to another section", wait: 400 }, { click: "move to a project", wait: 600 }] },
  { id: "sort-boundary", file: "fix-08-error-boundary", title: "coach fix: if a part of the chat or preview breaks: \"something went wrong. your data is safe.\" + try again", height: 900 },
  { id: "pol-chat", file: "pol-01-chat-compact-collapsed", title: "coach polish: the chat header, compact (x% complete, section dots, 'n fixes' collapsed)", height: 1100 },
  { id: "pol-chat", file: "pol-02-chat-fixes-open", title: "coach polish: the fixes open: merge, start date, make professional, capitals", height: 1100, steps: [{ click: "5 fixes", wait: 300 }] },
  { id: "pol-chat", file: "pol-03-professional-card", title: "coach polish: make this professional: the same editable card (keep / edit / try again), [X] noted", height: 1100, steps: [{ click: "5 fixes", wait: 300 }, { click: "fix: make Raftar", wait: 700 }] },
  { id: "pol-dup", file: "pol-04-duplicate-question", title: "coach polish: told twice: update / keep both / cancel", height: 1100 },
  { id: "pol-needs", file: "pol-05-needs-fix-draft", title: "coach polish: the AI down: the student's words saved as a draft marked needs fix", height: 1100 },
  { id: "pol-builder", file: "pol-06-builder-compact", title: "coach polish: the builder header, compact, fixes open", height: 1500, steps: [{ click: "5 fixes", wait: 300 }] },
  { id: "pol-education", file: "pol-07-education-cgpa-link", title: "coach polish: education: CGPA behind a small optional link", height: 1500 },
  { id: "pol-view", file: "pol-08-view-before", title: "coach polish: the resume view before the fixes: name + role, small rings, fixes row, the 5 actions", height: 1100 },
  { id: "pol-view", file: "pol-09-view-fixes-open", title: "coach polish: the resume view, fixes open", height: 1100, steps: [{ click: "5 fixes", wait: 300 }] },
  { id: "pol-view-after", file: "pol-10-view-after-merged", title: "coach polish: after merge + bullets + start date + capitals: ready to send", height: 1100 },
  { id: "v4-chat", file: "v4-13-chat-v4-score", title: "coach v4: the chat header with the V4 score, label and recruiter check", height: 1100 },

  { id: "templates-tab", file: "09-templates-tab-with-banner", title: "the template step: templates always open, 'missing (18)' tab, the banner", measure: M18, height: 1300 },
  { id: "missing-tab", file: "10-missing-tab-grouped", title: "the missing tab: grouped by section, one card per entry, 'see example' once", measure: M18, height: 1700, steps: [{ click: "see example: Design intern" }] },
  { id: "blocked-download", file: "11-download-blocked", title: "download waits: the top item named, 'see what's missing' opens the tab", measure: M18, steps: [{ click: "Save to", wait: 600 }] },
  { id: "start", file: "01-start-four-ways", title: "the four ways to start (Resume → create resume)" },
  { id: "start-track", file: "02-start-track-question", title: "before every way: \"have you done an internship or job yet?\"", steps: [{ click: "upload my cv" }] },
  { id: "upload-review", file: "03-upload-what-we-found", title: "upload my cv → here's what we found (editable, uncertain values marked)", height: 1100 },
  { id: "profile-review", file: "04-profile-what-tdc-knows", title: "build from my tdc profile → what tdc already knows, then the gap check", height: 1000 },
  { id: "chat", file: "06-build-by-chatting", title: "build it by chatting: Roman Urdu in, English lines out, cards for what was added", height: 1200, scroll: 4000 },
  { id: "gap-thin", file: "07-gap-check-blocks-the-bug", title: "the bug: 100% on the old score, thin content → the gap check blocks and explains", measure: THIN, height: 1300 },
  { id: "gap-pass", file: "08-gap-check-passes", title: "a fresher with no work experience: every minimum + a full page → 100%, continue unlocked", measure: STRONG },
  { id: "coach-start", file: "coach-1-start", title: "coach v3: start (header, next best fix, role chips)" },
  { id: "coach-mid", file: "coach-2-mid-chat", title: "coach v3: mid-chat (question 4 of ~8, continue banner, e.g. in grey)", scroll: 4000 },
  { id: "coach-tips", file: "coach-3-tip-sheet", title: "coach v3: see all tips (bottom sheet)", steps: [{ click: "see all 4 tips", wait: 600 }] },
  { id: "coach-bullet", file: "coach-4-bullet-preview", title: "coach v3: bullet preview (keep / edit / try again)", scroll: 4000 },
  { id: "coach-finish", file: "coach-5-finish", title: "coach v3: finish screen (before → after, added, still worth doing)" },
  { id: "input-mid", file: "input-1-idle", title: "coach input: idle (one rounded bar, mic + language chip inside, grey send)", scroll: 4000 },
  { id: "input-mid", file: "input-2-typing-multiline", title: "coach input: typing, 4 lines (the bar grows, yellow send)", scroll: 4000, steps: [{ type: ["your answer", "I built a website for my university's admission office.\nStudents fill the form online instead of standing in line.\nI made the pages in HTML and CSS and the form in JavaScript.\nAbout 300 students used it in the first week."], wait: 500 }] },
  { id: "input-mid", file: "input-3-recording", title: "coach input: recording (red dot, timer, level, tap to stop)", scroll: 4000, steps: [{ click: "answer by talking", wait: 3300 }] },
  { id: "input-mid", file: "input-4-language-chip", title: "coach input: the voice language chip (English / اردو / سنڌي)", scroll: 4000, steps: [{ click: "voice language", wait: 400 }] },
  { id: "input-mid", file: "input-5-urdu-result-rtl", title: "coach input: Urdu chosen, the words in the box, right-aligned (not sent)", scroll: 4000, steps: [{ click: "voice language", wait: 300 }, { click: "speak in Urdu", wait: 300 }, { click: "answer by talking", wait: 1500 }, { click: "stop recording", wait: 900 }] },
  { id: "input-denied", file: "input-6-mic-not-allowed", title: "coach input: mic not allowed (one line + open settings)", scroll: 4000, steps: [{ click: "answer by talking", wait: 500 }] },
  // feat/coach-agent: the agent chat
  { id: "agent-start", file: "agent-1-start-preview-chips", title: "coach agent: the greeting, the live preview (page + score) and the 5 chips; no step", height: 1100 },
  { id: "agent-multi", file: "agent-2-multi-message-entry", title: "coach agent: one job told across messages: added tdc, updated tdc (1 more detail), then (2 more details); 'working on: tdc'", height: 1500, steps: [{ type: ["your answer", "I handled APIs and also built the admin dashboard"] }, { click: "send", wait: 700 }] },
  { id: "agent-real", file: "agent-3-changes-card", title: "coach agent: the changes card (merged, rewrote, updated) with Undo and Edit", height: 1300 },
  { id: "agent-real", file: "agent-4-undo", title: "coach agent: after Undo: the card says undone, the resume is back", height: 1300, steps: [{ click: "undo these changes", wait: 700 }] },
  { id: "agent-choice", file: "agent-5-job-or-project-buttons", title: "coach agent: 'I made a dashboard at tdc' (spoken): a job or a project? two buttons, nothing saved yet", height: 1100, steps: [{ type: ["your answer", "I made a dashboard at tdc"] }, { click: "send", wait: 700 }] },
  { id: "agent-multi", file: "agent-6-live-preview-open", title: "coach agent: the live preview opened: the page with the new job", height: 1300, steps: [{ type: ["your answer", "I handled APIs and also built the admin dashboard"] }, { click: "send", wait: 700 }, { click: "see your resume", wait: 1500 }] },
  { id: "agent-start", file: "agent-7-skill-chips", title: "coach agent: 'suggest skills': tap the ones you have (no AI on the tap)", height: 1100, steps: [{ click: "answer: suggest skills", wait: 700 }] },
];
module.exports = { M18, SCENES, BROWSER, THIN, STRONG, UPLOADED, PROFILE, FRESH, CHAT };
