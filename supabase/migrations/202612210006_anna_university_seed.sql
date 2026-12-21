-- TECHLURA ExamHub Migration 0006: Anna University Regulations, Branches,
-- Semesters, Plan Entitlements, Verified R2021 Subjects, Units & Topics.
-- Idempotent (ON CONFLICT DO NOTHING / DO UPDATE).

-- 1. Regulations
INSERT INTO public.examhub_regulations (code, name, institution_scope, description, is_active, sort_order)
VALUES
  ('R2025', 'Regulation 2025 – Affiliated Institutions', 'Affiliated Institutions', 'Anna University Choice Based Credit System (CBCS) Regulation 2025.', TRUE, 1),
  ('R2021', 'Regulation 2021 – Affiliated Institutions', 'Affiliated Institutions', 'Anna University Regulation 2021 curriculum for affiliated engineering colleges.', TRUE, 2),
  ('R2023', 'Regulation 2023 – University Departments', 'University Departments', 'Anna University Regulation 2023 for CEG, MIT, ACT, and SAP campuses.', TRUE, 3)
ON CONFLICT (code) DO NOTHING;

-- 2. Branches (4 Initial Active + 15 Expansion Branches Inactive)
INSERT INTO public.examhub_branches (code, name, degree, description, is_active, sort_order)
VALUES
  ('CSE', 'Computer Science and Engineering', 'B.E.', 'Core computing, programming, systems, networks, and software engineering.', TRUE, 1),
  ('IT', 'Information Technology', 'B.Tech.', 'Software systems, web technologies, databases, cloud, and enterprise networking.', TRUE, 2),
  ('AIDS', 'Artificial Intelligence and Data Science', 'B.Tech.', 'Data engineering, statistics, AI, machine learning, and deep learning.', TRUE, 3),
  ('AIML', 'Artificial Intelligence and Machine Learning', 'B.E.', 'Mathematical foundations, intelligent agents, ML models, and neural networks.', TRUE, 4),
  ('ECE', 'Electronics and Communication Engineering', 'B.E.', 'Analog/digital electronics, signal processing, VLSI, and communication systems.', FALSE, 5),
  ('EEE', 'Electrical and Electronics Engineering', 'B.E.', 'Power systems, electrical machines, control systems, and power electronics.', FALSE, 6),
  ('EIE', 'Electronics and Instrumentation Engineering', 'B.E.', 'Sensors, industrial automation, process control, and measurements.', FALSE, 7),
  ('CIVIL', 'Civil Engineering', 'B.E.', 'Structural engineering, geotechnical, transportation, and water resources.', FALSE, 8),
  ('MECH', 'Mechanical Engineering', 'B.E.', 'Thermodynamics, manufacturing, fluid mechanics, and machine design.', FALSE, 9),
  ('MECHATRONICS', 'Mechatronics Engineering', 'B.E.', 'Integrated mechanical, electronics, control, and embedded automation.', FALSE, 10),
  ('AUTO', 'Automobile Engineering', 'B.E.', 'Vehicle dynamics, automotive engines, EV powertrains, and chassis design.', FALSE, 11),
  ('AERO', 'Aeronautical Engineering', 'B.E.', 'Aerodynamics, propulsion, aircraft structures, and flight mechanics.', FALSE, 12),
  ('ROBOTICS', 'Robotics and Automation', 'B.E.', 'Kinematics, autonomous systems, actuators, and industrial robotics.', FALSE, 13),
  ('CHEM', 'Chemical Engineering', 'B.Tech.', 'Reaction engineering, mass transfer, thermodynamics, and process design.', FALSE, 14),
  ('BIOTECH', 'Biotechnology', 'B.Tech.', 'Genetic engineering, bioprocess technology, microbiology, and bioinformatics.', FALSE, 15),
  ('BIOMED', 'Biomedical Engineering', 'B.E.', 'Medical instrumentation, biomechanics, diagnostic imaging, and biosignals.', FALSE, 16),
  ('AGRI', 'Agricultural Engineering', 'B.Tech.', 'Farm machinery, irrigation engineering, soil conservation, and food processing.', FALSE, 17),
  ('FOODTECH', 'Food Technology', 'B.Tech.', 'Food chemistry, preservation, quality assurance, and food process engineering.', FALSE, 18),
  ('TEXTILE', 'Textile Technology', 'B.Tech.', 'Fibre science, yarn manufacture, weaving, and textile chemical processing.', FALSE, 19)
