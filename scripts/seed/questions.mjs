// 100 interview questions: 25 HR, 45 technical, 30 role-based.
// Each tuple: [question, keywords (comma separated), sample answer]
import { pad } from './lib.mjs';

const HR = [
  ['Tell me about yourself.', 'background,education,projects,skills,goal,passionate', "I'm a final-year B.Tech CSE student who enjoys turning ideas into working software. I built CampusConnect, a React and Node.js event portal used by 1,200 students, and interned at Quest Global where I cut a dashboard's load time by 35%. I'm now looking for a software engineering role where I can keep learning and ship real impact."],
  ['What are your key strengths?', 'strength,problem solving,learn,example,team,consistent', 'My strongest trait is structured problem solving: I break a problem into small parts and test each. For example, during my internship I traced a slow page to redundant API calls and fixed it. I also learn quickly and communicate clearly with teammates.'],
  ['What is your biggest weakness?', 'weakness,improving,feedback,steps,aware,progress', 'I used to over-polish before sharing work, which slowed feedback. I now share early drafts, set time-boxes for tasks and ask for review sooner, which has made me faster and my work better.'],
  ['Why are you interested in this role?', 'interest,skills match,growth,company,learn,contribute', 'The role matches my skills in building web applications and lets me work on real products at scale. I want a team where I can learn from senior engineers while contributing from day one.'],
  ['Where do you see yourself in three years?', 'growth,goal,skills,responsibility,contribute,mentor', 'In three years I see myself as a confident engineer owning features end-to-end, mentoring newer joiners and having deepened my expertise in system design and cloud technologies.'],
  ['Describe a challenge you faced and how you handled it.', 'situation,task,action,result,learned,challenge', 'In my final-year project our face-recognition accuracy was only 70%. I researched better preprocessing, collected more varied data and tuned the model, raising accuracy to 94%. I learned to measure first and iterate systematically.'],
  ['How do you handle tight deadlines?', 'prioritise,plan,communicate,focus,scope,deadline', 'I prioritise by impact, break the work into milestones, communicate early if scope needs trimming and avoid multitasking. This helped me deliver our college hackathon prototype in 36 hours.'],
  ['Tell me about a time you worked in a team.', 'team,role,collaboration,communication,result,conflict', 'In a four-member project team I owned the backend. We held short daily syncs, split tasks on a board and reviewed each other\'s code, delivering the project a week early.'],
  ['How do you handle disagreement with a teammate?', 'listen,respect,data,compromise,goal,communicate', 'I listen first to understand their reasoning, then share mine with data or examples. If we still differ I suggest a small experiment or ask a mentor, keeping the team goal central.'],
  ['Why should we hire you?', 'skills,value,eager,fit,contribute,learn', 'I combine solid fundamentals, hands-on project and internship experience, and a strong drive to learn. I will ramp up quickly, take ownership and bring a positive team attitude.'],
  ['What motivates you at work?', 'motivation,impact,learning,users,challenge,growth', 'I am motivated by building things people actually use, solving challenging problems and continuously learning. Seeing students use CampusConnect every day kept me going.'],
  ['Tell me about a failure and what you learned.', 'failure,ownership,learned,improved,action,reflection', 'I once missed a project milestone because I underestimated integration work. I took ownership, informed the team, and since then I add buffers and integrate early. We have not missed a deadline since.'],
  ['Describe a time you showed leadership.', 'leadership,initiative,guide,decision,team,outcome', 'I led our hackathon team by dividing the work by strengths, setting checkpoints and unblocking teammates. We finished in the top 5 of 120 teams.'],
  ['How do you respond to criticism?', 'feedback,listen,improve,professional,action,growth', 'I treat feedback as a free lesson. I listen without defending, clarify specifics and act on them. After a code review pointed out weak naming, I adopted a naming checklist.'],
  ['Why do you want to work for our company?', 'research,values,product,culture,growth,contribute', 'I admire your products and engineering culture, especially your focus on quality and learning. I researched your recent launches and believe my skills can contribute while I grow.'],
  ['What are your salary expectations?', 'research,range,flexible,market,value,growth', 'Based on my research of market rates for freshers with my skills, I expect a range aligned with the role, but I am flexible and more interested in learning and growth opportunities.'],
  ['Are you willing to relocate?', 'flexible,relocate,open,commitment,logistics', 'Yes, I am open to relocation. I am excited to move to where the work and learning opportunities are, and can start as per the company timeline.'],
  ['How do you learn new technologies quickly?', 'learning,documentation,practice,project,mentor,approach', 'I start with official documentation, build a small project to apply it and ask for feedback. I picked up React in three weeks by building a portfolio app.'],
  ['How do you prioritise multiple tasks?', 'prioritise,urgent,important,plan,communicate,tools', 'I list tasks, rank them by urgency and impact, estimate effort, and communicate trade-offs to stakeholders. I use a simple Kanban board to stay organised.'],
  ['How do you work under pressure?', 'calm,plan,focus,breaks,prioritise,support', 'I stay calm, focus on what is in my control, break the problem down and ask for help early. Pressure tends to sharpen my focus when I have a clear plan.'],
  ['What is your proudest achievement?', 'achievement,impact,effort,result,metric,pride', 'Building CampusConnect from scratch and seeing 1,200 students use it. I handled design, development and deployment, and the event attendance rose by 40%.'],
  ['Describe a conflict with a team member and how you resolved it.', 'conflict,resolve,communicate,empathy,outcome,learned', 'A teammate and I disagreed on the database schema. We listed the trade-offs, tested both approaches on sample data, and picked the one that scaled better.'],
  ['Do you have any questions for us?', 'questions,team,growth,culture,expectations,onboarding', 'Yes — what does success look like in the first 90 days, how does the team approach mentoring new joiners, and what are the biggest challenges the team is solving this year?'],
  ['Describe your ideal work environment.', 'collaborative,learning,feedback,respect,flexible,impact', 'A collaborative, supportive team that values learning, gives regular feedback and gives engineers ownership of meaningful problems.'],
  ['How do you stay updated with industry trends?', 'blogs,communities,courses,projects,newsletters,practice', 'I follow engineering blogs and newsletters, take online courses, participate in developer communities and build small side projects to try new ideas.'],
];

