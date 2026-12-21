-- TECHLURA ExamHub Migration 0003: Idempotent Seed Data
-- Seeds products, subscription plans, school/college subjects, chapters,
-- sample verified questions with explanations, and starter examinations.

-- 1. Products
INSERT INTO public.examhub_products (code, name, description, is_active)
VALUES
  ('EXAMHUB_FREE', 'ExamHub Free Tier', 'Basic access to selected free tests and basic result summaries.', TRUE),
  ('EXAMHUB_PRO', 'ExamHub Premium Pass', 'Full access to premium school & college exams, unlimited practice, and detailed analytics.', TRUE),
  ('PLACEMENT_PACK', 'Placement Preparation Pack', 'Dedicated placement mock tests, aptitude drills, programming & HR interview prep.', TRUE)
ON CONFLICT (code) DO NOTHING;

-- 2. Plans
INSERT INTO public.examhub_plans (product_id, code, name, description, price_inr, duration_days, features, is_active, sort_order)
SELECT p.id, v.code, v.name, v.description, v.price_inr, v.duration_days, v.features::jsonb, TRUE, v.sort_order
FROM (VALUES
  ('EXAMHUB_FREE', 'FREE_PLAN', 'Free Plan', 'Start preparing with selected free tests and essential analytics.', 0, NULL::INTEGER, '["Limited practice questions","Selected free examinations","Basic results","Limited examination history"]'::TEXT, 1),
  ('EXAMHUB_PRO', 'MONTHLY_PLAN', 'Monthly Plan', 'Full access for steady monthly exam preparation.', 99, 30, '["Premium examination access","Unlimited eligible practice","Detailed analytics","Full examination history"]'::TEXT, 2),
  ('EXAMHUB_PRO', 'QUARTERLY_PLAN', 'Quarterly Plan', 'Ideal for term exams and semester assessment cycles.', 249, 90, '["All Monthly Plan features","Three-month uninterrupted access","Priority new mock tests","Subject-wise strength tracking"]'::TEXT, 3),
  ('EXAMHUB_PRO', 'ANNUAL_PLAN', 'Annual Plan', 'Best value for full academic year board and college prep.', 799, 365, '["All Monthly Plan features","Twelve-month full access","Full board & placement mocks","Year-round performance trends"]'::TEXT, 4),
  ('PLACEMENT_PACK', 'PLACEMENT_PACK', 'Placement Preparation Pack', 'Focused readiness kit for campus placements and technical screenings.', 199, 90, '["Placement-focused question sets","Quantitative & logical aptitude tests","C, Java, Python & SQL assessments","HR & communication prep resources"]'::TEXT, 5)
) AS v(product_code, code, name, description, price_inr, duration_days, features, sort_order)
JOIN public.examhub_products p ON p.code = v.product_code
ON CONFLICT (code) DO NOTHING;

