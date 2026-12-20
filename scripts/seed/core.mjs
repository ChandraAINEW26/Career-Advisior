// Core reference data: skills, companies, users, profiles, preferences, roadmaps, jobs.
import bcrypt from 'bcryptjs';
import { rnd, rint, pick, sample, pad, at, initials, slug } from './lib.mjs';

export const DEMO_PASSWORD = 'Demo@1234';

// ---------- Skills ----------
const SK = {
  Language: ['Python', 'Java', 'JavaScript', 'TypeScript', 'C++', 'C', 'Go', 'SQL', 'Kotlin', 'Swift', 'R'],
  Frontend: ['React', 'Angular', 'Vue.js', 'HTML', 'CSS', 'Tailwind CSS', 'Redux', 'Next.js'],
  Backend: ['Node.js', 'Express', 'Spring Boot', 'Django', 'Flask', 'REST APIs', 'GraphQL', 'Microservices'],
  Data: ['MongoDB', 'PostgreSQL', 'MySQL', 'Redis', 'Pandas', 'NumPy', 'Machine Learning', 'Deep Learning', 'TensorFlow', 'PyTorch', 'Data Visualization', 'Tableau', 'Power BI', 'Excel', 'Statistics', 'NLP'],
  'Cloud & DevOps': ['AWS', 'Azure', 'GCP', 'Docker', 'Kubernetes', 'CI/CD', 'Git', 'Linux', 'Terraform', 'Jenkins'],
  'Core CS': ['Data Structures', 'Algorithms', 'Operating Systems', 'DBMS', 'Computer Networks', 'OOP', 'System Design', 'Problem Solving'],
  Design: ['Figma', 'User Research', 'Wireframing', 'Prototyping', 'Adobe XD', 'Design Thinking', 'Interaction Design', 'UX Writing'],
  Product: ['Product Management', 'Product Analytics', 'Agile', 'Scrum', 'Roadmapping', 'Stakeholder Management', 'A/B Testing', 'Growth Strategy', 'Jira', 'Go-to-Market'],
  Testing: ['Testing', 'Selenium', 'JUnit', 'Cypress', 'Test Automation'],
  Mobile: ['Android', 'Flutter', 'React Native'],
  Security: ['Cybersecurity', 'Network Security'],
  'Soft Skills': ['Communication', 'Leadership', 'Teamwork'],
};
export const skills = [];
for (const [category, names] of Object.entries(SK)) {
  for (const name of names) {
    skills.push({
      id: `sk_${pad(skills.length + 1)}`,
      name,
      category,
      aliases: name === 'JavaScript' ? ['JS', 'ECMAScript'] : name === 'Node.js' ? ['NodeJS', 'Node'] : name === 'PostgreSQL' ? ['Postgres'] : name === 'Machine Learning' ? ['ML'] : name === 'Kubernetes' ? ['K8s'] : name === 'REST APIs' ? ['REST', 'RESTful'] : name === 'Data Structures' ? ['DSA'] : name === 'CI/CD' ? ['CICD'] : [],
      demand: 50 + rint(0, 50),
    });
  }
}