const TECH = [
  // DSA
  ['What is the difference between an array and a linked list?', 'contiguous,index,insertion,deletion,memory,O(1),O(n)', 'Arrays store elements contiguously and allow O(1) indexed access but costly insertions/deletions; linked lists use nodes with pointers, giving O(1) insertion at a known node but O(n) access.', 'DSA'],
  ['Explain the difference between a stack and a queue.', 'LIFO,FIFO,push,pop,enqueue,dequeue', 'A stack is LIFO — push and pop at one end; a queue is FIFO — enqueue at the rear and dequeue from the front. Stacks suit undo and recursion; queues suit scheduling and BFS.', 'DSA'],
  ['How does a hash map work internally?', 'hash function,bucket,collision,chaining,load factor,O(1)', 'A hash function maps a key to a bucket index. Collisions are resolved by chaining or open addressing; resizing based on load factor keeps average operations O(1).', 'DSA'],
  ['What is a binary search tree and what is its time complexity?', 'left,right,ordered,O(log n),balanced,traversal', 'A BST keeps smaller keys in the left subtree and larger in the right. Search, insert and delete are O(log n) when balanced but O(n) in the worst case.', 'DSA'],
  ['Explain Big-O notation with examples.', 'upper bound,growth,O(1),O(n),O(n log n),worst case', 'Big-O describes how runtime or space grows with input size. Index access is O(1), linear scan O(n), merge sort O(n log n), nested loops O(n²).', 'DSA'],
  ['Compare quicksort and mergesort.', 'pivot,divide,O(n log n),stable,in-place,worst case', 'Both are divide and conquer with O(n log n) average. Quicksort is in-place but O(n²) worst case and unstable; mergesort is stable with guaranteed O(n log n) but needs O(n) extra space.', 'DSA'],
  ['When would you use recursion instead of iteration?', 'base case,stack,tree,divide,readability,overhead', 'Recursion fits naturally for trees, graphs and divide-and-conquer problems. It needs a base case and uses call stack space, so deep recursion may need an iterative or memoised version.', 'DSA'],
  ['What is dynamic programming?', 'overlapping subproblems,optimal substructure,memoization,tabulation', 'Dynamic programming solves problems with overlapping subproblems and optimal substructure by storing sub-results using memoisation or tabulation, e.g. Fibonacci, knapsack.', 'DSA'],
  ['Explain BFS and DFS and when to use each.', 'queue,stack,shortest path,level,graph,traversal', 'BFS uses a queue and explores level by level, ideal for shortest paths in unweighted graphs; DFS uses a stack/recursion, going deep first, useful for cycle detection and topological sort.', 'DSA'],
  ['What is a heap and where is it used?', 'priority queue,min-heap,max-heap,O(log n),complete tree', 'A heap is a complete binary tree satisfying the heap property. It backs priority queues, enabling O(log n) insert and extract-min/max, used in scheduling and Top-K problems.', 'DSA'],
  // OS
  ['What is the difference between a process and a thread?', 'memory,address space,lightweight,context switch,shared', 'A process has its own address space; threads share a process\'s memory and are lighter to create and switch, but need synchronisation to avoid races.', 'Operating Systems'],
  ['What is a deadlock and how can it be prevented?', 'mutual exclusion,hold and wait,no preemption,circular wait', 'Deadlock occurs when processes wait on each other forever. It needs mutual exclusion, hold-and-wait, no preemption and circular wait; breaking any one — e.g. ordering resource acquisition — prevents it.', 'Operating Systems'],
  ['Explain virtual memory and paging.', 'page table,frame,page fault,swap,address translation', 'Virtual memory lets processes use more memory than physically available by mapping virtual pages to frames via page tables; page faults load pages from disk on demand.', 'Operating Systems'],
  ['What is the difference between a mutex and a semaphore?', 'ownership,binary,counting,lock,signal,synchronisation', 'A mutex is a lock owned by the thread that acquired it; a semaphore is a counter that controls access to multiple resources and can be signalled by any thread.', 'Operating Systems'],
  ['Describe common CPU scheduling algorithms.', 'FCFS,round robin,priority,SJF,preemptive,starvation', 'FCFS is simple but causes convoy effects; SJF minimises average wait; round robin gives fair time slices; priority scheduling risks starvation, mitigated by ageing.', 'Operating Systems'],
  // DBMS
  ['What are ACID properties?', 'atomicity,consistency,isolation,durability,transaction', 'Atomicity: all-or-nothing; Consistency: valid state to valid state; Isolation: concurrent transactions do not interfere; Durability: committed data survives failures.', 'DBMS'],
  ['What is normalisation and why is it used?', '1NF,2NF,3NF,redundancy,anomaly,dependency', 'Normalisation organises tables to reduce redundancy and update anomalies through normal forms (1NF, 2NF, 3NF, BCNF), at the cost of more joins.', 'DBMS'],
  ['Explain indexes and their trade-offs.', 'B-tree,lookup,write overhead,selectivity,query speed', 'Indexes (usually B-trees) speed up lookups and sorts but slow writes and use storage. Index selective columns used in WHERE and JOIN clauses.', 'DBMS'],
  ['Explain different types of SQL joins.', 'inner,left,right,full,cross,matching', 'INNER returns matching rows; LEFT returns all left rows plus matches; RIGHT the reverse; FULL returns all rows from both; CROSS gives the Cartesian product.', 'DBMS'],
  ['SQL vs NoSQL: how do you choose?', 'schema,scalability,transactions,joins,document,flexibility', 'SQL suits structured data and strong consistency with joins; NoSQL offers flexible schemas and horizontal scaling. Choose based on access patterns and consistency needs.', 'DBMS'],
  ['What are transaction isolation levels?', 'read uncommitted,read committed,repeatable read,serializable,dirty read', 'They trade consistency vs concurrency: read uncommitted allows dirty reads; read committed prevents them; repeatable read prevents non-repeatable reads; serializable prevents phantoms.', 'DBMS'],
  // Networks
  ['What is the difference between TCP and UDP?', 'connection,reliable,handshake,ordering,speed,streaming', 'TCP is connection-oriented, reliable and ordered with congestion control; UDP is connectionless and faster with no guarantees, used for streaming and gaming.', 'Computer Networks'],
  ['What happens when you type a URL into a browser?', 'DNS,TCP,TLS,HTTP,render,server', 'The browser resolves DNS, opens a TCP connection (and TLS handshake for HTTPS), sends an HTTP request, receives the response, then parses HTML/CSS/JS and renders the page.', 'Computer Networks'],
  ['What is the difference between HTTP and HTTPS?', 'TLS,encryption,certificate,integrity,port 443', 'HTTPS is HTTP over TLS: it encrypts traffic, authenticates the server via certificates and protects integrity, using port 443.', 'Computer Networks'],
  ['What is REST and what makes an API RESTful?', 'stateless,resources,HTTP verbs,uniform interface,JSON', 'REST models resources with URLs and uses HTTP verbs (GET/POST/PUT/DELETE), statelessness, a uniform interface and standard status codes, typically exchanging JSON.', 'Computer Networks'],
  // OOP
  ['Explain the four pillars of OOP.', 'encapsulation,abstraction,inheritance,polymorphism', 'Encapsulation bundles data and methods; abstraction hides complexity; inheritance reuses behaviour; polymorphism lets one interface have many implementations.', 'OOP'],
  ['What is the difference between abstract class and interface?', 'implementation,multiple inheritance,contract,state,default methods', 'An abstract class can hold state and partial implementation for related classes; an interface defines a contract a class can combine with many others.', 'OOP'],
  ['Explain method overloading vs overriding.', 'compile time,runtime,signature,polymorphism,subclass', 'Overloading: same name, different parameters resolved at compile time. Overriding: a subclass redefines a parent method, resolved at runtime.', 'OOP'],
  ['What are the SOLID principles?', 'single responsibility,open closed,liskov,interface segregation,dependency inversion', 'SRP, Open/Closed, Liskov Substitution, Interface Segregation and Dependency Inversion — guidelines that make object-oriented code maintainable and testable.', 'OOP'],
  ['What is the difference between composition and inheritance?', 'has-a,is-a,coupling,flexibility,reuse', 'Inheritance models "is-a" and couples classes tightly; composition models "has-a" and is more flexible. Prefer composition unless there is a true is-a relationship.', 'OOP'],
  // Web
  ['What is a closure in JavaScript?', 'lexical scope,function,private,variable,outer', 'A closure is a function that remembers variables from its lexical scope even after the outer function has returned — useful for data privacy and callbacks.', 'Web'],
  ['Explain the JavaScript event loop.', 'call stack,queue,microtask,async,single thread', 'JavaScript is single threaded; the event loop moves callbacks from the task and microtask queues onto the call stack when it is empty, enabling async behaviour.', 'Web'],
  ['What is the virtual DOM in React?', 'diff,reconciliation,render,performance,update', 'React keeps an in-memory representation of the UI, diffs it against the previous version and applies minimal real-DOM updates, improving performance and developer experience.', 'Web'],
  ['What is the difference between state and props?', 'immutable,component,local,parent,re-render', 'Props are read-only inputs passed from a parent; state is internal, mutable data owned by a component whose change triggers a re-render.', 'Web'],
  ['What is CORS and why does it exist?', 'origin,browser,headers,same-origin,preflight', 'CORS is a browser mechanism that restricts cross-origin requests unless the server allows them through headers such as Access-Control-Allow-Origin.', 'Web'],
  ['How does authentication with JWT work?', 'token,signature,claims,stateless,expiry,header', 'After login the server issues a signed token containing claims; the client sends it with each request and the server verifies the signature and expiry without server-side session storage.', 'Web'],
  // System design / tools
  ['How would you design a URL shortener?', 'hash,database,redirect,cache,scale,collision', 'Generate a unique short key (base62 of an ID/counter), store key→URL in a database, serve redirects via cache for hot keys, handle collisions and scale with sharding and CDNs.', 'System Design'],
  ['What is caching and where would you use it?', 'latency,TTL,invalidation,Redis,hit rate,CDN', 'Caching stores frequently used data closer to the consumer to cut latency and load — browser, CDN, application (Redis) and DB-level — with TTLs and invalidation strategies.', 'System Design'],
  ['What is load balancing?', 'distribute,round robin,health check,availability,scale', 'A load balancer distributes requests across servers using strategies like round robin or least connections, improving availability and scalability with health checks.', 'System Design'],
  ['Explain the CAP theorem.', 'consistency,availability,partition tolerance,trade-off', 'In a distributed system facing network partitions you must choose between consistency and availability; you cannot guarantee all three of CAP simultaneously.', 'System Design'],
  ['Merge vs rebase in Git — what is the difference?', 'history,linear,conflict,commit,branch', 'Merge joins branches with a merge commit preserving history; rebase replays commits onto another base for a linear history but rewrites commits, so avoid on shared branches.', 'Git'],
  ['Unit tests vs integration tests?', 'isolation,mock,components,speed,coverage', 'Unit tests verify a small piece in isolation with mocks and are fast; integration tests verify components working together, catching wiring issues but running slower.', 'Testing'],
  ['What is Docker and how is it different from a virtual machine?', 'container,image,kernel,lightweight,isolation', 'Docker packages apps into containers sharing the host kernel — lighter and faster to start than VMs, which include a full guest OS.', 'Cloud'],
  ['What is the difference between processes synchronous and asynchronous programming?', 'blocking,non-blocking,callback,promise,concurrency', 'Synchronous code blocks until each task finishes; asynchronous code starts a task and continues, handling the result later via callbacks, promises or async/await.', 'Web'],
  ['How do you secure a web application?', 'validation,authentication,HTTPS,XSS,SQL injection,least privilege', 'Validate and sanitise input, use parameterised queries, hash passwords, enforce HTTPS and authentication/authorisation, set security headers and follow least privilege.', 'Security'],
  ['What is the time complexity of searching in a sorted array?', 'binary search,O(log n),mid,divide', 'Binary search takes O(log n) by repeatedly halving the search range using the middle element of the sorted array.', 'DSA'],
  ['Explain garbage collection.', 'heap,reachability,mark and sweep,memory leak,automatic', 'Garbage collection automatically reclaims memory of objects that are no longer reachable, e.g. via mark-and-sweep or generational collectors, reducing leaks and manual memory management.', 'Core CS'],
];