-- 3. Subjects (School Mode & College Mode)
INSERT INTO public.examhub_subjects (slug, name, mode, board, class_level, college_domain, description)
VALUES
  -- School Subjects (General across CBSE & TN State Board Classes 6-12)
  ('school-mathematics', 'Mathematics', 'school', 'ALL', NULL, NULL, 'Numbers, algebra, geometry, trigonometry, and calculus aligned to CBSE and Tamil Nadu State Board.'),
  ('school-science', 'Science', 'school', 'ALL', NULL, NULL, 'Physics, Chemistry, and Biology fundamentals and board-oriented problem solving.'),
  ('school-english', 'English', 'school', 'ALL', NULL, NULL, 'Grammar, reading comprehension, vocabulary, and writing mechanics.'),
  ('school-social-science', 'Social Science', 'school', 'ALL', NULL, NULL, 'History, Geography, Civics, and Economics core concepts.'),
  ('school-computer-science', 'Computer Science', 'school', 'ALL', NULL, NULL, 'Algorithms, Python basics, digital logic, databases, and networking.'),
  -- College Aptitude
  ('college-quantitative-aptitude', 'Quantitative Aptitude', 'college', NULL, NULL, 'aptitude', 'Percentages, ratios, profit & loss, time & work, probability, and permutations.'),
  ('college-logical-reasoning', 'Logical Reasoning', 'college', NULL, NULL, 'aptitude', 'Series, syllogisms, seating arrangement, blood relations, and coding-decoding.'),
  ('college-verbal-ability', 'Verbal Ability', 'college', NULL, NULL, 'aptitude', 'Sentence correction, reading comprehension, synonyms, antonyms, and para-jumbles.'),
  ('college-data-interpretation', 'Data Interpretation', 'college', NULL, NULL, 'aptitude', 'Tables, bar charts, line graphs, pie charts, and caselet analysis.'),
  -- College Programming
  ('college-c-programming', 'C Programming', 'college', NULL, NULL, 'programming', 'Pointers, memory allocation, arrays, strings, structs, and control flow.'),
  ('college-java', 'Java', 'college', NULL, NULL, 'programming', 'Core Java, collections, multithreading, exceptions, and JVM concepts.'),
  ('college-python', 'Python', 'college', NULL, NULL, 'programming', 'Data structures, comprehensions, iterators, OOP, and standard library.'),
  ('college-sql', 'SQL', 'college', NULL, NULL, 'programming', 'Joins, aggregations, window functions, normalization, and query optimization.'),
  ('college-data-structures', 'Data Structures', 'college', NULL, NULL, 'programming', 'Arrays, linked lists, stacks, queues, trees, graphs, and complexity.'),
  ('college-oop', 'Object-Oriented Programming', 'college', NULL, NULL, 'programming', 'Encapsulation, inheritance, polymorphism, abstraction, and SOLID principles.'),
  -- College Placement
  ('college-company-mock-tests', 'Company-Style Mock Tests', 'college', NULL, NULL, 'placement', 'Sample placement-style practice tests combining aptitude and technical sections (unofficial practice).'),
  ('college-technical-assessments', 'Technical Assessments', 'college', NULL, NULL, 'placement', 'Core CS fundamentals: OS, DBMS, Computer Networks, and coding logic.'),
  ('college-hr-interview', 'HR Interview Questions', 'college', NULL, NULL, 'placement', 'Behavioural scenarios, situational judgment, and structured interview responses.'),
  ('college-communication', 'Communication Assessments', 'college', NULL, NULL, 'placement', 'Business communication, active listening comprehension, and email etiquette.')
ON CONFLICT (slug) DO NOTHING;

-- 4. Chapters
INSERT INTO public.examhub_chapters (subject_id, slug, title, description, sort_order)
SELECT s.id, v.slug, v.title, v.description, v.sort_order
FROM (VALUES
  ('school-mathematics', 'algebra-and-equations', 'Algebra & Linear Equations', 'Polynomials, linear and quadratic equations.', 1),
  ('school-mathematics', 'geometry-and-trigonometry', 'Geometry & Trigonometry', 'Triangles, circles, and trigonometric identities.', 2),
  ('school-science', 'laws-of-motion-and-energy', 'Force, Motion & Energy', 'Newtonian mechanics, work, power, and energy.', 1),
  ('school-science', 'acids-bases-and-reactions', 'Chemical Reactions & Acids', 'Balanced equations, pH scale, and metals.', 2),
  ('school-english', 'grammar-and-comprehension', 'Grammar & Reading Comprehension', 'Tenses, active/passive voice, and passage inference.', 1),
  ('school-social-science', 'indian-constitution-and-history', 'History & Civics Foundations', 'Modern Indian history and constitutional framework.', 1),
  ('school-computer-science', 'python-and-data-basics', 'Python & Digital Computing', 'Variables, loops, Boolean logic, and SQL basics.', 1),
  ('college-quantitative-aptitude', 'percentages-profit-ratios', 'Percentages, Profit & Ratios', 'Core arithmetic speed techniques for placement rounds.', 1),
  ('college-quantitative-aptitude', 'time-work-and-speed', 'Time, Work & Distance', 'Pipes, cisterns, relative speed, and trains.', 2),
  ('college-logical-reasoning', 'deductions-and-puzzles', 'Syllogisms & Arrangements', 'Logical deduction and analytical seating puzzles.', 1),
  ('college-c-programming', 'pointers-and-memory', 'Pointers & Memory Management', 'Pointer arithmetic, arrays, and dynamic allocation.', 1),
  ('college-python', 'python-core-and-collections', 'Python Core & Collections', 'Lists, dicts, sets, generators, and time complexity.', 1),
  ('college-sql', 'joins-and-aggregations', 'SQL Joins & Grouping', 'INNER/LEFT joins, GROUP BY, HAVING, and subqueries.', 1),
  ('college-data-structures', 'trees-stacks-complexity', 'Stacks, Trees & Big-O', 'Traversals, heaps, recursion, and asymptotic analysis.', 1),
  ('college-technical-assessments', 'cs-core-os-dbms-cn', 'OS, DBMS & Networks', 'Scheduling, ACID properties, indexing, and TCP/IP.', 1)
) AS v(subject_slug, slug, title, description, sort_order)
JOIN public.examhub_subjects s ON s.slug = v.subject_slug
ON CONFLICT (subject_id, slug) DO NOTHING;