// ---------- Companies ----------
const CO = [
  ['Delta Capita', 'FinTech', 'London', 'United Kingdom', 4.1, 1200, '1001-5000'],
  ['Revolut', 'FinTech', 'London', 'United Kingdom', 4.1, 3900, '5001-10000'],
  ['Tata Consultancy Services', 'IT Services', 'Mumbai', 'India', 4.0, 28400, '10000+'],
  ['Quest Global', 'Engineering Services', 'Bengaluru', 'India', 4.1, 2400, '10000+'],
  ['Triangulum', 'Product Design', 'Bengaluru', 'India', 4.3, 310, '51-200'],
  ['People Media Factory', 'Digital Media', 'Hyderabad', 'India', 4.0, 180, '201-500'],
  ['AdvertisingMarketplace (AMP)', 'AdTech', 'Remote', 'India', 3.9, 240, '201-500'],
  ['Resilience', 'Biotech', 'Bengaluru', 'India', 4.2, 540, '501-1000'],
  ['Safenfit', 'HealthTech', 'Hyderabad', 'India', 3.8, 95, '51-200'],
  ['Cloud Kitchen', 'FoodTech', 'Bengaluru', 'India', 3.9, 410, '201-500'],
  ['FoodFit', 'FoodTech', 'Hyderabad', 'India', 4.0, 220, '51-200'],
  ['Infosys', 'IT Services', 'Bengaluru', 'India', 4.1, 41200, '10000+'],
  ['Capgemini', 'IT Services', 'Paris', 'France', 3.9, 22100, '10000+'],
  ['Microsoft', 'Software', 'Hyderabad', 'India', 4.4, 9800, '10000+'],
  ['Google', 'Software', 'Bengaluru', 'India', 4.5, 8300, '10000+'],
  ['Adobe', 'Software', 'Noida', 'India', 4.3, 3100, '10000+'],
  ['Wipro', 'IT Services', 'Bengaluru', 'India', 3.8, 33000, '10000+'],
  ['Accenture', 'Consulting', 'Pune', 'India', 4.0, 45000, '10000+'],
  ['Amazon', 'E-commerce', 'Hyderabad', 'India', 4.1, 38000, '10000+'],
  ['Flipkart', 'E-commerce', 'Bengaluru', 'India', 4.0, 9600, '10000+'],
  ['Zoho', 'Software', 'Chennai', 'India', 4.3, 7200, '10000+'],
  ['Freshworks', 'SaaS', 'Chennai', 'India', 4.1, 2600, '1001-5000'],
  ['Swiggy', 'FoodTech', 'Bengaluru', 'India', 3.9, 6400, '5001-10000'],
  ['Razorpay', 'FinTech', 'Bengaluru', 'India', 4.0, 1700, '1001-5000'],
  ['Atlassian', 'Software', 'Sydney', 'Australia', 4.4, 2100, '5001-10000'],
  ['SAP', 'Enterprise Software', 'Berlin', 'Germany', 4.2, 5400, '10000+'],
  ['Oracle', 'Enterprise Software', 'Hyderabad', 'India', 3.9, 8800, '10000+'],
  ['Deloitte', 'Consulting', 'Hyderabad', 'India', 4.0, 21000, '10000+'],
  ['Cognizant', 'IT Services', 'Chennai', 'India', 3.9, 30500, '10000+'],
  ['Meesho', 'E-commerce', 'Bengaluru', 'India', 4.0, 1900, '1001-5000'],
];
const palette = ['#6C47EA', '#0A66C2', '#E11D48', '#059669', '#D97706', '#0EA5E9', '#7C3AED', '#DB2777', '#0F766E', '#4338CA', '#EA580C', '#2563EB'];
export const companies = CO.map(([name, industry, hqCity, hqCountry, rating, reviews, size], i) => ({
  id: `co_${pad(i + 1)}`,
  name,
  industry,
  hqCity,
  hqCountry,
  rating,
  reviews,
  size,
  website: `https://www.${slug(name).replace(/-+/g, '')}.example.com`,
  logoColor: palette[i % palette.length],
  logoText: initials(name.replace(/[()]/g, '')),
  about: `${name} is a ${industry.toLowerCase()} organisation headquartered in ${hqCity}, ${hqCountry}, hiring early-career talent across engineering, data and product.`,
}));

// ---------- Users ----------
const hash = bcrypt.hashSync(DEMO_PASSWORD, 10);
const STUDENTS = [
  ['u_001', 'Arjun Reddy', 'arjun.reddy@example.com'],
  ['u_002', 'Divya Sharma', 'divya.sharma@example.com'],
  ['u_003', 'Rahul Mehta', 'rahul.mehta@example.com'],
  ['u_004', 'Neha Patel', 'neha.patel@example.com'],
  ['u_005', 'Vishal Kumar', 'vishal.kumar@example.com'],
  ['u_006', 'Ananya Iyer', 'ananya.iyer@example.com'],
  ['u_007', 'Karthik Nair', 'karthik.nair@example.com'],
  ['u_008', 'Priya Singh', 'priya.singh@example.com'],
  ['u_009', 'Siddharth Rao', 'siddharth.rao@example.com'],
  ['u_010', 'Meera Joshi', 'meera.joshi@example.com'],
];
export const users = [
  ...STUDENTS.map(([id, name, email], i) => ({
    id, email, name, role: 'student', passwordHash: hash, status: 'active', avatarColor: palette[i % palette.length],
    mentorStatus: 'none', createdAt: at(-120 - i * 3), lastLoginAt: at(-i), emailVerified: true,
  })),
  { id: 'u_011', email: 'admin@careeraccelerator.example.com', name: 'Dr. Lakshmi Prasad', role: 'college_admin', passwordHash: hash, status: 'active', avatarColor: '#0F766E', mentorStatus: 'none', createdAt: at(-200), lastLoginAt: at(-2), emailVerified: true },
  { id: 'u_012', email: 'tpo@careeraccelerator.example.com', name: 'Suresh Varma', role: 'placement_officer', passwordHash: hash, status: 'active', avatarColor: '#D97706', mentorStatus: 'none', createdAt: at(-200), lastLoginAt: at(-3), emailVerified: true },
  { id: 'u_013', email: 'recruiter@careeraccelerator.example.com', name: 'Ritu Malhotra', role: 'recruiter', passwordHash: hash, status: 'active', avatarColor: '#DB2777', mentorStatus: 'none', createdAt: at(-150), lastLoginAt: at(-1), emailVerified: true },
];
users[0].mentorStatus = 'none';

