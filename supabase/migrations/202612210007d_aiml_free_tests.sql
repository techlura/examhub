-- TECHLURA ExamHub Migration 0007d: AIML Free Sample Tests (4 Tests, 40 Unique MCQs, 160 Options)
-- Depends on: 202612210005_anna_university_schema.sql, 202612210006_anna_university_seed.sql
-- Idempotent seed (ON CONFLICT DO NOTHING).

DO $$
DECLARE
  r2021 UUID;
  b_aiml UUID;
  s_id UUID;
  ex_id UUID;
  q_id UUID;
BEGIN
  SELECT id INTO r2021 FROM public.examhub_regulations WHERE code = 'R2021';
  SELECT id INTO b_aiml FROM public.examhub_branches WHERE code = 'AIML';

  -- AIML: Python Programming
  SELECT id INTO s_id FROM public.examhub_subjects WHERE slug = 'au-r2021-aiml-ge3151';
  ex_id := '7a4cc226-7918-43f9-8f6e-5d93f9a7059f';
  INSERT INTO public.examhub_examinations (id, slug, title, description, mode, exam_kind, subject_id, regulation_id, branch_id, duration_minutes, total_questions, marks_per_question, negative_marks_per_wrong, randomize_questions, randomize_options, access_tier, test_category, is_free_branch_sample, syllabus_verified, is_published)
  VALUES (ex_id, 'au-r2021-aiml-free-python', 'Python Programming', 'Free AI&ML diagnostic test on GE3151 Python Programming (10 MCQs, 15 mins).', 'college', 'practice', s_id, r2021, b_aiml, 15, 10, 1.00, 0.00, TRUE, TRUE, 'free', 'free_sample', TRUE, TRUE, TRUE)
  ON CONFLICT (slug) DO NOTHING;
  q_id := 'a8399e09-6747-4a7b-8b37-b4ac37bb35c0';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'Which Python construct creates a concise anonymous single-expression function?', 'lambda arguments: expression creates an inline anonymous function.', 1.00, 0.00, 'original', 'verified', '7a1c7cfa91fae3a2e00ee3a72653085b47d5e65d4ad873b67c9cabf984c7c59c', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('1810733c-86fc-4a59-8d4e-8a89d583ebbc', q_id, 'A', 'def', FALSE, 1), ('5a7dcef0-4b1d-4b39-8cd2-0d33d5ccd0cf', q_id, 'B', 'lambda', TRUE, 2), ('625fb0d1-7939-49d6-88bf-201ae06be737', q_id, 'C', 'yield', FALSE, 3), ('00030422-7306-49b5-8f1c-5c2fd16a9e21', q_id, 'D', 'class', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 1) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'a777854b-1641-40cc-877f-83e8b09cb244';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'What is the output of `set([1, 2, 3]) & set([2, 3, 4])` in Python?', 'The & operator computes set intersection: {2, 3}.', 1.00, 0.00, 'original', 'verified', '0e43569840e2218dcf17748e78764b899c4af188bda42d9ebe872b2fe92beeec', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('d1123f64-e6eb-4ed3-8d6a-393e0583ccb6', q_id, 'A', '{1, 4}', FALSE, 1), ('40e9663e-b6c5-4d16-83fc-fa07ea38f7a7', q_id, 'B', '{2, 3}', TRUE, 2), ('83be67b5-c1a2-4e83-8d7e-67fc503a6b0c', q_id, 'C', '{1, 2, 3, 4}', FALSE, 3), ('2aa6b6d6-3a17-4eee-8cb7-c2f168c345fe', q_id, 'D', 'Error', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 2) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '4e0fc729-e058-4bd1-8b56-ad02499861b3';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'In Python, what does `isinstance(True, int)` evaluate to?', 'In Python, bool is a subclass of int, so isinstance(True, int) is True.', 1.00, 0.00, 'original', 'verified', '45353514a7b8fb18ced589dacd91430f769d9cd440ee3c337ef245a7acd4c84c', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('72919ab8-b684-4597-8c5d-b0464b69cf8e', q_id, 'A', 'False', FALSE, 1), ('65178c01-6945-4298-8d7c-970b803aead8', q_id, 'B', 'True', TRUE, 2), ('b1e6178f-c22e-450a-83b5-6c2d33c7f43f', q_id, 'C', 'Raises TypeError', FALSE, 3), ('7b3d5623-db0d-47e3-87e1-d3d435820ca7', q_id, 'D', 'None', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 3) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '65809594-86a7-4526-863b-f4f3f8594151';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'Which Python standard module serializes and deserializes JSON data?', 'The built-in json module provides dumps/loads and dump/load.', 1.00, 0.00, 'original', 'verified', '8c9a0c593a0e7033d0ee71b7226406ceddabf5e4b2f5f7ef95e19143b121dddc', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('9dd09127-f6bb-4997-86ba-dbc80f3684d6', q_id, 'A', 'csv', FALSE, 1), ('4f8b7157-4ed9-40cd-87ca-c4a6e3949e06', q_id, 'B', 'json', TRUE, 2), ('586095a8-e98e-4292-8c91-1ab05e94668d', q_id, 'C', 'math', FALSE, 3), ('5e53ec59-67c2-429e-8b93-18c5a84a9d20', q_id, 'D', 'os', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 4) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'f04992db-fc2a-4d9d-801c-65b0966b4195';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'What is the difference between `==` and `is` in Python?', '== checks value equality, whereas `is` checks whether two references point to the exact same object.', 1.00, 0.00, 'original', 'verified', 'b50cbbfd3113af59de166c991c74fcc3ff4b361bc41613033974a9c5a1cc8f21', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('a47bfc2e-def9-4df3-848a-6b51eb00381e', q_id, 'A', 'No difference', FALSE, 1), ('b173611b-c2d4-4022-8ffc-fd218405d96d', q_id, 'B', '== compares values; is compares object identity (memory reference)', TRUE, 2), ('5bd1915e-a030-40fc-80f5-91c12f706725', q_id, 'C', 'is compares values; == compares memory', FALSE, 3), ('ee9d5d91-4d30-4a92-84fe-17434e60fad5', q_id, 'D', '== works only for integers', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 5) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '929eb52b-f004-4aea-821f-f8abff151a4f';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'What does `dict.get(''k'', 0)` return when key `''k''` is not in `dict`?', 'dict.get(key, default) safely returns the specified default (0) instead of raising KeyError.', 1.00, 0.00, 'original', 'verified', '7d77602e885c6d183dcdbca84f13aa46a945b25e4f944b104c379070566e1fc4', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('229bc726-48d4-46e0-8240-68f936f2c5cf', q_id, 'A', 'Raises KeyError', FALSE, 1), ('988d43d2-1369-40e7-8846-5dd782b2ebc5', q_id, 'B', 'None', FALSE, 2), ('ddf0d54b-453d-4c32-8252-d8b3389d4510', q_id, 'C', '0', TRUE, 3), ('a98bdf7b-d15e-4686-8ff3-715bbd2bdca3', q_id, 'D', 'False', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 6) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '9ece0845-40a9-42d6-8613-0978612d751d';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'In NumPy, what does broadcasting allow?', 'Broadcasting automatically expands compatible dimensions during element-wise NumPy operations.', 1.00, 0.00, 'original', 'verified', '4ba9e0a6f78e64f1d79d3fc6d3d29bdd5368f7370af5e64bf4a209f1a38711f5', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('e808f3cf-79cc-4b49-8a29-97aebcd191e6', q_id, 'A', 'Sending HTTP packets', FALSE, 1), ('5b989e27-8f59-4ad1-8658-be1b9f7924dc', q_id, 'B', 'Arithmetic operations on arrays of compatible but different shapes', TRUE, 2), ('006b84c7-4190-48af-8675-bf63371c145a', q_id, 'C', 'Sorting strings alphabetically', FALSE, 3), ('f243ad1f-a51c-431b-84fc-8704c89a814f', q_id, 'D', 'Compiling C code', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 7) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'd6bb50a8-6d9b-4d89-8f49-7b21be1ac4a4';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'Which Python statement skips the remainder of the current loop iteration and proceeds to the next one?', 'continue jumps to the next iteration, while break exits the loop.', 1.00, 0.00, 'original', 'verified', '9522ac92e43a18a0c796be1469ded08004f4545b9c6f37d8e1ab10d09b73b3ae', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('90310c5e-bf3b-4b67-8d16-3b043a755236', q_id, 'A', 'break', FALSE, 1), ('9eb0a455-80c9-459e-80b0-315d5522175b', q_id, 'B', 'continue', TRUE, 2), ('69322e2e-f233-4cb7-806e-4fdf31f807cf', q_id, 'C', 'pass', FALSE, 3), ('7aeb18e3-405f-4178-894d-e5dee7f5b9a7', q_id, 'D', 'return', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 8) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '42b9a177-d85d-42c4-8e2d-8f68bbf6398a';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'What is the output of `''ai-ml''.split(''-'')`?', 'str.split(''-'') splits on ''-'' and returns a list [''ai'', ''ml''].', 1.00, 0.00, 'original', 'verified', '8678cc2c313afccad25181727ab3e154b3ec20eb52af86c173dd6f5296cde51c', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('6fa63000-7e1c-4fb3-82a9-9bb31dcd2cff', q_id, 'A', '[''ai'', ''ml'']', TRUE, 1), ('1fa8ee51-a636-40fa-8c9d-d65ec94656d6', q_id, 'B', '(''ai'', ''ml'')', FALSE, 2), ('c927a3aa-878d-45cf-8782-9860e8eb9f85', q_id, 'C', '''aiml''', FALSE, 3), ('bbbe2457-1073-43a2-8ba3-eb861e1957c7', q_id, 'D', '[''ai-ml'']', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 9) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '76a2c396-fdee-4e6c-8a96-528d5a33233e';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'Which method adds all elements from another list onto the end of an existing Python list?', 'extend(iterable) appends each element individually, whereas append(x) adds x as a single item.', 1.00, 0.00, 'original', 'verified', '84a8df0fcf0128c305987f3595a2b6fdce571f231dc8024265717e4cbbf45056', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('ca8a7dcd-5ce2-4d65-842e-cb0ac2adf4c0', q_id, 'A', 'append()', FALSE, 1), ('a7de23b9-1180-4a85-8a41-32ffa7543d56', q_id, 'B', 'extend()', TRUE, 2), ('6a932213-0231-421f-8658-39ca3052ef15', q_id, 'C', 'insert()', FALSE, 3), ('abbb3ce7-e4c4-4c75-8d4b-1d1cb86f1246', q_id, 'D', 'pop()', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 10) ON CONFLICT (examination_id, question_id) DO NOTHING;

  -- AIML: Mathematics for Machine Learning
  SELECT id INTO s_id FROM public.examhub_subjects WHERE slug = 'au-r2021-aiml-ma3391';
  ex_id := '9e1cc5cd-98fe-48d4-8f9b-6a22ed2fb62f';
  INSERT INTO public.examhub_examinations (id, slug, title, description, mode, exam_kind, subject_id, regulation_id, branch_id, duration_minutes, total_questions, marks_per_question, negative_marks_per_wrong, randomize_questions, randomize_options, access_tier, test_category, is_free_branch_sample, syllabus_verified, is_published)
  VALUES (ex_id, 'au-r2021-aiml-free-math', 'Mathematics for Machine Learning', 'Free AI&ML diagnostic test covering Linear Algebra, Calculus & MA3391 Probability (10 MCQs, 15 mins).', 'college', 'practice', s_id, r2021, b_aiml, 15, 10, 1.00, 0.00, TRUE, TRUE, 'free', 'free_sample', TRUE, TRUE, TRUE)
  ON CONFLICT (slug) DO NOTHING;
  q_id := '2530fd07-4f54-4dc1-85c4-dc71f81949a9';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'For a square matrix A, an eigenvector v and eigenvalue lambda satisfy which equation?', 'By definition, A v = lambda v for non-zero eigenvector v.', 1.00, 0.00, 'original', 'verified', '35765a46d3b344d0376809f6726cdb31e89baddf3a8586f2494c84f6ad3cb62d', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('d0ab404e-ae1a-4bde-8b3f-2c01482b1a53', q_id, 'A', 'Av = lambda * v', TRUE, 1), ('83528509-7bf6-44b6-839a-3e03a16ad4b7', q_id, 'B', 'A + v = lambda', FALSE, 2), ('efd9fd2f-25a5-43ba-8b1a-d73126e78f61', q_id, 'C', 'v^T A = 0', FALSE, 3), ('8b333f35-456c-40a3-8d02-ab23726d2ed5', q_id, 'D', 'det(A) = lambda', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 1) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'a95ed9ff-33bb-496a-8513-b9721f84e250';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'What is the dot product of orthogonal vectors u = [3, -4] and v = [4, 3]?', 'u · v = 3*4 + (-4)*3 = 12 - 12 = 0 (orthogonal).', 1.00, 0.00, 'original', 'verified', '5e043415a09c7f4e2784f987496ef86cf71b968f52d388b4326eeda1c00c8179', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('07b4f9ad-e4b1-4bfa-8894-fb46724bc80a', q_id, 'A', '25', FALSE, 1), ('fb8cdaaa-4744-44aa-8112-3526176c44f1', q_id, 'B', '1', FALSE, 2), ('24ed5a3c-83a6-4428-86b8-13cf922b9be0', q_id, 'C', '0', TRUE, 3), ('f6e5889b-2b13-4cfa-8fce-a6e9674f1f48', q_id, 'D', '-1', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 2) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '9bb4daa9-2b22-495f-8099-188288fe0f08';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'Which calculus vector points in the direction of steepest ascent of a differentiable scalar loss function?', 'The gradient vector points in the direction of greatest rate of increase; gradient descent moves opposite (-∇f).', 1.00, 0.00, 'original', 'verified', '0408b9897bbc52a67776660f5fdc1ab798c8449fac3dd968e26b5a87e49b0f97', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('9ce627c8-c653-462d-881d-7e60fea831cd', q_id, 'A', 'Hessian', FALSE, 1), ('5a78e2ec-52ea-440d-8261-7b0c5fc106f2', q_id, 'B', 'Gradient (∇f)', TRUE, 2), ('1a7efcc3-66e6-4f31-82e4-7b8194120d16', q_id, 'C', 'Determinant', FALSE, 3), ('fb3db7b2-f278-460d-8340-e45625965703', q_id, 'D', 'Eigenvalue', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 3) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '6a10884b-e787-4dcb-8b65-9205dd3d049f';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'What is the L2 (Euclidean) norm of the vector x = [3, 4]?', '||x||_2 = sqrt(3^2 + 4^2) = sqrt(25) = 5.', 1.00, 0.00, 'original', 'verified', '772a1b70ab67afda9fed4bbc2525d9a7fa2d79f8f440bf16cd2bda6b74194c5b', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('5be976a0-8372-4b3c-8dea-2884067ce871', q_id, 'A', '7', FALSE, 1), ('baad5206-ad71-4cef-8ef0-b23c4d9560da', q_id, 'B', '5', TRUE, 2), ('f7e4ec36-f194-4fd3-82fd-fd547a1f81f9', q_id, 'C', '12', FALSE, 3), ('14402196-c08d-41db-8dfb-1a1e0802339e', q_id, 'D', '25', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 4) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'bc614309-64b5-4841-8194-f2ef7f8996e5';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'In Singular Value Decomposition (SVD), an m x n matrix A is factored into:', 'SVD decomposes A into orthogonal U, diagonal singular values Σ, and orthogonal V^T.', 1.00, 0.00, 'original', 'verified', '746bca02fc04ec09155f5386230972f4c93d5844479aaeebe01d47bcb45bab21', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('622d1f14-7cf4-4afb-87cf-de03bb8188c7', q_id, 'A', 'A = L U', FALSE, 1), ('9635cb6c-08ad-4e28-8f60-60f04efe71e8', q_id, 'B', 'A = U Σ V^T', TRUE, 2), ('4349d259-d7f9-4c34-83c4-4d9296b482ff', q_id, 'C', 'A = Q R', FALSE, 3), ('adc3fbe8-3992-44f3-816d-6d86862fcde7', q_id, 'D', 'A = P D', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 5) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '0a890535-6e7b-44ef-8435-8db7a9f4a014';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'hard', 'When is a differentiable scalar function f(x) guaranteed to be convex on R^n if twice differentiable?', 'A twice-differentiable function is convex iff its Hessian is positive semidefinite across its domain.', 1.00, 0.00, 'original', 'verified', '14c40063c71e9a227ec86685e59a9167399c9a8a623ebd5a54b0966b4ce88d25', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('41832f87-3eca-4f22-8908-2d9833090319', q_id, 'A', 'Gradient is zero', FALSE, 1), ('dbbecfb5-2804-45e9-8768-edfbb7b9173c', q_id, 'B', 'Hessian matrix is positive semidefinite everywhere', TRUE, 2), ('5b84b3a8-9f72-4a91-8ebb-027097dcff92', q_id, 'C', 'Determinant is negative', FALSE, 3), ('8bcaf641-839d-4b5a-8dbc-9accb05292dc', q_id, 'D', 'Trace is zero', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 6) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '6aad8b95-9c90-4135-8535-26af866c01b2';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'If P(A) = 0.6, P(B|A) = 0.5, what is the joint probability P(A ∩ B)?', 'By the product rule, P(A ∩ B) = P(B|A) * P(A) = 0.5 * 0.6 = 0.3.', 1.00, 0.00, 'original', 'verified', '0ae61190386a05abd25f63fb1aac09cdffa52c5fe869082acf1b87c21a139880', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('e7d497a9-cbc6-4a7e-8d34-7ad80538ce7a', q_id, 'A', '0.1', FALSE, 1), ('19a3a2c5-b48f-4743-8868-7470efaa71ef', q_id, 'B', '0.3', TRUE, 2), ('f4a5e4fd-8ae3-4331-8aa7-949f5375cb7e', q_id, 'C', '0.83', FALSE, 3), ('6f799389-1cb3-4ac4-8ad8-cd45cb8c94b7', q_id, 'D', '1.1', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 7) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '2b73d828-e370-4283-8c93-3ecb8d484493';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'What is the matrix transpose property for `(AB)^T`?', 'The transpose of a product reverses the order: (AB)^T = B^T A^T.', 1.00, 0.00, 'original', 'verified', '7d1ee4c6dc94837f9eb21cdbec0987f01f1a5e620cfc9eb524db2ceb79cf30ad', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('7924e97a-20f0-429b-8768-6c1b8bffa029', q_id, 'A', 'A^T B^T', FALSE, 1), ('21bf3e43-956c-49e5-8230-d778f4e4910f', q_id, 'B', 'B^T A^T', TRUE, 2), ('e72f26c7-bb6b-4d16-8c3e-6850b53a7f17', q_id, 'C', '(A + B)^T', FALSE, 3), ('1759a018-dd38-4b48-8334-92a0c2b76524', q_id, 'D', 'A B', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 8) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '0b29ea32-6715-4041-81d6-34c5940ca889';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'In Principal Component Analysis (PCA), principal components correspond to eigenvectors of which matrix?', 'PCA finds orthogonal directions of maximum variance via eigendecomposition of the covariance matrix.', 1.00, 0.00, 'original', 'verified', '25f3934b65d358f86f90c4e34d0a1f3301263d534fd15c48ec552880f475d499', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('9254f076-5907-4704-83f0-2a9e3513f2e8', q_id, 'A', 'Adjacency matrix', FALSE, 1), ('6de53ad8-30a6-497e-8e6b-275d3b82c63a', q_id, 'B', 'Covariance matrix of centered data', TRUE, 2), ('c15c9f27-94d9-4731-874d-d6db63c4464c', q_id, 'C', 'Identity matrix', FALSE, 3), ('6c9ecc7d-0b76-42a3-888b-34222436ef04', q_id, 'D', 'Confusion matrix', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 9) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'cf4de5fb-5dba-4529-8279-4b0fca3b743f';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'What is the derivative of the sigmoid function σ(z) = 1 / (1 + e^-z)?', 'The logistic sigmoid satisfies σ''(z) = σ(z)(1 - σ(z)).', 1.00, 0.00, 'original', 'verified', 'b93330b89bf58d82fa204e70ed141841ee055e5c25311bd14e71b733f7c742ea', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('ac72ce76-ced4-43dd-8725-c6fb36198920', q_id, 'A', 'σ(z) * (1 - σ(z))', TRUE, 1), ('9faec183-07ff-4a6b-8b4a-c1c8d103ffab', q_id, 'B', '1 - σ(z)', FALSE, 2), ('00c5319f-1bb5-458f-8d80-96d7c2b52b23', q_id, 'C', 'e^-z', FALSE, 3), ('94e33a66-9f78-416d-8076-bfb72bc56add', q_id, 'D', 'ln(σ(z))', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 10) ON CONFLICT (examination_id, question_id) DO NOTHING;

  -- AIML: Data Structures
  SELECT id INTO s_id FROM public.examhub_subjects WHERE slug = 'au-r2021-aiml-ad3251';
  ex_id := '182b4dc5-74a9-400b-85fb-b4bff0affff6';
  INSERT INTO public.examhub_examinations (id, slug, title, description, mode, exam_kind, subject_id, regulation_id, branch_id, duration_minutes, total_questions, marks_per_question, negative_marks_per_wrong, randomize_questions, randomize_options, access_tier, test_category, is_free_branch_sample, syllabus_verified, is_published)
  VALUES (ex_id, 'au-r2021-aiml-free-ds', 'Data Structures', 'Free AI&ML diagnostic test on AD3251 Data Structures Design (10 MCQs, 15 mins).', 'college', 'practice', s_id, r2021, b_aiml, 15, 10, 1.00, 0.00, TRUE, TRUE, 'free', 'free_sample', TRUE, TRUE, TRUE)
  ON CONFLICT (slug) DO NOTHING;
  q_id := 'a6b3b88c-ce9e-43c5-8595-2a4ab1fbaff7';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'Which data structure allows O(1) push and pop from the top and is used internally by function call frames?', 'Call stacks store return addresses and local variables in LIFO order.', 1.00, 0.00, 'original', 'verified', '2753346f794379d99e62796a119b8bf8daf3a36e71b7058b7e625af74879d6cc', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('1e11884e-d864-4817-8042-a5fdf9015ca7', q_id, 'A', 'Queue', FALSE, 1), ('0db1edf5-6250-494d-80c1-c716b618a323', q_id, 'B', 'Stack', TRUE, 2), ('a9f51bfc-a6c4-44e0-8039-663ceb4ec85c', q_id, 'C', 'Binary Heap', FALSE, 3), ('9ec48f99-2a17-4eca-8110-e8e9c9e91e6a', q_id, 'D', 'Trie', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 1) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '113a3c8b-c150-4361-82e7-91ac7a1730c0';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'Which traversal of a binary tree prints nodes level by level from root downward?', 'Level-order traversal visits depth 0, then depth 1, etc. using a queue.', 1.00, 0.00, 'original', 'verified', '90ec435071c14076b6fd463bafdd5da3d046dd15cfd89fcd6ed34d15d325afc7', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('7806561c-61ea-494d-80f6-6bdbf3142abe', q_id, 'A', 'Preorder', FALSE, 1), ('63080d7c-fcc3-4d9a-8c85-e6e27861abab', q_id, 'B', 'Inorder', FALSE, 2), ('2d3d6204-6c68-4f7f-868a-052dc1031902', q_id, 'C', 'Postorder', FALSE, 3), ('bf03653c-95d4-4c6c-891e-32b833383669', q_id, 'D', 'Level-order (BFS)', TRUE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 2) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '24fc50dc-2322-4d37-8aa9-d581ff85bf7e';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'What is the worst-case time complexity of inserting an element at the head of a singly linked list?', 'Updating the new node''s next pointer and head pointer takes constant O(1) time.', 1.00, 0.00, 'original', 'verified', '330007f19c54038db9e85162a6a398454ce691dd87b34e0229b8fdb5e264dbc6', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('88cb3519-24d2-41b4-8a9d-b6524154e445', q_id, 'A', 'O(1)', TRUE, 1), ('eb0c94a0-0c99-4198-8289-5d197db9566d', q_id, 'B', 'O(log n)', FALSE, 2), ('47158adb-2ca1-47f4-8620-4b263fe6a17c', q_id, 'C', 'O(n)', FALSE, 3), ('ab9117c3-0e19-499b-84bf-39be713fc79d', q_id, 'D', 'O(n log n)', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 3) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'be080540-da67-4a75-8b73-7457a94af081';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'In a binary tree, what is a node with zero children called?', 'Nodes with out-degree 0 (no children) are leaf nodes.', 1.00, 0.00, 'original', 'verified', 'd11c6016d3979f246147def35a7c267f90354ce9e671dbd270063ebcbe93a90c', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('16321604-f8db-4136-8a89-ed1e65201734', q_id, 'A', 'Root node', FALSE, 1), ('9096c67b-2921-4204-826a-1d6adeb37286', q_id, 'B', 'Internal node', FALSE, 2), ('fbfe77c7-4405-4464-8cc8-d4954003bf17', q_id, 'C', 'Leaf node', TRUE, 3), ('98f9983d-79fe-4178-826d-c471c8f3ac67', q_id, 'D', 'Sibling node', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 4) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '9ba818bf-2566-47c3-84aa-a2a4df183c08';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'Which data structure efficiently retrieves words sharing a common prefix (e.g., autocomplete)?', 'A Trie branches by characters, enabling O(L) prefix lookups where L is prefix length.', 1.00, 0.00, 'original', 'verified', '9cdfc30a279e71e12abb104a44f2bf096a6895e1d0de7717706f95608d437c4f', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('a7756d46-2135-4f1a-824f-85d6bd80eca3', q_id, 'A', 'Stack', FALSE, 1), ('5fa3d38b-efd4-47cd-820d-2ebee4d33f17', q_id, 'B', 'Trie (Prefix Tree)', TRUE, 2), ('92b063f6-83e2-4022-8527-501eceae5589', q_id, 'C', 'Circular Queue', FALSE, 3), ('7adfe1a2-8b64-4f33-8b3c-d8db0516520b', q_id, 'D', 'Matrix', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 5) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '34b0eda1-385a-455c-8a32-5c802c1764f9';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'What is the time complexity of finding the minimum value in an unsorted array of n integers?', 'Every element must be inspected at least once when the array is unsorted: Theta(n).', 1.00, 0.00, 'original', 'verified', 'cb8e440de2e8fecbbdcaf6e9806208b6437f85b83bb0f2d225372273f0187644', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('f07f78b9-42c4-44bd-88b8-b872c47da8e8', q_id, 'A', 'O(1)', FALSE, 1), ('4ed2a5f2-0c9b-43d5-89b4-7cfb78f0f6d9', q_id, 'B', 'O(log n)', FALSE, 2), ('8059b206-e830-4eaa-8909-ac989878478c', q_id, 'C', 'O(n)', TRUE, 3), ('22a9504a-7c1c-4a87-89ef-917ba2bdb4db', q_id, 'D', 'O(n^2)', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 6) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '945b84d8-d740-45bf-86f0-861d4ef7b3c5';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'Which sorting algorithm repeatedly selects the smallest remaining element and swaps it into position?', 'Selection Sort finds the minimum in the unsorted suffix and places it at the front.', 1.00, 0.00, 'original', 'verified', 'b55eeb40ba0d0eab6fa6c85555966df7a568d852802f495edecd61f79b103b42', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('4b64deda-0d32-4dd5-8d37-c9578f83dd66', q_id, 'A', 'Insertion Sort', FALSE, 1), ('1cbf52ca-42a8-48d1-86aa-21334fb178b6', q_id, 'B', 'Selection Sort', TRUE, 2), ('1c1ab34e-06a0-4ff4-88e7-49bf71825031', q_id, 'C', 'Merge Sort', FALSE, 3), ('d0f9594a-2549-4180-8c8f-9859c9f00988', q_id, 'D', 'Radix Sort', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 7) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'c5d63955-e771-486d-8a22-62dd569a088a';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'In a graph, what is a cycle that visits every vertex (or edge)? Specifically, a tree is best described as:', 'By definition, a tree is connected and contains no cycles.', 1.00, 0.00, 'original', 'verified', 'c63be4f4d97f4b0c0a8c78df2fefcfcdac6a9726fb6797462e3f3c390e5bab46', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('5bb9032c-be1e-4ad7-84a5-626707b0fca3', q_id, 'A', 'A complete graph', FALSE, 1), ('298d66c9-c1ea-4ef7-85d4-c53555433142', q_id, 'B', 'A connected acyclic undirected graph', TRUE, 2), ('e1efbaf2-884e-4674-8227-6cd66d8df0a2', q_id, 'C', 'A directed graph with self-loops', FALSE, 3), ('29039835-f3f5-41f2-870d-121369721078', q_id, 'D', 'A disconnected graph', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 8) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'cd3e71b0-4e18-441b-8c8f-7c44e6a6e49c';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'What data structure is used to implement a Priority Queue with O(log n) insert and extract-min?', 'A Binary Heap supports O(log n) insertion and O(log n) extraction of the top-priority item.', 1.00, 0.00, 'original', 'verified', '72cd6bd340324152e09008a8703e959d9c76200254b08864aecdaea80fb17400', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('6fa1ecc1-6927-46e1-8258-77f6719f4070', q_id, 'A', 'Linked List', FALSE, 1), ('78af692f-26e5-4d1b-817a-4eb5da41d7aa', q_id, 'B', 'Binary Heap', TRUE, 2), ('daf38bfd-9b45-4026-8954-6c32a4d98779', q_id, 'C', 'Hash Table', FALSE, 3), ('e5bd1dbf-5072-4322-8a76-79749abb4d17', q_id, 'D', 'Stack', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 9) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'd3e51788-ed2a-4aba-82bd-bb4c360a375c';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'What is the amortized time complexity of appending to a Python dynamic array (`list.append()`)?', 'Geometric resizing gives O(1) amortized cost per append.', 1.00, 0.00, 'original', 'verified', 'f757220a0511a528f69d09cc2011070799b20fb8b91359db6be11bf79a369ae5', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('0bfbe35c-2bf7-449a-8085-b5861f350605', q_id, 'A', 'O(1)', TRUE, 1), ('bbd55db4-322a-4748-85a5-b8a7fcfedc3b', q_id, 'B', 'O(log n)', FALSE, 2), ('6f7f6589-4e69-4d5c-8796-9b1dc96f2f55', q_id, 'C', 'O(n)', FALSE, 3), ('3490230e-795b-4adc-8c70-973e34868c78', q_id, 'D', 'O(n^2)', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 10) ON CONFLICT (examination_id, question_id) DO NOTHING;

  -- AIML: Machine Learning Fundamentals
  SELECT id INTO s_id FROM public.examhub_subjects WHERE slug = 'au-r2021-aiml-al3451';
  ex_id := 'e95a9a89-1020-4e11-8ebc-f0d8b0ce75bc';
  INSERT INTO public.examhub_examinations (id, slug, title, description, mode, exam_kind, subject_id, regulation_id, branch_id, duration_minutes, total_questions, marks_per_question, negative_marks_per_wrong, randomize_questions, randomize_options, access_tier, test_category, is_free_branch_sample, syllabus_verified, is_published)
  VALUES (ex_id, 'au-r2021-aiml-free-ml', 'Machine Learning Fundamentals', 'Free AI&ML diagnostic test on AL3451 Machine Learning (10 MCQs, 15 mins).', 'college', 'practice', s_id, r2021, b_aiml, 15, 10, 1.00, 0.00, TRUE, TRUE, 'free', 'free_sample', TRUE, TRUE, TRUE)
  ON CONFLICT (slug) DO NOTHING;
  q_id := '2169b43b-04b3-47f8-8b24-c1a3c445677e';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'Which type of machine learning trains a model using labeled input-output pairs?', 'Supervised learning maps features X to known target labels y.', 1.00, 0.00, 'original', 'verified', '5b52a2c4da5b0bbee73c42e019db6e80ed162944e43857fe7aef47dbea48a21d', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('66310781-d23e-42c4-8f53-bcf922e9c7f4', q_id, 'A', 'Unsupervised learning', FALSE, 1), ('0a78bd97-4637-40f6-87ae-fc38f7ff7e75', q_id, 'B', 'Supervised learning', TRUE, 2), ('3fe7eaf2-b4b6-4482-87cd-3fa6dec6a37d', q_id, 'C', 'Reinforcement learning', FALSE, 3), ('82bb7d77-ac1d-4b0d-8243-0af5816a6d97', q_id, 'D', 'Clustering', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 1) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '9aac3838-760a-41ee-8d85-0df74c899c4d';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'When a model achieves 99% accuracy on training data but only 55% on unseen test data, what has occurred?', 'Overfitting captures training noise and fails to generalize to unseen validation/test data.', 1.00, 0.00, 'original', 'verified', '77cbef7f1fed3ac87cfeb6c0af2f8289585abeed5680be1693058f27fd1ef529', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('2877dd6e-199a-48f1-865c-37ea38c9ec97', q_id, 'A', 'Underfitting', FALSE, 1), ('e41a0604-798f-4862-81a3-2562f8642980', q_id, 'B', 'Overfitting', TRUE, 2), ('f3978bf6-a35f-4717-8768-bda7baa35884', q_id, 'C', 'Data normalization', FALSE, 3), ('c4b53708-6a06-421c-8f3a-0b6e22339b68', q_id, 'D', 'Feature scaling', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 2) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'd48a4f68-9f1c-4aba-85a7-cef3e1e9d6a1';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'Which algorithm is commonly used for unsupervised partitioning of data into k clusters?', 'K-Means iteratively assigns points to the nearest centroid and updates centroids.', 1.00, 0.00, 'original', 'verified', 'a3aea6a1bad1fc02795438f974b19942243d57d0d243af473447c21a55288c3f', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('495fe019-3a09-42d8-89e2-2f69ff484351', q_id, 'A', 'Logistic Regression', FALSE, 1), ('e576bd27-0c8a-4756-8bf9-f68fb1101be4', q_id, 'B', 'K-Means Clustering', TRUE, 2), ('78fc9478-7c71-40fd-885b-1366f15fba5d', q_id, 'C', 'Random Forest', FALSE, 3), ('2f976aae-3dc7-4257-89dd-9c991010103f', q_id, 'D', 'Support Vector Machine', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 3) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '0065fefd-9ede-4f05-8024-7fe786252b27';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'Which evaluation metric is most informative when evaluating a classifier on a heavily imbalanced dataset (e.g., 1% positive fraud cases)?', 'Accuracy can be misleading on imbalanced classes; Precision, Recall, and F1 measure minority-class performance.', 1.00, 0.00, 'original', 'verified', '100566338800350427d75e5d29e8421379741de95b1001963d62cb26a8caba9f', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('1fd871ee-56f8-4d95-8335-0f7c51f4e482', q_id, 'A', 'Accuracy alone', FALSE, 1), ('3acf7165-202d-4e14-8371-efdb65860960', q_id, 'B', 'Precision, Recall, and F1-Score', TRUE, 2), ('23297249-f675-4e09-8370-bd46a88eaa41', q_id, 'C', 'Mean Squared Error', FALSE, 3), ('3243218d-5a2b-4e60-844c-97e2661987c3', q_id, 'D', 'R-squared', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 4) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'ebd0ccdf-4c02-4afa-82f1-7ddf0d29788e';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'In Support Vector Machines (SVM), what are support vectors?', 'Support vectors lie on or inside the margin and determine the optimal hyperplane.', 1.00, 0.00, 'original', 'verified', '1ee1c08f9148e1b54f291a5807f653470cf01b531ef7f17f7b82afa611148db6', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('29bf8f4d-c5aa-4eed-8dcf-a1f98156e6ea', q_id, 'A', 'All points far from the boundary', FALSE, 1), ('cd05bc05-2448-46b3-8939-fa87707976f2', q_id, 'B', 'Training points closest to the separating hyperplane that define the margin', TRUE, 2), ('fa8b7f23-8de5-4e74-889a-229daffe3974', q_id, 'C', 'Test set outliers', FALSE, 3), ('ba6b4fe2-b446-4417-889d-f3830da7b88c', q_id, 'D', 'Weights initialized to zero', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 5) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '38ecf261-fb76-4295-8053-1b321df643f3';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'What is the purpose of L2 regularization (Ridge penalty) in linear models?', 'Adding lambda * ||w||_2^2 shrinks coefficient magnitudes and improves generalization.', 1.00, 0.00, 'original', 'verified', '49a69b12c7734bd62d3daaaa7a077e85df472ed4de7f6e593f3bfcaa54410ffa', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('056f48cb-9983-4719-81f6-8aad1000c99e', q_id, 'A', 'Increase model variance', FALSE, 1), ('c03a78e9-8a60-41ec-87a2-d0ac7dcf4e9a', q_id, 'B', 'Penalize large weights to reduce overfitting', TRUE, 2), ('8d5baeb6-b3cd-48dc-848c-0f41b75a2323', q_id, 'C', 'Remove all features automatically', FALSE, 3), ('dbe28f2d-6a9d-4946-8954-8e5f5505906f', q_id, 'D', 'Double the learning rate', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 6) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '118eaf79-5cbf-4d49-86a3-a3a6d405b28d';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'Which ensemble technique trains multiple decision trees independently on bootstrap samples and averages/votes their predictions?', 'Random Forest uses bagging (bootstrap aggregating) with random feature subsets to reduce variance.', 1.00, 0.00, 'original', 'verified', '1a7ca3401e87f99c5b9eeae28999b4822a469ca5a0fc4ad666394ab2462a0d9c', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('1ab7d95e-1c09-4522-8bb0-8f69ef071263', q_id, 'A', 'AdaBoost', FALSE, 1), ('af140e8c-bf54-4133-81c8-71f07c840704', q_id, 'B', 'Random Forest (Bagging)', TRUE, 2), ('f65ba6e5-83fc-47a4-8b5b-272123b8ade9', q_id, 'C', 'K-Nearest Neighbors', FALSE, 3), ('a2ad0d0f-b0c4-4ee0-8b29-3b1ec9228765', q_id, 'D', 'Linear Discriminant Analysis', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 7) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '0508e739-99ca-4e73-8807-35e63753bf47';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'What is k-fold cross-validation used for?', 'k-fold CV splits data into k folds so every sample is validated once without leaking test data.', 1.00, 0.00, 'original', 'verified', 'd752e743b21c00afc41afb99d012c282b8d0806cd4b6fee1bbcbe536e7ca3e05', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('dc9664a2-a9db-499f-83ea-1d3564349ad8', q_id, 'A', 'Speeding up GPU matrix multiplication', FALSE, 1), ('261e7999-1b5f-4323-8c4f-aa805eefe6fc', q_id, 'B', 'Reliably estimating generalization performance and tuning hyperparameters', TRUE, 2), ('c3824c1b-3069-4403-8760-6f4eb54e1967', q_id, 'C', 'Deleting duplicate rows', FALSE, 3), ('e1e6f6c2-6916-49ed-8904-7e2ae94c1b89', q_id, 'D', 'Encoding text tokens', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 8) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'db1fe85f-88f8-4cdd-842e-5f09f35b76e0';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'Which loss function is standard for binary classification with Logistic Regression?', 'Logistic regression minimizes negative log-likelihood / binary cross-entropy.', 1.00, 0.00, 'original', 'verified', '0acfd0b022343bd1e8d0cc8177702f3674c82fe2790141c38b7377bbc30eca69', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('4c3b143e-a767-4875-8ccf-183a1b842e53', q_id, 'A', 'Mean Absolute Error', FALSE, 1), ('fb7eccc5-4e66-4afc-83a8-8f9a404313f4', q_id, 'B', 'Binary Cross-Entropy (Log Loss)', TRUE, 2), ('1829398a-d096-4d2e-8bf9-503305dfc9a8', q_id, 'C', 'Hinge Loss only', FALSE, 3), ('4f27109b-62d4-4822-812a-f33341e8740c', q_id, 'D', 'Cosine Distance', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 9) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '83a5fc76-b5c3-497c-8bce-edc90dc11571';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'In Decision Trees, which metric measures node impurity reduction when splitting on an attribute?', 'ID3/C4.5 use Information Gain (entropy) and CART uses Gini impurity.', 1.00, 0.00, 'original', 'verified', 'ca597f2ce6d8adf036f3d14ceb11cb3dd49875d4c2e20393ef49a87dcd15f20e', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('47175028-3735-4f58-86b7-d4dcc86b88a6', q_id, 'A', 'Euclidean distance', FALSE, 1), ('e4d8b2f2-ae0d-4c83-8681-9a16fdd2fe3e', q_id, 'B', 'Information Gain (Entropy) or Gini Impurity', TRUE, 2), ('fbc69749-e717-402e-84c6-a8841038071b', q_id, 'C', 'Cosine similarity', FALSE, 3), ('b9e7dd23-2f8e-478a-8836-ee0607326c55', q_id, 'D', 'Learning rate decay', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 10) ON CONFLICT (examination_id, question_id) DO NOTHING;

END $$;