ON CONFLICT (code) DO NOTHING;

-- 3. Semesters 1 to 8 for R2025, R2021, R2023 across active branches
INSERT INTO public.examhub_semesters (regulation_id, branch_id, semester_number, title, is_active)
SELECT r.id, b.id, s.sem, 'Semester ' || s.sem, TRUE
FROM public.examhub_regulations r
CROSS JOIN public.examhub_branches b
CROSS JOIN (SELECT generate_series(1, 8) AS sem) s
WHERE b.code IN ('CSE', 'IT', 'AIDS', 'AIML')
ON CONFLICT (regulation_id, branch_id, semester_number) DO NOTHING;

-- 4. Database-Driven Plan Entitlements (Preserving existing plans & product IDs)
INSERT INTO public.examhub_plan_entitlements (
  plan_id, product_id, max_free_tests_per_branch,
  can_access_branch_bank, can_access_unit_tests, can_access_subject_tests,
  can_access_internal_tests, can_access_semester_models, can_access_numerical_tests,
  can_access_coding_tests, can_access_arrear_prep, can_access_grand_mocks,
  can_access_pyq, can_access_placement_pack, can_bookmark_questions, can_access_full_analytics
)
SELECT
  pl.id,
  pl.product_id,
  4,
  CASE WHEN pl.code IN ('MONTHLY_PLAN', 'QUARTERLY_PLAN', 'ANNUAL_PLAN') THEN TRUE ELSE FALSE END,
  CASE WHEN pl.code IN ('MONTHLY_PLAN', 'QUARTERLY_PLAN', 'ANNUAL_PLAN') THEN TRUE ELSE FALSE END,
  CASE WHEN pl.code IN ('MONTHLY_PLAN', 'QUARTERLY_PLAN', 'ANNUAL_PLAN') THEN TRUE ELSE FALSE END,
  CASE WHEN pl.code IN ('MONTHLY_PLAN', 'QUARTERLY_PLAN', 'ANNUAL_PLAN') THEN TRUE ELSE FALSE END,
  CASE WHEN pl.code IN ('MONTHLY_PLAN', 'QUARTERLY_PLAN', 'ANNUAL_PLAN') THEN TRUE ELSE FALSE END,
  CASE WHEN pl.code IN ('MONTHLY_PLAN', 'QUARTERLY_PLAN', 'ANNUAL_PLAN') THEN TRUE ELSE FALSE END,
  CASE WHEN pl.code IN ('MONTHLY_PLAN', 'QUARTERLY_PLAN', 'ANNUAL_PLAN', 'PLACEMENT_PACK') THEN TRUE ELSE FALSE END,
  CASE WHEN pl.code IN ('QUARTERLY_PLAN', 'ANNUAL_PLAN') THEN TRUE ELSE FALSE END,
  CASE WHEN pl.code IN ('QUARTERLY_PLAN', 'ANNUAL_PLAN') THEN TRUE ELSE FALSE END,
  CASE WHEN pl.code IN ('MONTHLY_PLAN', 'QUARTERLY_PLAN', 'ANNUAL_PLAN') THEN TRUE ELSE FALSE END,
  CASE WHEN pl.code IN ('PLACEMENT_PACK', 'ANNUAL_PLAN') THEN TRUE ELSE FALSE END,
  CASE WHEN pl.code IN ('MONTHLY_PLAN', 'QUARTERLY_PLAN', 'ANNUAL_PLAN') THEN TRUE ELSE FALSE END,
  CASE WHEN pl.code IN ('MONTHLY_PLAN', 'QUARTERLY_PLAN', 'ANNUAL_PLAN') THEN TRUE ELSE FALSE END
FROM public.examhub_plans pl
ON CONFLICT (plan_id) DO NOTHING;

-- 5. Verified Anna University R2021 Subjects + Pending Verification Sem 6-8 / R2025 Shells
DO $$
DECLARE
  r2021 UUID;
  r2025 UUID;
  b_cse UUID;
  b_it UUID;
  b_aids UUID;
  b_aiml UUID;
  s_id UUID;
  u_id UUID;