// ---------- Student profiles ----------
const COLLEGES = ['JNTU Hyderabad', 'IIIT Hyderabad', 'VIT Vellore', 'NIT Warangal', 'BITS Hyderabad', 'Anna University', 'SRM Chennai', 'Osmania University', 'Manipal Institute of Technology', 'PES University'];
const BRANCHES = ['Computer Science (CSE)', 'Information Technology', 'Electronics & Communication', 'Computer Science (AI & ML)', 'Computer Science (CSE)', 'Information Technology', 'Computer Science (CSE)', 'Data Science', 'Computer Science (CSE)', 'Design & Computing'];
const TARGETS = ['Software Engineer', 'Product Designer (UX)', 'Frontend Developer', 'UI/UX Designer', 'Software Engineer', 'Data Analyst', 'Backend Developer', 'Data Scientist', 'DevOps Engineer', 'Product Manager'];
const CITIES = ['Hyderabad', 'Hyderabad', 'Bengaluru', 'Ahmedabad', 'Delhi', 'Chennai', 'Kochi', 'Pune', 'Hyderabad', 'Mumbai'];
const SKILLSETS = [
  { Python: 4, Java: 4, 'Data Structures': 4, Algorithms: 3, SQL: 3, React: 3, JavaScript: 3, HTML: 4, CSS: 3, Git: 3, OOP: 4, DBMS: 3, 'Operating Systems': 3, 'Node.js': 2, 'Problem Solving': 4, Communication: 3, MySQL: 3 },
  { Figma: 4, 'User Research': 3, Wireframing: 4, Prototyping: 4, 'Design Thinking': 4, 'Adobe XD': 3, HTML: 3, CSS: 3, Communication: 4 },
  { JavaScript: 4, React: 4, TypeScript: 3, HTML: 5, CSS: 4, 'Tailwind CSS': 3, Redux: 3, Git: 3, 'REST APIs': 3 },
  { Figma: 5, 'Interaction Design': 4, 'User Research': 4, Prototyping: 4, 'UX Writing': 3, 'Design Thinking': 4, HTML: 3 },
  { Java: 4, 'Spring Boot': 3, SQL: 4, 'Data Structures': 4, Algorithms: 4, Git: 3, MySQL: 4, OOP: 4 },
  { Python: 4, SQL: 4, Excel: 4, Pandas: 4, 'Data Visualization': 4, Tableau: 3, Statistics: 3, 'Power BI': 3 },
  { 'Node.js': 4, Express: 4, MongoDB: 3, JavaScript: 4, 'REST APIs': 4, PostgreSQL: 3, Docker: 2, Git: 3 },
  { Python: 5, 'Machine Learning': 4, NumPy: 4, Pandas: 4, TensorFlow: 3, Statistics: 4, SQL: 3, 'Deep Learning': 3 },
  { Linux: 4, Docker: 3, AWS: 3, 'CI/CD': 3, Git: 4, Jenkins: 2, Python: 3, Terraform: 2 },
  { 'Product Management': 3, Agile: 4, 'Product Analytics': 3, Communication: 5, 'Stakeholder Management': 3, Jira: 3, Roadmapping: 3, 'A/B Testing': 2 },
];
export const studentProfiles = STUDENTS.map(([userId, name, email], i) => {
  const first = name.split(' ')[0].toLowerCase();
  const sk = Object.entries(SKILLSETS[i]).map(([n, level]) => ({ name: n, level }));
  const isArjun = i === 0;
  return {
    id: `sp_${pad(i + 1)}`,
    userId,
    fullName: name,
    headline: isArjun ? 'Final-year B.Tech CSE student | Aspiring Software Engineer' : `Final-year ${BRANCHES[i].split(' (')[0]} student | Aspiring ${TARGETS[i]}`,
    persona: isArjun ? 'The Career Explorer' : pick(['The First-Time Job Seeker', 'The Career Switcher', 'The Skill Builder', 'The Global Job Seeker']),
    degree: 'B.Tech',
    branch: BRANCHES[i],
    college: COLLEGES[i],
    graduationYear: 2026 + (i % 2 === 1 && i > 4 ? 1 : 0),
    cgpa: isArjun ? 8.2 : +(7 + rnd() * 2.3).toFixed(1),
    age: isArjun ? 22 : 21 + (i % 3),
    location: CITIES[i] + ', India',
    phone: `+91 98${pad(rint(0, 99999999), 8)}`,
    email,
    linkedin: `linkedin.com/in/${first}${name.split(' ')[1].toLowerCase()}`,
    github: `github.com/${first}-${name.split(' ')[1].toLowerCase()}`,
    portfolio: `${first}.dev`,
    about: isArjun
      ? 'Arjun is a final-year engineering student preparing to graduate. He has academic knowledge, a few projects, and basic programming skills but is unsure how to translate his education into a successful career.'
      : `${name} is a final-year student building job-ready skills for a ${TARGETS[i]} role.`,
    quote: isArjun ? "I know I have the skills to start my career, but I don't know which jobs to apply for, how to prepare, or what companies expect from me." : '',
    experienceLevel: '0 – 1 Year Experience',
    targetRole: TARGETS[i],
    skills: sk,
    education: [{ id: 'ed1', degree: `B.Tech – ${BRANCHES[i]}`, institution: COLLEGES[i], startYear: 2022, endYear: 2026, grade: `CGPA ${isArjun ? 8.2 : 8.0}` }, { id: 'ed2', degree: 'Intermediate (MPC)', institution: 'Narayana Junior College', startYear: 2020, endYear: 2022, grade: '94%' }],
    projects: isArjun
      ? [
          { id: 'pr1', name: 'CampusConnect – Student Event Portal', description: 'Full-stack web app for discovering and registering for campus events; 1,200+ student users.', tech: ['React', 'Node.js', 'MySQL'], link: 'github.com/arjun-reddy/campusconnect' },
          { id: 'pr2', name: 'SmartAttend – Face Recognition Attendance', description: 'Python + OpenCV system that marks attendance with 94% accuracy, reducing manual effort by 80%.', tech: ['Python', 'OpenCV'], link: 'github.com/arjun-reddy/smartattend' },
          { id: 'pr3', name: 'Expense Tracker API', description: 'REST API with JWT auth and analytics endpoints built with Spring Boot.', tech: ['Java', 'Spring Boot', 'SQL'], link: 'github.com/arjun-reddy/expense-api' },
        ]
      : [{ id: 'pr1', name: `${TARGETS[i]} Capstone Project`, description: 'Capstone project demonstrating end-to-end delivery.', tech: Object.keys(SKILLSETS[i]).slice(0, 3), link: '' }],
    internships: isArjun ? [{ id: 'in1', role: 'Software Engineering Intern', company: 'Quest Global', startDate: 'May 2025', endDate: 'Jul 2025', description: 'Built internal dashboards in React; improved page load time by 35%.' }] : [],
    certifications: isArjun ? [{ id: 'ce1', name: 'AWS Cloud Practitioner (in progress)', issuer: 'Amazon Web Services', year: 2026 }, { id: 'ce2', name: 'Python for Everybody', issuer: 'Coursera', year: 2024 }] : [],
    languages: [{ name: 'English', level: 'Professional' }, { name: 'Telugu', level: 'Native' }, { name: 'Hindi', level: 'Conversational' }],
    careerReadiness: isArjun
      ? { 'Programming fundamentals': 75, 'Academic projects': 70, 'Resume readiness': 45, 'Interview confidence': 35, 'Professional networking': 30, 'Industry exposure': 25 }
      : { 'Programming fundamentals': rint(50, 85), 'Academic projects': rint(40, 80), 'Resume readiness': rint(30, 80), 'Interview confidence': rint(20, 70), 'Professional networking': rint(20, 60), 'Industry exposure': rint(15, 60) },
    profileCompletion: isArjun ? 85 : rint(55, 95),
    weeklyApplyLimit: 20,
    careerAssessmentDone: false,
    updatedAt: at(-2),
  };
});