const ROLE = {
  'Software Engineer': [
    ['Walk me through a project where you identified a problem and came up with a solution.', 'problem,design,implementation,impact,tech stack,learned', 'In CampusConnect, event registrations were slow at peak. I profiled the API, added indexing and caching, and reduced response time from 1.8s to 300ms.'],
    ['How do you approach debugging a production issue?', 'logs,reproduce,hypothesis,rollback,root cause,monitoring', 'I check logs and metrics, reproduce the issue, form hypotheses, isolate the root cause, ship a minimal fix or rollback and add tests or alerts to prevent recurrence.'],
    ['How do you ensure code quality in your projects?', 'reviews,tests,linting,CI,readability,refactoring', 'I follow code reviews, write unit tests, use linters and CI checks and keep functions small and readable.'],
    ['How would you design a REST API for a to-do application?', 'resources,endpoints,HTTP verbs,status codes,auth,validation', 'Resources: /todos with GET, POST, PUT/PATCH and DELETE, proper status codes, validation, authentication and pagination.'],
    ['Describe a time you optimised the performance of an application.', 'profiling,bottleneck,metrics,caching,improvement,result', 'I profiled a slow dashboard, removed redundant API calls and memoised heavy computations, cutting load time by 35%.'],
    ['How do you decide between SQL and NoSQL for a new feature?', 'data model,consistency,scale,queries,trade-offs', 'I look at the data shape, consistency needs, query patterns and scale: relational for structured, transactional data; NoSQL for flexible or massive write-heavy workloads.'],
  ],
  'Product Manager': [
    ['How would you prioritise features for a new product?', 'impact,effort,RICE,user needs,data,stakeholders', 'I would use a framework like RICE, balancing user impact, reach, confidence and effort, validated with user research and stakeholder input.'],
    ['Tell me about a product you love and how you would improve it.', 'user,pain point,metric,solution,trade-offs', 'I would pick a product, identify a user segment and pain point, propose a focused improvement and define the success metric.'],
    ['How do you measure the success of a feature?', 'metrics,adoption,retention,north star,A/B test,goal', 'I define goals up front, track adoption, engagement and retention metrics, and use A/B tests to attribute impact.'],
    ['How would you handle conflicting stakeholder priorities?', 'align,data,trade-offs,communicate,goals', 'I align everyone on shared goals, present trade-offs with data, and make a transparent decision documenting the rationale.'],
    ['Describe how you would run user research for a new idea.', 'interviews,survey,hypothesis,insights,validate', 'Form hypotheses, run user interviews and surveys, synthesise insights and validate with prototypes before building.'],
    ['How would you write a product requirements document?', 'problem,goals,user stories,scope,metrics,acceptance', 'State the problem, goals and non-goals, user stories, scope, acceptance criteria and success metrics, keeping it concise and collaborative.'],
  ],
  'UI/UX Designer': [
    ['Walk me through your design process.', 'research,define,ideate,prototype,test,iterate', 'Research users, define the problem, ideate, prototype in Figma, test with users and iterate on feedback.'],
    ['How do you incorporate user feedback into your designs?', 'usability testing,feedback,iterate,prioritise,data', 'I run usability tests, cluster feedback into themes, prioritise by severity and impact, and iterate on prototypes.'],
    ['How do you ensure accessibility in your designs?', 'contrast,WCAG,keyboard,labels,screen reader', 'I follow WCAG: sufficient colour contrast, keyboard navigation, clear labels, focus states and alt text, testing with assistive tools.'],
    ['Describe a time you resolved a design disagreement.', 'stakeholders,data,prototype,compromise,user-centred', 'I used a quick prototype and user testing to compare options so the decision was driven by evidence.'],
    ['What is the difference between UX and UI design?', 'experience,interface,flow,visual,usability', 'UX focuses on the overall experience and flows; UI focuses on the visual and interactive elements — both work together for usable products.'],
    ['How do you build and maintain a design system?', 'components,tokens,consistency,documentation,scale', 'Create reusable components and design tokens, document usage, version changes and align with developers for consistency at scale.'],
  ],
  'Data Analyst': [
    ['How do you clean a messy dataset?', 'missing values,duplicates,outliers,validation,consistency', 'Profile the data, handle missing values and duplicates, fix types, treat outliers and validate against business rules.'],
    ['Explain how you would find the top 5 products by revenue using SQL.', 'GROUP BY,SUM,ORDER BY,LIMIT,JOIN', 'SELECT product, SUM(revenue) FROM sales GROUP BY product ORDER BY SUM(revenue) DESC LIMIT 5.'],
    ['How do you choose the right chart for a dataset?', 'comparison,trend,distribution,audience,clarity', 'Match the chart to the question: lines for trends, bars for comparisons, histograms for distributions, keeping it simple for the audience.'],
    ['What is the difference between correlation and causation?', 'relationship,confounding,experiment,inference', 'Correlation shows variables move together; causation means one causes the other, which needs experiments or causal analysis to establish.'],
    ['Describe a time your analysis influenced a decision.', 'insight,recommendation,impact,stakeholders,data', 'I analysed event attendance data and recommended weekend slots, which increased attendance by 25%.'],
    ['What is A/B testing and how do you interpret results?', 'control,variant,significance,sample size,p-value', 'Randomly split users into control and variant, measure a metric and use statistical significance with an adequate sample size to decide.'],
  ],
  'Frontend Developer': [
    ['How do you optimise the performance of a React application?', 'memoisation,code splitting,lazy loading,virtualisation,profiling', 'Use React.memo/useMemo, code splitting and lazy loading, list virtualisation and profiling to find bottlenecks.'],
    ['Explain the CSS box model and flexbox vs grid.', 'margin,border,padding,content,one-dimensional,two-dimensional', 'The box model is content, padding, border and margin. Flexbox lays out in one dimension; Grid handles two-dimensional layouts.'],
    ['How do you manage state in a large React application?', 'context,redux,zustand,server state,colocation', 'Keep state local where possible, lift when shared, use Context or a store like Redux/Zustand for global state and a data-fetching library for server state.'],
    ['How do you make a website responsive?', 'media queries,flexible layout,mobile first,breakpoints,images', 'Use a mobile-first approach with fluid layouts, flexbox/grid, media queries and responsive images.'],
    ['What are Web Vitals and why do they matter?', 'LCP,CLS,INP,user experience,SEO', 'Core Web Vitals (LCP, INP, CLS) measure loading, interactivity and visual stability, affecting user experience and SEO.'],
    ['How do you test a frontend component?', 'unit,testing library,user behaviour,mock,accessibility', 'Use React Testing Library to test behaviour as users see it, mock network calls and check accessibility.'],
  ],
};

export function buildQuestions() {
  const out = [];
  const add = (category, role, level, q, tag) => {
    const [question, kw, sample] = q;
    out.push({
      id: `iq_${pad(out.length + 1)}`,
      category,
      role,
      topic: tag || (category === 'hr' ? 'Behavioural' : 'General'),
      level,
      difficulty: sample.length > 220 ? 'hard' : sample.length > 150 ? 'medium' : 'easy',
      question,
      keywords: kw.split(','),
      sampleAnswer: sample,
      tips: category === 'hr' ? 'Use the STAR method: Situation, Task, Action, Result. Keep it to 60–90 seconds.' : 'Define the concept, give a short example, and mention trade-offs or complexity.',
      expectedDurationSec: category === 'hr' ? 90 : 120,
    });
  };
  HR.forEach((q) => add('hr', 'General', 'fresher', q));
  TECH.forEach((q) => add('technical', 'Software Engineer', 'fresher', q, q[3]));
  for (const [role, qs] of Object.entries(ROLE)) qs.forEach((q) => add('role', role, 'fresher', q, role));
  return out;
}