-- 5. Seed Verified Sample Questions (Idempotent using deterministic UUIDs)
DO $$
DECLARE
  subj_math UUID;
  subj_sci UUID;
  subj_eng UUID;
  subj_soc UUID;
  subj_cs UUID;
  subj_quant UUID;
  subj_logic UUID;
  subj_c UUID;
  subj_py UUID;
  subj_sql UUID;
  subj_dsa UUID;
  subj_tech UUID;
  chap_math_alg UUID;
  chap_sci_mot UUID;
  chap_eng_gram UUID;
  chap_soc_hist UUID;
  chap_cs_py UUID;
  chap_quant_pct UUID;
  chap_logic_ded UUID;
  chap_c_ptr UUID;
  chap_py_core UUID;
  chap_sql_join UUID;
  chap_dsa_tree UUID;
  chap_tech_core UUID;
  exam_school_free UUID := '11111111-1111-4111-8111-111111111101';
  exam_school_prem UUID := '11111111-1111-4111-8111-111111111102';
  exam_college_free UUID := '22222222-2222-4222-8222-222222222201';
  exam_college_place UUID := '22222222-2222-4222-8222-222222222202';
  q_id UUID;
BEGIN
  SELECT id INTO subj_math FROM public.examhub_subjects WHERE slug = 'school-mathematics';
  SELECT id INTO subj_sci FROM public.examhub_subjects WHERE slug = 'school-science';
  SELECT id INTO subj_eng FROM public.examhub_subjects WHERE slug = 'school-english';
  SELECT id INTO subj_soc FROM public.examhub_subjects WHERE slug = 'school-social-science';
  SELECT id INTO subj_cs FROM public.examhub_subjects WHERE slug = 'school-computer-science';
  SELECT id INTO subj_quant FROM public.examhub_subjects WHERE slug = 'college-quantitative-aptitude';
  SELECT id INTO subj_logic FROM public.examhub_subjects WHERE slug = 'college-logical-reasoning';
  SELECT id INTO subj_c FROM public.examhub_subjects WHERE slug = 'college-c-programming';
  SELECT id INTO subj_py FROM public.examhub_subjects WHERE slug = 'college-python';
  SELECT id INTO subj_sql FROM public.examhub_subjects WHERE slug = 'college-sql';
  SELECT id INTO subj_dsa FROM public.examhub_subjects WHERE slug = 'college-data-structures';
  SELECT id INTO subj_tech FROM public.examhub_subjects WHERE slug = 'college-technical-assessments';

  SELECT id INTO chap_math_alg FROM public.examhub_chapters WHERE slug = 'algebra-and-equations';
  SELECT id INTO chap_sci_mot FROM public.examhub_chapters WHERE slug = 'laws-of-motion-and-energy';
  SELECT id INTO chap_eng_gram FROM public.examhub_chapters WHERE slug = 'grammar-and-comprehension';
  SELECT id INTO chap_soc_hist FROM public.examhub_chapters WHERE slug = 'indian-constitution-and-history';
  SELECT id INTO chap_cs_py FROM public.examhub_chapters WHERE slug = 'python-and-data-basics';
  SELECT id INTO chap_quant_pct FROM public.examhub_chapters WHERE slug = 'percentages-profit-ratios';
  SELECT id INTO chap_logic_ded FROM public.examhub_chapters WHERE slug = 'deductions-and-puzzles';
  SELECT id INTO chap_c_ptr FROM public.examhub_chapters WHERE slug = 'pointers-and-memory';
  SELECT id INTO chap_py_core FROM public.examhub_chapters WHERE slug = 'python-core-and-collections';
  SELECT id INTO chap_sql_join FROM public.examhub_chapters WHERE slug = 'joins-and-aggregations';
  SELECT id INTO chap_dsa_tree FROM public.examhub_chapters WHERE slug = 'trees-stacks-complexity';
  SELECT id INTO chap_tech_core FROM public.examhub_chapters WHERE slug = 'cs-core-os-dbms-cn';

  -- Insert School Questions (5)
  q_id := 'aaaaaaaa-0001-4000-8000-000000000001';
  INSERT INTO public.examhub_questions (id, subject_id, chapter_id, mode, board, class_level, difficulty, prompt, explanation, marks)
  VALUES (q_id, subj_math, chap_math_alg, 'school', 'ALL', 10, 'easy',
    'If the roots of the quadratic equation x^2 - 7x + 12 = 0 are alpha and beta, what is alpha + beta?',
    'For a quadratic equation ax^2 + bx + c = 0, the sum of roots is -b/a = -(-7)/1 = 7.', 1.00)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES
    ('bbbbbbbb-0001-4000-8000-000000000001', q_id, 'A', '7', TRUE, 1),
    ('bbbbbbbb-0001-4000-8000-000000000002', q_id, 'B', '12', FALSE, 2),
    ('bbbbbbbb-0001-4000-8000-000000000003', q_id, 'C', '-7', FALSE, 3),
    ('bbbbbbbb-0001-4000-8000-000000000004', q_id, 'D', '5', FALSE, 4)
  ON CONFLICT (id) DO NOTHING;

  q_id := 'aaaaaaaa-0001-4000-8000-000000000002';
  INSERT INTO public.examhub_questions (id, subject_id, chapter_id, mode, board, class_level, difficulty, prompt, explanation, marks)
  VALUES (q_id, subj_math, chap_math_alg, 'school', 'ALL', 10, 'medium',
    'What is the value of sin(30°) + cos(60°)?',
    'sin(30°) = 1/2 and cos(60°) = 1/2, so their sum is 1/2 + 1/2 = 1.', 1.00)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES
    ('bbbbbbbb-0002-4000-8000-000000000001', q_id, 'A', '0', FALSE, 1),
    ('bbbbbbbb-0002-4000-8000-000000000002', q_id, 'B', '1', TRUE, 2),
    ('bbbbbbbb-0002-4000-8000-000000000003', q_id, 'C', 'sqrt(3)/2', FALSE, 3),
    ('bbbbbbbb-0002-4000-8000-000000000004', q_id, 'D', '2', FALSE, 4)
  ON CONFLICT (id) DO NOTHING;

  q_id := 'aaaaaaaa-0001-4000-8000-000000000003';
  INSERT INTO public.examhub_questions (id, subject_id, chapter_id, mode, board, class_level, difficulty, prompt, explanation, marks)
  VALUES (q_id, subj_sci, chap_sci_mot, 'school', 'ALL', 10, 'easy',
    'Which SI unit is used to measure electric current?',
    'Electric current is measured in amperes (A), named after Andre-Marie Ampere.', 1.00)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES
    ('bbbbbbbb-0003-4000-8000-000000000001', q_id, 'A', 'Volt', FALSE, 1),
    ('bbbbbbbb-0003-4000-8000-000000000002', q_id, 'B', 'Ohm', FALSE, 2),
    ('bbbbbbbb-0003-4000-8000-000000000003', q_id, 'C', 'Ampere', TRUE, 3),
    ('bbbbbbbb-0003-4000-8000-000000000004', q_id, 'D', 'Watt', FALSE, 4)
  ON CONFLICT (id) DO NOTHING;

  q_id := 'aaaaaaaa-0001-4000-8000-000000000004';
  INSERT INTO public.examhub_questions (id, subject_id, chapter_id, mode, board, class_level, difficulty, prompt, explanation, marks)
  VALUES (q_id, subj_eng, chap_eng_gram, 'school', 'ALL', 10, 'easy',
    'Choose the correct passive voice form of: "The students completed the project."',
    'In simple past passive voice, the structure is object + was/were + past participle + by + subject.', 1.00)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES
    ('bbbbbbbb-0004-4000-8000-000000000001', q_id, 'A', 'The project is completed by the students.', FALSE, 1),
    ('bbbbbbbb-0004-4000-8000-000000000002', q_id, 'B', 'The project was completed by the students.', TRUE, 2),
    ('bbbbbbbb-0004-4000-8000-000000000003', q_id, 'C', 'The project has completed by the students.', FALSE, 3),
    ('bbbbbbbb-0004-4000-8000-000000000004', q_id, 'D', 'The project were completed by the students.', FALSE, 4)
  ON CONFLICT (id) DO NOTHING;

  q_id := 'aaaaaaaa-0001-4000-8000-000000000005';
  INSERT INTO public.examhub_questions (id, subject_id, chapter_id, mode, board, class_level, difficulty, prompt, explanation, marks)
  VALUES (q_id, subj_cs, chap_cs_py, 'school', 'ALL', 11, 'easy',
    'In Python, which keyword is used to define a function?',
    'Functions in Python are defined using the def keyword followed by the function name and parentheses.', 1.00)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES
    ('bbbbbbbb-0005-4000-8000-000000000001', q_id, 'A', 'func', FALSE, 1),
    ('bbbbbbbb-0005-4000-8000-000000000002', q_id, 'B', 'define', FALSE, 2),
    ('bbbbbbbb-0005-4000-8000-000000000003', q_id, 'C', 'def', TRUE, 3),
    ('bbbbbbbb-0005-4000-8000-000000000004', q_id, 'D', 'function', FALSE, 4)
  ON CONFLICT (id) DO NOTHING;

  q_id := 'aaaaaaaa-0001-4000-8000-000000000006';
  INSERT INTO public.examhub_questions (id, subject_id, chapter_id, mode, board, class_level, difficulty, prompt, explanation, marks)
  VALUES (q_id, subj_soc, chap_soc_hist, 'school', 'ALL', 10, 'medium',
    'Which Article of the Indian Constitution guarantees the Right to Equality before the law?',
    'Article 14 of the Constitution of India ensures equality before the law and equal protection of the laws.', 1.00)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES
    ('bbbbbbbb-0006-4000-8000-000000000001', q_id, 'A', 'Article 14', TRUE, 1),
    ('bbbbbbbb-0006-4000-8000-000000000002', q_id, 'B', 'Article 19', FALSE, 2),
    ('bbbbbbbb-0006-4000-8000-000000000003', q_id, 'C', 'Article 21', FALSE, 3),
    ('bbbbbbbb-0006-4000-8000-000000000004', q_id, 'D', 'Article 32', FALSE, 4)
  ON CONFLICT (id) DO NOTHING;

  -- Insert College Questions (6)
  q_id := 'aaaaaaaa-0002-4000-8000-000000000001';
  INSERT INTO public.examhub_questions (id, subject_id, chapter_id, mode, college_domain, difficulty, prompt, explanation, marks)
  VALUES (q_id, subj_quant, chap_quant_pct, 'college', 'aptitude', 'easy',
    'A shopkeeper marks an item 25% above cost price and allows a 20% discount. What is the net profit or loss percentage?',
    'Let CP = 100. Marked Price = 125. Selling Price = 125 * 0.80 = 100. Thus, 0% (no profit, no loss).', 1.00)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES
    ('bbbbbbbb-0007-4000-8000-000000000001', q_id, 'A', '5% profit', FALSE, 1),
    ('bbbbbbbb-0007-4000-8000-000000000002', q_id, 'B', '4% loss', FALSE, 2),
    ('bbbbbbbb-0007-4000-8000-000000000003', q_id, 'C', 'No profit, no loss', TRUE, 3),
    ('bbbbbbbb-0007-4000-8000-000000000004', q_id, 'D', '5% loss', FALSE, 4)
  ON CONFLICT (id) DO NOTHING;

  q_id := 'aaaaaaaa-0002-4000-8000-000000000002';
  INSERT INTO public.examhub_questions (id, subject_id, chapter_id, mode, college_domain, difficulty, prompt, explanation, marks)
  VALUES (q_id, subj_logic, chap_logic_ded, 'college', 'aptitude', 'medium',
    'Find the next number in the series: 3, 8, 15, 24, 35, ?',
    'Differences between consecutive terms are +5, +7, +9, +11. Next difference is +13, so 35 + 13 = 48.', 1.00)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES
    ('bbbbbbbb-0008-4000-8000-000000000001', q_id, 'A', '46', FALSE, 1),
    ('bbbbbbbb-0008-4000-8000-000000000002', q_id, 'B', '48', TRUE, 2),
    ('bbbbbbbb-0008-4000-8000-000000000003', q_id, 'C', '49', FALSE, 3),
    ('bbbbbbbb-0008-4000-8000-000000000004', q_id, 'D', '50', FALSE, 4)
  ON CONFLICT (id) DO NOTHING;

  q_id := 'aaaaaaaa-0002-4000-8000-000000000003';
  INSERT INTO public.examhub_questions (id, subject_id, chapter_id, mode, college_domain, difficulty, prompt, explanation, marks)
  VALUES (q_id, subj_c, chap_c_ptr, 'college', 'programming', 'medium',
    'In C, which operator returns the memory address of a variable?',
    'The unary ampersand (&) operator returns the memory address of its operand.', 1.00)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES
    ('bbbbbbbb-0009-4000-8000-000000000001', q_id, 'A', '*', FALSE, 1),
    ('bbbbbbbb-0009-4000-8000-000000000002', q_id, 'B', '&', TRUE, 2),
    ('bbbbbbbb-0009-4000-8000-000000000003', q_id, 'C', '->', FALSE, 3),
    ('bbbbbbbb-0009-4000-8000-000000000004', q_id, 'D', 'sizeof', FALSE, 4)
  ON CONFLICT (id) DO NOTHING;

  q_id := 'aaaaaaaa-0002-4000-8000-000000000004';
  INSERT INTO public.examhub_questions (id, subject_id, chapter_id, mode, college_domain, difficulty, prompt, explanation, marks)
  VALUES (q_id, subj_sql, chap_sql_join, 'college', 'programming', 'medium',
    'Which SQL clause is used to filter grouped rows after aggregation?',
    'WHERE filters individual rows before grouping, whereas HAVING filters groups created by GROUP BY.', 1.00)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES
    ('bbbbbbbb-0010-4000-8000-000000000001', q_id, 'A', 'WHERE', FALSE, 1),
    ('bbbbbbbb-0010-4000-8000-000000000002', q_id, 'B', 'ORDER BY', FALSE, 2),
    ('bbbbbbbb-0010-4000-8000-000000000003', q_id, 'C', 'HAVING', TRUE, 3),
    ('bbbbbbbb-0010-4000-8000-000000000004', q_id, 'D', 'DISTINCT', FALSE, 4)
  ON CONFLICT (id) DO NOTHING;

  q_id := 'aaaaaaaa-0002-4000-8000-000000000005';
  INSERT INTO public.examhub_questions (id, subject_id, chapter_id, mode, college_domain, difficulty, prompt, explanation, marks)
  VALUES (q_id, subj_dsa, chap_dsa_tree, 'college', 'programming', 'medium',
    'What is the average-case time complexity of searching an element in a balanced Binary Search Tree (BST) with n nodes?',
    'A balanced BST has height O(log n), so search operations take O(log n) time on average.', 1.00)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES
    ('bbbbbbbb-0011-4000-8000-000000000001', q_id, 'A', 'O(1)', FALSE, 1),
    ('bbbbbbbb-0011-4000-8000-000000000002', q_id, 'B', 'O(log n)', TRUE, 2),
    ('bbbbbbbb-0011-4000-8000-000000000003', q_id, 'C', 'O(n)', FALSE, 3),
    ('bbbbbbbb-0011-4000-8000-000000000004', q_id, 'D', 'O(n log n)', FALSE, 4)
  ON CONFLICT (id) DO NOTHING;

  q_id := 'aaaaaaaa-0002-4000-8000-000000000006';
  INSERT INTO public.examhub_questions (id, subject_id, chapter_id, mode, college_domain, difficulty, prompt, explanation, marks)
  VALUES (q_id, subj_tech, chap_tech_core, 'college', 'placement', 'hard',
    'Which property of a database transaction guarantees that either all operations succeed or none are applied?',
    'Atomicity in ACID guarantees an all-or-nothing execution for database transactions.', 1.00)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES
    ('bbbbbbbb-0012-4000-8000-000000000001', q_id, 'A', 'Atomicity', TRUE, 1),
    ('bbbbbbbb-0012-4000-8000-000000000002', q_id, 'B', 'Isolation', FALSE, 2),
    ('bbbbbbbb-0012-4000-8000-000000000003', q_id, 'C', 'Durability', FALSE, 3),
    ('bbbbbbbb-0012-4000-8000-000000000004', q_id, 'D', 'Consistency', FALSE, 4)
  ON CONFLICT (id) DO NOTHING;

  -- 6. Seed Starter Examinations
  INSERT INTO public.examhub_examinations (
    id, slug, title, description, mode, exam_kind, board, class_level, subject_id,
    duration_minutes, total_questions, marks_per_question, negative_marks_per_wrong,
    randomize_questions, randomize_options, access_tier, is_published
  )
  VALUES
    (exam_school_free, 'school-foundation-diagnostic', 'School Foundation Diagnostic Quiz (Free)',
     'A multi-subject diagnostic practice quiz for Classes 6-12 across CBSE and Tamil Nadu State Board.',
     'school', 'daily_quiz', 'ALL', 10, subj_math, 15, 5, 1.00, 0.00, TRUE, TRUE, 'free', TRUE),
    (exam_school_prem, 'class-10-stem-board-mock', 'Class 10 STEM & Humanities Mock Exam',
     'Full-style timed board practice test covering Mathematics, Science, English, and Social Science.',
     'school', 'mock', 'ALL', 10, subj_sci, 30, 6, 2.00, 0.25, TRUE, TRUE, 'premium', TRUE),
    (exam_college_free, 'college-aptitude-coding-starter', 'Aptitude & Programming Starter Assessment (Free)',
     'Timed starter test covering Quantitative Aptitude, Logical Reasoning, C, Python, and SQL.',
     'college', 'practice', NULL, NULL, subj_quant, 20, 5, 1.00, 0.00, TRUE, TRUE, 'free', TRUE),
    (exam_college_place, 'placement-readiness-mock-1', 'Placement Readiness Mock Assessment (Unofficial Practice)',
     'Comprehensive campus placement practice test with negative marking across Aptitude, DSA, SQL, and DBMS.',
     'college', 'placement_test', NULL, NULL, subj_tech, 30, 6, 2.00, 0.50, TRUE, TRUE, 'placement_pack', TRUE)
  ON CONFLICT (id) DO NOTHING;

  -- Map questions to starter examinations
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES
    (exam_school_free, 'aaaaaaaa-0001-4000-8000-000000000001', 1),
    (exam_school_free, 'aaaaaaaa-0001-4000-8000-000000000002', 2),
    (exam_school_free, 'aaaaaaaa-0001-4000-8000-000000000003', 3),
    (exam_school_free, 'aaaaaaaa-0001-4000-8000-000000000004', 4),
    (exam_school_free, 'aaaaaaaa-0001-4000-8000-000000000005', 5),
    (exam_school_prem, 'aaaaaaaa-0001-4000-8000-000000000001', 1),
    (exam_school_prem, 'aaaaaaaa-0001-4000-8000-000000000002', 2),
    (exam_school_prem, 'aaaaaaaa-0001-4000-8000-000000000003', 3),
    (exam_school_prem, 'aaaaaaaa-0001-4000-8000-000000000004', 4),
    (exam_school_prem, 'aaaaaaaa-0001-4000-8000-000000000005', 5),
    (exam_school_prem, 'aaaaaaaa-0001-4000-8000-000000000006', 6),
    (exam_college_free, 'aaaaaaaa-0002-4000-8000-000000000001', 1),
    (exam_college_free, 'aaaaaaaa-0002-4000-8000-000000000002', 2),
    (exam_college_free, 'aaaaaaaa-0002-4000-8000-000000000003', 3),
    (exam_college_free, 'aaaaaaaa-0002-4000-8000-000000000004', 4),
    (exam_college_free, 'aaaaaaaa-0002-4000-8000-000000000005', 5),
    (exam_college_place, 'aaaaaaaa-0002-4000-8000-000000000001', 1),
    (exam_college_place, 'aaaaaaaa-0002-4000-8000-000000000002', 2),
    (exam_college_place, 'aaaaaaaa-0002-4000-8000-000000000003', 3),
    (exam_college_place, 'aaaaaaaa-0002-4000-8000-000000000004', 4),
    (exam_college_place, 'aaaaaaaa-0002-4000-8000-000000000005', 5),
    (exam_college_place, 'aaaaaaaa-0002-4000-8000-000000000006', 6)
  ON CONFLICT (examination_id, question_id) DO NOTHING;
END $$;