// ---------- Career preferences ----------
export const careerPreferences = STUDENTS.map(([userId], i) => ({
  id: `cp_${pad(i + 1)}`,
  userId,
  locations: i === 0 ? ['Bengaluru', 'Hyderabad', 'Chennai'] : [CITIES[i], 'Bengaluru'],
  roles: i === 0 ? ['Software Engineer', 'Backend Developer', 'Full Stack Developer'] : [TARGETS[i]],
  salaryMin: i === 0 ? 1200000 : 800000 + i * 100000,
  salaryMax: i === 0 ? 3000000 : 1800000 + i * 100000,
  jobTypes: ['Full-time'],
  workModes: ['Hybrid', 'On-site', 'Remote'],
  experienceLevel: 'Fresher',
  industries: ['Software', 'FinTech', 'SaaS'],
  openToAbroad: i % 3 === 0,
  autoApply: { enabled: i === 0, weeklyLimit: 20, minMatchScore: 85 },
  updatedAt: at(-5),
}));

// ---------- Career roadmaps ----------
const RM = [
  ['Software Engineer', ['Data Structures', 'Algorithms', 'OOP', 'System Design', 'Git', 'SQL', 'REST APIs', 'Docker', 'Testing', 'Problem Solving'], '₹6–18 LPA'],
  ['Frontend Developer', ['JavaScript', 'TypeScript', 'React', 'HTML', 'CSS', 'Redux', 'Testing', 'Git', 'REST APIs', 'Tailwind CSS'], '₹5–16 LPA'],
  ['Backend Developer', ['Node.js', 'Java', 'Spring Boot', 'SQL', 'PostgreSQL', 'REST APIs', 'Docker', 'System Design', 'Redis', 'Microservices'], '₹6–18 LPA'],
  ['Full Stack Developer', ['JavaScript', 'React', 'Node.js', 'SQL', 'MongoDB', 'REST APIs', 'Git', 'Docker', 'TypeScript', 'CI/CD'], '₹6–20 LPA'],
  ['Data Analyst', ['SQL', 'Excel', 'Python', 'Pandas', 'Data Visualization', 'Tableau', 'Power BI', 'Statistics', 'Communication'], '₹4–12 LPA'],
  ['Data Scientist', ['Python', 'Machine Learning', 'Statistics', 'Pandas', 'NumPy', 'SQL', 'Deep Learning', 'TensorFlow', 'NLP'], '₹8–24 LPA'],
  ['DevOps Engineer', ['Linux', 'Docker', 'Kubernetes', 'AWS', 'CI/CD', 'Terraform', 'Jenkins', 'Git', 'Python'], '₹6–20 LPA'],
  ['UI/UX Designer', ['Figma', 'User Research', 'Wireframing', 'Prototyping', 'Design Thinking', 'Interaction Design', 'Adobe XD', 'UX Writing'], '₹4–14 LPA'],
  ['Product Designer (UX)', ['Figma', 'Interaction Design', 'User Research', 'Prototyping', 'Design Thinking', 'Product Analytics', 'Communication'], '₹6–18 LPA'],
  ['Product Manager', ['Product Management', 'Roadmapping', 'Agile', 'Product Analytics', 'A/B Testing', 'Stakeholder Management', 'Communication', 'Go-to-Market', 'Jira'], '₹10–30 LPA'],
  ['QA Engineer', ['Testing', 'Selenium', 'Test Automation', 'JUnit', 'Cypress', 'SQL', 'Agile', 'Jira'], '₹4–12 LPA'],
  ['Cloud Engineer', ['AWS', 'Azure', 'Linux', 'Docker', 'Terraform', 'Computer Networks', 'Python', 'CI/CD'], '₹6–20 LPA'],
];
export const careerRoadmaps = RM.map(([role, req, salary], i) => ({
  id: `rm_${pad(i + 1)}`,
  role,
  description: `A structured path from fresher to a job-ready ${role}.`,
  avgSalary: salary,
  requiredSkills: req.map((name, j) => ({ name, importance: j < 4 ? 'high' : j < 7 ? 'medium' : 'low' })),
  stages: [
    { title: 'Foundation', duration: '0–2 months', skills: req.slice(0, 3), milestones: ['Complete fundamentals course', 'Solve 50 practice problems / exercises'] },
    { title: 'Build', duration: '2–4 months', skills: req.slice(3, 6), milestones: ['Ship 2 portfolio projects', 'Publish code on GitHub'] },
    { title: 'Specialise', duration: '4–5 months', skills: req.slice(6), milestones: ['Earn one industry certification', 'Contribute to an open-source / team project'] },
    { title: 'Get hired', duration: '5–6 months', skills: ['Communication', 'Problem Solving'], milestones: ['ATS-optimised resume ≥ 85', '10 mock interviews', 'Apply to 40+ targeted roles'] },
  ],
}));