BEGIN
  SELECT id INTO r2021 FROM public.examhub_regulations WHERE code = 'R2021';
  SELECT id INTO r2025 FROM public.examhub_regulations WHERE code = 'R2025';
  SELECT id INTO b_cse FROM public.examhub_branches WHERE code = 'CSE';
  SELECT id INTO b_it FROM public.examhub_branches WHERE code = 'IT';
  SELECT id INTO b_aids FROM public.examhub_branches WHERE code = 'AIDS';
  SELECT id INTO b_aiml FROM public.examhub_branches WHERE code = 'AIML';

  -- CSE R2021 Verified Core Subjects
  INSERT INTO public.examhub_subjects (slug, name, subject_code, mode, regulation_id, branch_id, semester_number, credits, unit_count, syllabus_source, verification_status, college_domain, description)
  VALUES
    ('au-r2021-cse-ge3151', 'Problem Solving and Python Programming', 'GE3151', 'college', r2021, b_cse, 1, 3.0, 5, 'Anna University Regulation 2021 Curriculum (cac.annauniv.edu)', 'verified', 'programming', 'Algorithmic problem solving, Python control flow, functions, lists, tuples, dictionaries, and files.'),
    ('au-r2021-cse-cs3251', 'Programming in C', 'CS3251', 'college', r2021, b_cse, 2, 3.0, 5, 'Anna University Regulation 2021 Curriculum (cac.annauniv.edu)', 'verified', 'programming', 'C fundamentals, arrays, strings, functions, pointers, structures, unions, and file processing.'),
    ('au-r2021-cse-cs3301', 'Data Structures', 'CS3301', 'college', r2021, b_cse, 3, 3.0, 5, 'Anna University Regulation 2021 Curriculum (cac.annauniv.edu)', 'verified', 'programming', 'Linear ADTs, stacks, queues, trees, AVL/heaps, graphs, searching, sorting, and hashing.'),
    ('au-r2021-cse-cs3351', 'Digital Principles and Computer Organization', 'CS3351', 'college', r2021, b_cse, 3, 4.0, 5, 'Anna University Regulation 2021 Curriculum (cac.annauniv.edu)', 'verified', 'programming', 'Boolean logic, combinational/sequential circuits, CPU datapath, pipelining, and memory hierarchy.'),
    ('au-r2021-cse-cs3391', 'Object Oriented Programming', 'CS3391', 'college', r2021, b_cse, 3, 3.0, 5, 'Anna University Regulation 2021 Curriculum (cac.annauniv.edu)', 'verified', 'programming', 'Java OOP paradigms, inheritance, interfaces, exception handling, multithreading, generics, and JavaFX.'),
    ('au-r2021-cse-ma3354', 'Discrete Mathematics', 'MA3354', 'college', r2021, b_cse, 3, 4.0, 5, 'Anna University Regulation 2021 Curriculum (cac.annauniv.edu)', 'verified', 'aptitude', 'Propositional & predicate logic, combinatorics, graph theory, algebraic structures, and Boolean algebra.'),
    ('au-r2021-cse-cs3451', 'Introduction to Operating Systems', 'CS3451', 'college', r2021, b_cse, 4, 3.0, 5, 'Anna University Regulation 2021 Curriculum (cac.annauniv.edu)', 'verified', 'programming', 'OS structures, CPU scheduling, synchronization, deadlocks, virtual memory, and storage management.'),
    ('au-r2021-cse-cs3452', 'Theory of Computation', 'CS3452', 'college', r2021, b_cse, 4, 3.0, 5, 'Anna University Regulation 2021 Curriculum (cac.annauniv.edu)', 'verified', 'programming', 'Finite automata, regular expressions, context-free grammars, pushdown automata, Turing machines, and decidability.'),
    ('au-r2021-cse-cs3492', 'Database Management Systems', 'CS3492', 'college', r2021, b_cse, 4, 3.0, 5, 'Anna University Regulation 2021 Curriculum (cac.annauniv.edu)', 'verified', 'programming', 'Relational model, SQL, ER modeling, normalization, transactions, concurrency control, and indexing.'),
    ('au-r2021-cse-cs3491', 'Artificial Intelligence and Machine Learning', 'CS3491', 'college', r2021, b_cse, 4, 4.0, 5, 'Anna University Regulation 2021 Curriculum (cac.annauniv.edu)', 'verified', 'programming', 'Search algorithms, knowledge representation, Bayesian inference, supervised/unsupervised learning, and neural nets.'),
    ('au-r2021-cse-cs3591', 'Computer Networks', 'CS3591', 'college', r2021, b_cse, 5, 4.0, 5, 'Anna University Regulation 2021 Curriculum (cac.annauniv.edu)', 'verified', 'programming', 'OSI/TCP-IP layers, data link error control, IP addressing, routing protocols, TCP/UDP, and HTTP/DNS.'),
    ('au-r2021-cse-cs3501', 'Compiler Design', 'CS3501', 'college', r2021, b_cse, 5, 4.0, 5, 'Anna University Regulation 2021 Curriculum (cac.annauniv.edu)', 'verified', 'programming', 'Lexical analysis, LL/LR parsing, syntax-directed translation, intermediate code generation, and optimization.')
  ON CONFLICT (slug) DO NOTHING;

  -- IT R2021 Verified Core Subjects
  INSERT INTO public.examhub_subjects (slug, name, subject_code, mode, regulation_id, branch_id, semester_number, credits, unit_count, syllabus_source, verification_status, college_domain, description)
  VALUES
    ('au-r2021-it-ge3151', 'Problem Solving and Python Programming', 'GE3151', 'college', r2021, b_it, 1, 3.0, 5, 'Anna University Regulation 2021 Curriculum (cac.annauniv.edu)', 'verified', 'programming', 'Python problem solving, functions, lists, tuples, dictionaries, and file operations.'),
    ('au-r2021-it-cs3251', 'Programming in C', 'CS3251', 'college', r2021, b_it, 2, 3.0, 5, 'Anna University Regulation 2021 Curriculum (cac.annauniv.edu)', 'verified', 'programming', 'Structured C programming, pointers, structures, and dynamic memory.'),
    ('au-r2021-it-cs3301', 'Data Structures', 'CS3301', 'college', r2021, b_it, 3, 3.0, 5, 'Anna University Regulation 2021 Curriculum (cac.annauniv.edu)', 'verified', 'programming', 'Lists, stacks, queues, trees, graphs, sorting, and hashing.'),
    ('au-r2021-it-cs3391', 'Object Oriented Programming', 'CS3391', 'college', r2021, b_it, 3, 3.0, 5, 'Anna University Regulation 2021 Curriculum (cac.annauniv.edu)', 'verified', 'programming', 'Java OOP, inheritance, packages, interfaces, threads, and generics.'),
    ('au-r2021-it-it3401', 'Web Essentials', 'IT3401', 'college', r2021, b_it, 4, 3.0, 5, 'Anna University Regulation 2021 Curriculum (cac.annauniv.edu)', 'verified', 'programming', 'HTML5, CSS3, JavaScript DOM, PHP server scripting, XML/JSON, and servlets.'),
    ('au-r2021-it-cs3492', 'Database Management Systems', 'CS3492', 'college', r2021, b_it, 4, 3.0, 5, 'Anna University Regulation 2021 Curriculum (cac.annauniv.edu)', 'verified', 'programming', 'Relational schema, SQL queries, BCNF normalization, ACID transactions, and B+ trees.'),
    ('au-r2021-it-it3501', 'Full Stack Web Development', 'IT3501', 'college', r2021, b_it, 5, 3.0, 5, 'Anna University Regulation 2021 Curriculum (cac.annauniv.edu)', 'verified', 'programming', 'Node.js, Express, MongoDB NoSQL, React.js state/routing, and web security.'),
    ('au-r2021-it-cs3591', 'Computer Networks', 'CS3591', 'college', r2021, b_it, 5, 4.0, 5, 'Anna University Regulation 2021 Curriculum (cac.annauniv.edu)', 'verified', 'programming', 'Layered networking, Ethernet, IPv4/IPv6, OSPF/BGP routing, TCP/UDP, and application protocols.')
  ON CONFLICT (slug) DO NOTHING;

  -- AIDS R2021 Verified Core Subjects
  INSERT INTO public.examhub_subjects (slug, name, subject_code, mode, regulation_id, branch_id, semester_number, credits, unit_count, syllabus_source, verification_status, college_domain, description)
  VALUES
    ('au-r2021-aids-ge3151', 'Problem Solving and Python Programming', 'GE3151', 'college', r2021, b_aids, 1, 3.0, 5, 'Anna University Regulation 2021 Curriculum (cac.annauniv.edu)', 'verified', 'programming', 'Algorithmic foundations and Python programming for data science.'),
    ('au-r2021-aids-ad3251', 'Data Structures Design', 'AD3251', 'college', r2021, b_aids, 2, 3.0, 5, 'Anna University Regulation 2021 Curriculum (cac.annauniv.edu)', 'verified', 'programming', 'ADTs in Python, linear structures, trees, heaps, graphs, and sorting algorithms.'),
    ('au-r2021-aids-ma3391', 'Probability and Statistics', 'MA3391', 'college', r2021, b_aids, 3, 4.0, 5, 'Anna University Regulation 2021 Curriculum (cac.annauniv.edu)', 'verified', 'aptitude', 'Probability distributions, random variables, hypothesis testing, ANOVA, and design of experiments.'),
    ('au-r2021-aids-ad3301', 'Data Exploration and Visualization', 'AD3301', 'college', r2021, b_aids, 3, 4.0, 5, 'Anna University Regulation 2021 Curriculum (cac.annauniv.edu)', 'verified', 'programming', 'EDA workflows, univariate/bivariate analysis, Matplotlib/Seaborn, and visual storytelling.'),
    ('au-r2021-aids-ad3351', 'Design and Analysis of Algorithms', 'AD3351', 'college', r2021, b_aids, 3, 4.0, 5, 'Anna University Regulation 2021 Curriculum (cac.annauniv.edu)', 'verified', 'programming', 'Asymptotic analysis, divide and conquer, dynamic programming, greedy, and NP-completeness.'),
    ('au-r2021-aids-ad3391', 'Database Design and Management', 'AD3391', 'college', r2021, b_aids, 3, 3.0, 5, 'Anna University Regulation 2021 Curriculum (cac.annauniv.edu)', 'verified', 'programming', 'Conceptual ER modeling, SQL, normalization, transactions, and NoSQL document stores.'),
    ('au-r2021-aids-al3391', 'Artificial Intelligence', 'AL3391', 'college', r2021, b_aids, 3, 3.0, 5, 'Anna University Regulation 2021 Curriculum (cac.annauniv.edu)', 'verified', 'programming', 'Intelligent agents, heuristic search, adversarial search, logic, and probabilistic reasoning.'),
    ('au-r2021-aids-ad3491', 'Fundamentals of Data Science and Analytics', 'AD3491', 'college', r2021, b_aids, 4, 3.0, 5, 'Anna University Regulation 2021 Curriculum (cac.annauniv.edu)', 'verified', 'programming', 'Data wrangling, descriptive/inferential analytics, regression, and clustering.'),
    ('au-r2021-aids-ad3501', 'Deep Learning', 'AD3501', 'college', r2021, b_aids, 5, 3.0, 5, 'Anna University Regulation 2021 Curriculum (cac.annauniv.edu)', 'verified', 'programming', 'Deep feedforward networks, CNNs, RNNs/LSTMs, regularization, and generative models.')
  ON CONFLICT (slug) DO NOTHING;

  -- AIML R2021 Verified Core Subjects
  INSERT INTO public.examhub_subjects (slug, name, subject_code, mode, regulation_id, branch_id, semester_number, credits, unit_count, syllabus_source, verification_status, college_domain, description)
  VALUES
    ('au-r2021-aiml-ge3151', 'Problem Solving and Python Programming', 'GE3151', 'college', r2021, b_aiml, 1, 3.0, 5, 'Anna University Regulation 2021 Curriculum (cac.annauniv.edu)', 'verified', 'programming', 'Python problem solving, iteration, recursion, collections, and files.'),
    ('au-r2021-aiml-ad3251', 'Data Structures Design', 'AD3251', 'college', r2021, b_aiml, 2, 3.0, 5, 'Anna University Regulation 2021 Curriculum (cac.annauniv.edu)', 'verified', 'programming', 'Abstract data types, linear/tree structures, hashing, and graph traversal.'),
    ('au-r2021-aiml-ma3391', 'Probability and Statistics', 'MA3391', 'college', r2021, b_aiml, 3, 4.0, 5, 'Anna University Regulation 2021 Curriculum (cac.annauniv.edu)', 'verified', 'aptitude', 'Probability theory, random variables, statistical inference, and distributions for ML.'),
    ('au-r2021-aiml-al3391', 'Artificial Intelligence', 'AL3391', 'college', r2021, b_aiml, 3, 3.0, 5, 'Anna University Regulation 2021 Curriculum (cac.annauniv.edu)', 'verified', 'programming', 'Uninformed/informed search, constraint satisfaction, propositional logic, and planning.'),
    ('au-r2021-aiml-ad3351', 'Design and Analysis of Algorithms', 'AD3351', 'college', r2021, b_aiml, 3, 4.0, 5, 'Anna University Regulation 2021 Curriculum (cac.annauniv.edu)', 'verified', 'programming', 'Recurrence relations, dynamic programming, greedy algorithms, and backtracking.'),
    ('au-r2021-aiml-al3451', 'Machine Learning', 'AL3451', 'college', r2021, b_aiml, 4, 3.0, 5, 'Anna University Regulation 2021 Curriculum (cac.annauniv.edu)', 'verified', 'programming', 'Linear/logistic regression, decision trees, SVM, ensemble learning, clustering, and PCA.'),
    ('au-r2021-aiml-al3452', 'Operating Systems', 'AL3452', 'college', r2021, b_aiml, 4, 4.0, 5, 'Anna University Regulation 2021 Curriculum (cac.annauniv.edu)', 'verified', 'programming', 'Processes, scheduling, concurrency, memory management, and file systems.'),
    ('au-r2021-aiml-ad3501', 'Deep Learning', 'AD3501', 'college', r2021, b_aiml, 5, 3.0, 5, 'Anna University Regulation 2021 Curriculum (cac.annauniv.edu)', 'verified', 'programming', 'Neural optimization, CNN architectures, sequence networks, and autoencoders/GANs.')
  ON CONFLICT (slug) DO NOTHING;

  -- Pending Verification Placeholders for R2025 (Awaiting Official PDF Import by Admin)
  INSERT INTO public.examhub_subjects (slug, name, subject_code, mode, regulation_id, branch_id, semester_number, credits, unit_count, syllabus_source, verification_status, college_domain, description)
  VALUES
    ('au-r2025-cse-pending-sem1', 'R2025 Semester 1 Core Computing (Pending Official PDF Verification)', 'R2025-CSE-S1', 'college', r2025, b_cse, 1, 3.0, 5, 'Pending official R2025 PDF upload via Admin Console', 'pending_verification', 'programming', 'Subject slot reserved for Regulation 2025 CSE Semester 1 pending official syllabus PDF verification.'),
    ('au-r2025-it-pending-sem1', 'R2025 Semester 1 Core Computing (Pending Official PDF Verification)', 'R2025-IT-S1', 'college', r2025, b_it, 1, 3.0, 5, 'Pending official R2025 PDF upload via Admin Console', 'pending_verification', 'programming', 'Subject slot reserved for Regulation 2025 IT Semester 1 pending official syllabus PDF verification.'),
    ('au-r2025-aids-pending-sem1', 'R2025 Semester 1 Core Computing (Pending Official PDF Verification)', 'R2025-AIDS-S1', 'college', r2025, b_aids, 1, 3.0, 5, 'Pending official R2025 PDF upload via Admin Console', 'pending_verification', 'programming', 'Subject slot reserved for Regulation 2025 AIDS Semester 1 pending official syllabus PDF verification.'),
    ('au-r2025-aiml-pending-sem1', 'R2025 Semester 1 Core Computing (Pending Official PDF Verification)', 'R2025-AIML-S1', 'college', r2025, b_aiml, 1, 3.0, 5, 'Pending official R2025 PDF upload via Admin Console', 'pending_verification', 'programming', 'Subject slot reserved for Regulation 2025 AIML Semester 1 pending official syllabus PDF verification.')
  ON CONFLICT (slug) DO NOTHING;

  -- Seed 5 Official Units for key verified R2021 subjects
  -- CS3301 Data Structures (CSE)
  SELECT id INTO s_id FROM public.examhub_subjects WHERE slug = 'au-r2021-cse-cs3301';
  IF s_id IS NOT NULL THEN
    INSERT INTO public.examhub_units (subject_id, unit_number, title, topics_summary, learning_objectives, important_concepts, important_formulas, practical_topics, sort_order) VALUES
      (s_id, 1, 'Linear Data Structures – List', 'Abstract Data Types (ADTs), list ADT, array-based implementation, linked list implementation, singly, circularly, and doubly-linked lists, polynomial ADT.', 'Implement linear lists using arrays and linked nodes.', 'Singly vs doubly linked pointer manipulation, time complexity O(1) vs O(n).', 'Array access: O(1); Linked list search: O(n).', 'Implementing singly & doubly linked lists in C/Python.', 1),
      (s_id, 2, 'Linear Data Structures – Stacks & Queues', 'Stack ADT, operations, evaluating arithmetic expressions, infix to postfix conversion, Queue ADT, circular queue, double ended queue.', 'Apply LIFO and FIFO structures to expression parsing and scheduling.', 'Stack overflow/underflow, circular buffer wrap-around.', 'Circular queue full: (rear + 1) % N == front.', 'Infix-to-postfix converter & circular queue.', 2),
      (s_id, 3, 'Non-Linear Data Structures – Trees', 'Tree traversals, binary trees, expression trees, binary search trees, AVL trees, rotations, binary heaps, B-trees.', 'Maintain balanced hierarchical search structures.', 'Preorder/Inorder/Postorder, AVL balance factor (-1, 0, +1).', 'Balanced BST height: h = O(log n); Max nodes at height h: 2^(h+1)-1.', 'BST & AVL rotations implementation.', 3),
      (s_id, 4, 'Non-Linear Data Structures – Graphs', 'Graph representations, BFS, DFS, topological sort, shortest path (Dijkstra), minimum spanning tree (Prim, Kruskal), bi-connectivity.', 'Model networks and find shortest paths or spanning trees.', 'Adjacency matrix vs list, greedy MST, relaxation step.', 'BFS/DFS time: O(V + E).', 'BFS, DFS, and Dijkstra shortest path.', 4),
      (s_id, 5, 'Searching, Sorting & Hashing Techniques', 'Linear & binary search, bubble, selection, insertion, shell, radix, merge, quick sort, hash functions, separate chaining, open addressing, rehashing.', 'Select optimal sorting and constant-time lookup strategies.', 'Divide-and-conquer sorting, load factor, collision resolution.', 'Merge sort: O(n log n); Load factor lambda = n / table_size.', 'QuickSort, MergeSort, and hash table.', 5)
    ON CONFLICT (subject_id, unit_number) DO NOTHING;
  END IF;

  -- CS3492 Database Management Systems (CSE)
  SELECT id INTO s_id FROM public.examhub_subjects WHERE slug = 'au-r2021-cse-cs3492';
  IF s_id IS NOT NULL THEN
    INSERT INTO public.examhub_units (subject_id, unit_number, title, topics_summary, learning_objectives, important_concepts, important_formulas, practical_topics, sort_order) VALUES
      (s_id, 1, 'Relational Databases', 'Purpose of DBMS, views of data, data models, database system architecture, relational model, keys, relational algebra, SQL fundamentals.', 'Query and model structured data using relational algebra and SQL.', 'Primary/foreign keys, integrity constraints, SELECT/PROJECT/JOIN.', 'Selection (sigma), Projection (pi), Natural Join (bowtie).', 'DDL, DML, nested queries, and joins in SQL.', 1),
      (s_id, 2, 'Database Design', 'Entity-Relationship model, ER diagrams, EER features, mapping ER to relational, functional dependencies, normal forms 1NF, 2NF, 3NF, BCNF, 4NF, 5NF.', 'Eliminate redundancy and update anomalies via normalization.', 'Closure of attributes, lossless join, dependency preservation.', 'BCNF: For every X -> Y, X is a superkey.', 'ER diagram to normalized relational schema.', 2),
      (s_id, 3, 'Transactions', 'Transaction concepts, ACID properties, states, serializability, concurrency control, two-phase locking (2PL), deadlock handling, recovery systems.', 'Ensure consistency under concurrent multi-user workloads.', 'Conflict vs view serializability, strict 2PL, WAL logging.', 'ACID: Atomicity, Consistency, Isolation, Durability.', 'Transaction isolation & lock simulation.', 3),
      (s_id, 4, 'Implementation Techniques', 'RAID, file organization, B+ tree index files, static & dynamic hashing, query processing & optimization.', 'Optimize physical storage and index lookup performance.', 'B+ tree leaf linking, clustered vs non-clustered index.', 'B+ tree fanout p and search cost O(log_p N).', 'Index creation and EXPLAIN query plans.', 4),
      (s_id, 5, 'Advanced Topics', 'Distributed databases, CAP theorem, NoSQL systems (document, key-value, column, graph), database security & injection prevention.', 'Evaluate NoSQL and distributed data trade-offs.', 'Consistency vs Availability vs Partition tolerance.', 'CAP: at most 2 of C, A, P during network partition.', 'MongoDB CRUD & parameterized SQL security.', 5)
    ON CONFLICT (subject_id, unit_number) DO NOTHING;
  END IF;

  -- CS3591 Computer Networks (CSE)
  SELECT id INTO s_id FROM public.examhub_subjects WHERE slug = 'au-r2021-cse-cs3591';
  IF s_id IS NOT NULL THEN
    INSERT INTO public.examhub_units (subject_id, unit_number, title, topics_summary, learning_objectives, important_concepts, important_formulas, practical_topics, sort_order) VALUES
      (s_id, 1, 'Introduction and Physical Layer', 'Networks, protocol layering, OSI & TCP/IP models, transmission media, switching, performance metrics (bandwidth, latency, throughput).', 'Understand layered network architecture and physical signaling.', 'Encapsulation, circuit vs packet switching.', 'Propagation delay = Distance / Speed; Transmission delay = L / B.', 'Wireshark packet inspection.', 1),
      (s_id, 2, 'Data-Link Layer', 'Framing, error detection & correction (CRC, Hamming), flow control, Stop-and-Wait, Go-Back-N, Selective Repeat, Ethernet, CSMA/CD.', 'Analyze reliable link-level delivery and MAC protocols.', 'Sliding window, CRC generator polynomial.', 'Max window size in Selective Repeat: 2^(m-1).', 'CRC calculation & sliding window simulation.', 2),
      (s_id, 3, 'Network Layer', 'IPv4 addressing, CIDR subnetting, DHCP, ICMP, IPv6, distance vector (RIP), link state (OSPF), BGP.', 'Design IP subnets and trace packet routing.', 'CIDR prefixes, Bellman-Ford vs Dijkstra.', 'Usable hosts = 2^(32 - prefix) - 2.', 'Subnetting and routing table exercises.', 3),
      (s_id, 4, 'Transport Layer', 'UDP, TCP segment structure, 3-way handshake, flow control, AIMD congestion control, slow start, QoS.', 'Explain end-to-end reliable transport and congestion control.', 'SYN/SYN-ACK/ACK, cwnd vs rwnd.', 'Effective window = min(cwnd, rwnd).', 'TCP socket programming in C/Python.', 4),
      (s_id, 5, 'Application Layer', 'HTTP/HTTPS, FTP, SMTP, POP3/IMAP, DNS hierarchy and resolution, SNMP.', 'Trace client-server application protocols.', 'Persistent vs non-persistent HTTP, iterative vs recursive DNS.', 'Well-known ports: HTTP 80, HTTPS 443, DNS 53, SMTP 25.', 'HTTP client & DNS lookup tools.', 5)
    ON CONFLICT (subject_id, unit_number) DO NOTHING;
  END IF;

  -- Seed Topics for CS3301 Unit 1 as starter example (and other units can be extended via Admin)
  SELECT u.id INTO u_id FROM public.examhub_units u JOIN public.examhub_subjects s ON s.id = u.subject_id WHERE s.slug = 'au-r2021-cse-cs3301' AND u.unit_number = 1;
  IF u_id IS NOT NULL THEN
    INSERT INTO public.examhub_topics (unit_id, subject_id, slug, title, subtopics, sort_order)
    SELECT u_id, subject_id, 'adts-and-linked-lists', 'ADTs & Singly/Doubly Linked Lists', 'List ADT, array vs linked memory, circular and doubly linked operations.', 1
    FROM public.examhub_units WHERE id = u_id
    ON CONFLICT (unit_id, slug) DO NOTHING;
  END IF;
END $$;