// ---------- Jobs ----------
const FAMILIES = [
  { role: 'Software Engineer', titles: ['Software Engineer', 'Associate Software Engineer', 'Software Developer', 'Graduate Software Engineer'], skills: ['Java', 'Python', 'Data Structures', 'Algorithms', 'SQL', 'Spring Boot', 'REST APIs', 'Git', 'OOP', 'Microservices'], cat: 'Engineering' },
  { role: 'Frontend Developer', titles: ['Frontend Developer', 'React Developer', 'UI Engineer'], skills: ['JavaScript', 'React', 'TypeScript', 'HTML', 'CSS', 'Redux', 'Tailwind CSS', 'REST APIs', 'Git'], cat: 'Engineering' },
  { role: 'Backend Developer', titles: ['Backend Developer', 'Node.js Developer', 'Java Backend Engineer'], skills: ['Node.js', 'Express', 'Java', 'Spring Boot', 'PostgreSQL', 'MongoDB', 'REST APIs', 'Docker', 'Redis'], cat: 'Engineering' },
  { role: 'Full Stack Developer', titles: ['Full Stack Developer', 'Full Stack Engineer'], skills: ['React', 'Node.js', 'JavaScript', 'SQL', 'MongoDB', 'REST APIs', 'Git', 'Docker', 'TypeScript'], cat: 'Engineering' },
  { role: 'Data Analyst', titles: ['Data Analyst', 'Business Data Analyst', 'Junior Data Analyst'], skills: ['SQL', 'Excel', 'Python', 'Pandas', 'Tableau', 'Power BI', 'Data Visualization', 'Statistics'], cat: 'Data' },
  { role: 'Data Scientist', titles: ['Data Scientist', 'Machine Learning Engineer', 'Associate Data Scientist'], skills: ['Python', 'Machine Learning', 'Statistics', 'TensorFlow', 'NumPy', 'Pandas', 'SQL', 'Deep Learning', 'NLP'], cat: 'Data' },
  { role: 'DevOps Engineer', titles: ['DevOps Engineer', 'Cloud Engineer', 'Site Reliability Engineer'], skills: ['Linux', 'Docker', 'Kubernetes', 'AWS', 'CI/CD', 'Terraform', 'Jenkins', 'Python', 'Git'], cat: 'Infrastructure' },
  { role: 'UI/UX Designer', titles: ['UI/UX Designer', 'Lead UX/UI Designer', 'Product Designer (UX)', 'Interaction Designer'], skills: ['Figma', 'User Research', 'Wireframing', 'Prototyping', 'Design Thinking', 'Adobe XD', 'Interaction Design'], cat: 'Design' },
  { role: 'Product Manager', titles: ['Associate Product Manager', 'Product Manager', 'Product Analyst'], skills: ['Product Management', 'Roadmapping', 'Agile', 'Product Analytics', 'A/B Testing', 'Stakeholder Management', 'Jira'], cat: 'Product' },
  { role: 'QA Engineer', titles: ['QA Engineer', 'Test Automation Engineer', 'Software Development Engineer in Test'], skills: ['Testing', 'Selenium', 'Test Automation', 'JUnit', 'Cypress', 'SQL', 'Agile'], cat: 'Engineering' },
  { role: 'Mobile Developer', titles: ['Android Developer', 'Flutter Developer', 'React Native Developer'], skills: ['Android', 'Kotlin', 'Flutter', 'React Native', 'REST APIs', 'Git'], cat: 'Engineering' },
];
const INDIA_CITIES = ['Bengaluru', 'Hyderabad', 'Chennai', 'Pune', 'Mumbai', 'Delhi NCR', 'Noida', 'Kolkata'];
const ABROAD = [
  ['London', 'United Kingdom', 'GBP', 42000, 62000, 105],
  ['Berlin', 'Germany', 'EUR', 48000, 66000, 90],
  ['Toronto', 'Canada', 'CAD', 68000, 92000, 62],
  ['Singapore', 'Singapore', 'SGD', 56000, 78000, 62],
  ['Dubai', 'United Arab Emirates', 'AED', 180000, 260000, 23],
  ['Amsterdam', 'Netherlands', 'EUR', 46000, 64000, 90],
  ['Sydney', 'Australia', 'AUD', 70000, 96000, 55],
  ['New York', 'United States', 'USD', 85000, 120000, 83],
  ['Dublin', 'Ireland', 'EUR', 44000, 62000, 90],
];
const MODES = ['On-site', 'Hybrid', 'Remote'];
export const jobs = [];
const mncAbroad = ['co_001', 'co_002', 'co_013', 'co_014', 'co_015', 'co_016', 'co_018', 'co_019', 'co_025', 'co_026', 'co_028'];
for (let i = 0; i < 150; i++) {
  const fam = FAMILIES[i % FAMILIES.length];
  const abroad = i % 15 < 4; // ~27% abroad
  const abroadId = pick(mncAbroad);
  const company = abroad ? companies.find((c) => c.id === abroadId) : pick(companies);
  const title = pick(fam.titles);
  const mode = pick(MODES);
  const skillsReq = sample(fam.skills, rint(5, Math.min(7, fam.skills.length)));
  let location, salary;
  if (abroad) {
    const [city, country, cur, lo, hi, inr] = pick(ABROAD);
    location = { city, country, region: 'Abroad' };
    const jitter = rint(0, 8) * 1000;
    salary = { min: lo + jitter, max: hi + jitter, currency: cur, period: 'year', inrMin: Math.round(((lo + jitter) * inr) / 1000) * 1000, inrMax: Math.round(((hi + jitter) * inr) / 1000) * 1000 };
  } else {
    const city = mode === 'Remote' && rnd() > 0.5 ? 'Remote' : pick(INDIA_CITIES);
    location = { city, country: 'India', region: 'India' };
    const base = fam.role === 'Product Manager' ? 1400000 : fam.role === 'Data Scientist' ? 1200000 : 700000;
    const lo = base + rint(0, 10) * 100000;
    salary = { min: lo, max: lo + rint(4, 12) * 100000, currency: 'INR', period: 'year' };
  }
  const posted = -rint(0, 25);
  jobs.push({
    id: `job_${pad(i + 1)}`,
    title,
    role: fam.role,
    category: fam.cat,
    companyId: company.id,
    location,
    workMode: mode,
    type: i % 11 === 0 ? 'Internship' : i % 13 === 0 ? 'Contract' : 'Full-time',
    experience: i % 11 === 0 ? 'Intern' : i % 9 === 0 ? '1–3 years' : 'Fresher',
    salary,
    skills: skillsReq,
    summary: `${company.name} is hiring a ${title} to build and ship high-impact features with a collaborative, ${mode.toLowerCase()} team.`,
    description: `As a ${title} at ${company.name}, you will work with senior engineers and designers to deliver reliable, user-centred products. You will use ${skillsReq.slice(0, 3).join(', ')} daily, take ownership of well-scoped problems and grow with structured mentoring.`,
    responsibilities: [
      `Design, build and ship features using ${skillsReq[0]} and ${skillsReq[1]}`,
      'Collaborate with cross-functional teams in an agile environment',
      'Write clean, tested and well-documented work products',
      'Participate in code / design reviews and learn from senior colleagues',
      'Analyse feedback and metrics to continuously improve outcomes',
    ],
    requirements: [
      `Bachelor's degree in Computer Science, IT or a related field (2025–2026 graduates welcome)`,
      `Working knowledge of ${skillsReq.slice(0, 4).join(', ')}`,
      'Strong problem-solving and communication skills',
      'Projects, internships or open-source contributions are a plus',
    ],
    benefits: ['Health insurance', 'Learning budget', 'Flexible hours', 'Mentorship programme'],
    postedAt: at(posted, 9),
    deadline: at(rint(7, 40), 18),
    openings: rint(1, 12),
    applicants: rint(20, 900),
    status: 'open',
  });
}

export const jobsMeta = { FAMILIES };
