-- TECHLURA ExamHub Migration 0007c: AIDS Free Sample Tests (4 Tests, 40 Unique MCQs, 160 Options)
-- Depends on: 202612210005_anna_university_schema.sql, 202612210006_anna_university_seed.sql
-- Idempotent seed (ON CONFLICT DO NOTHING).

DO $$
DECLARE
  r2021 UUID;
  b_aids UUID;
  s_id UUID;
  ex_id UUID;
  q_id UUID;
BEGIN
  SELECT id INTO r2021 FROM public.examhub_regulations WHERE code = 'R2021';
  SELECT id INTO b_aids FROM public.examhub_branches WHERE code = 'AIDS';

  -- AIDS: Python Programming
  SELECT id INTO s_id FROM public.examhub_subjects WHERE slug = 'au-r2021-aids-ge3151';
  ex_id := '2d21bc48-3e18-4df4-8c23-e1dc575bda48';
  INSERT INTO public.examhub_examinations (id, slug, title, description, mode, exam_kind, subject_id, regulation_id, branch_id, duration_minutes, total_questions, marks_per_question, negative_marks_per_wrong, randomize_questions, randomize_options, access_tier, test_category, is_free_branch_sample, syllabus_verified, is_published)
  VALUES (ex_id, 'au-r2021-aids-free-python', 'Python Programming', 'Free AI&DS diagnostic test on GE3151 Python Programming for Data Science (10 MCQs, 15 mins).', 'college', 'practice', s_id, r2021, b_aids, 15, 10, 1.00, 0.00, TRUE, TRUE, 'free', 'free_sample', TRUE, TRUE, TRUE)
  ON CONFLICT (slug) DO NOTHING;
  q_id := 'ec2e23c1-853e-4769-8de4-fbc0bc8e0333';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'Which Python library provides vectorized multi-dimensional `ndarray` operations?', 'NumPy provides fast C-backed ndarray structures and vectorized numerical operations.', 1.00, 0.00, 'original', 'verified', '4ae60698fe33bf9918f9cc7f0663fdd69c7d20a9fc60b4bd65f483af35a5978b', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('5671baa1-a68f-44d8-8c60-14c3ca042094', q_id, 'A', 'NumPy', TRUE, 1), ('884bac18-2da9-45b4-8a1c-86ab940f2526', q_id, 'B', 'Flask', FALSE, 2), ('ae553659-bc64-4397-836b-2cd74d34d55f', q_id, 'C', 'Tkinter', FALSE, 3), ('7a031ebe-5b78-4015-81f5-139366511704', q_id, 'D', 'SQLite3', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 1) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'd6e0a38f-50d9-453a-8f15-c97439e36bfd';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'What is the output of `type((5,))` in Python?', 'A trailing comma creates a single-element tuple in Python.', 1.00, 0.00, 'original', 'verified', '45484040a4dc9599017bc2f3fec77eaec7ec0648fddbcac09ff50c81b0ef2be3', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('1b3f77ac-e59e-470e-81fb-c56eae706345', q_id, 'A', '<class ''int''>', FALSE, 1), ('cb49dbc6-5237-4de5-8a7b-c1c355bb5589', q_id, 'B', '<class ''tuple''>', TRUE, 2), ('e5d098d1-13d8-4931-89ca-892ea72eab94', q_id, 'C', '<class ''list''>', FALSE, 3), ('eb5903ea-deaf-4f5d-89a5-c6b01429cebd', q_id, 'D', '<class ''set''>', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 2) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '8d9f9897-e1b9-45bd-82d7-97c160f20a9e';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'Which Pandas method removes rows containing missing (`NaN`) values from a DataFrame?', 'dropna() drops rows or columns with NaN entries.', 1.00, 0.00, 'original', 'verified', '4456a3b35de1c37eeec7e2c1df90939754af27c230ae222fd0661b6b3127b03d', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('8ff38f92-229f-4b9a-8677-154f82ecb1ac', q_id, 'A', 'df.fillna()', FALSE, 1), ('0e613069-39be-4aaf-8861-bc27b9280911', q_id, 'B', 'df.dropna()', TRUE, 2), ('1e41fd9d-90bb-47e4-8fbd-9700bfec823e', q_id, 'C', 'df.isna()', FALSE, 3), ('745753ef-79b7-4475-813a-041735dd27a3', q_id, 'D', 'df.groupby()', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 3) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '63573bf8-d15e-4d90-8692-ed2ab454efb4';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'What does `enumerate([''a'', ''b''])` yield on iteration?', 'enumerate() yields (index, element) tuples starting from 0 by default.', 1.00, 0.00, 'original', 'verified', '418bb144a290399e422eb502e16e2509b1ec4f3ca2a81b2ab7c70a9fca2e0377', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('262359ec-8bc3-42ef-8d61-173984e5ac34', q_id, 'A', 'Only values', FALSE, 1), ('da29b146-0f76-466a-8ed7-53b7f5881474', q_id, 'B', 'Pairs of (index, value)', TRUE, 2), ('f1844752-e1be-490d-8039-e740778844ea', q_id, 'C', 'A sorted list', FALSE, 3), ('23a8bbea-9144-4246-8bcd-347fadbbb282', q_id, 'D', 'Dictionary keys', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 4) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '2ae3de6b-4601-493a-870c-c6b2bf432d86';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'What is the output of `round(3.14159, 2)` in Python?', 'round(number, 2) rounds to two decimal places: 3.14.', 1.00, 0.00, 'original', 'verified', '4bce1a2944926d9a9312a2ec2d1f680686ddfc90b4bd7d2ecc91cf29c115f875', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('faa3feec-679d-4ec5-8423-5704c8da0f93', q_id, 'A', '3.1', FALSE, 1), ('aa0c6de6-0607-4318-81ce-e910dca6e9e3', q_id, 'B', '3.14', TRUE, 2), ('47280893-c80a-4a07-86ec-a1fe204ca396', q_id, 'C', '3.15', FALSE, 3), ('197b6e33-9bd8-401c-85dd-853a47a330a7', q_id, 'D', '3', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 5) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '85835f77-cd9f-42b2-86e7-134bcc299eff';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'Which Python function applies a given function to every item of an iterable lazily?', 'map(fn, iterable) yields fn(item) lazily for each element.', 1.00, 0.00, 'original', 'verified', '66de42ae6fd63cb5db6578f84ba10b52256fca5a9e15e42af1eac6995af253f7', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('5abcf053-ce26-4953-87e0-bc9838da9036', q_id, 'A', 'filter()', FALSE, 1), ('72843007-46a8-4b56-87c6-030a80982942', q_id, 'B', 'map()', TRUE, 2), ('5a8762cb-35e2-4751-8570-553718579501', q_id, 'C', 'reduce()', FALSE, 3), ('8b78f0bb-7b8b-43d8-8ac9-e266f45f3251', q_id, 'D', 'zip()', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 6) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '6109c910-bb6c-4c89-8cad-2739822d1617';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'In Python, what does `a, *b, c = [1, 2, 3, 4, 5]` assign to `b`?', 'Extended iterable unpacking assigns middle elements to b as a list [2, 3, 4].', 1.00, 0.00, 'original', 'verified', 'f338f75cad79672c46bd0e653c2400c3cf627147a97aa88eb9873646adfa0c31', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('27ec9164-a13a-468c-8c07-b4e17e4a3da2', q_id, 'A', '2', FALSE, 1), ('b8fcf70a-66f8-464c-8aa7-76b2e9848a86', q_id, 'B', '[2, 3, 4]', TRUE, 2), ('618e0677-2d60-45b9-85db-53e23722a99d', q_id, 'C', '(2, 3, 4)', FALSE, 3), ('dc6d56de-88e2-4f3b-82e6-8db11ab25a5c', q_id, 'D', '[2, 3]', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 7) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '3fc8c718-25b7-44d4-8b12-3f0c50836925';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'Which NumPy attribute returns a tuple representing the dimensions of an array?', 'arr.shape returns the tuple of array dimensions (rows, columns, ...).', 1.00, 0.00, 'original', 'verified', 'd0fb8a3ed8acbe3cb70ecc26fd06eff7bc9ab3d2f34626f5b559139d0eae868b', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('5d392a1d-61a1-4882-881b-95fbd558c633', q_id, 'A', 'arr.dtype', FALSE, 1), ('19c50d25-fa2f-45ce-8004-9dd92ec41d17', q_id, 'B', 'arr.shape', TRUE, 2), ('1fc2e501-25f6-49ff-8117-4502678462c0', q_id, 'C', 'arr.ndim', FALSE, 3), ('df149340-6223-4fb3-8e0f-06a5ebe761da', q_id, 'D', 'arr.size', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 8) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '46313c43-cf6f-4cc3-8d32-e878c7c334c2';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'What happens if a recursive Python function lacks a base case?', 'Exceeding Python''s maximum recursion depth raises RecursionError.', 1.00, 0.00, 'original', 'verified', '65a53f873674b22b931409d066325e9f529c2e5196d87245141e658403dd1639', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('cf2e72d1-1c92-4b9a-86e2-61572f9b19c6', q_id, 'A', 'Returns None', FALSE, 1), ('2b520eee-1b4f-4811-85a8-4f7835040dbe', q_id, 'B', 'Raises RecursionError', TRUE, 2), ('d387e226-482b-4ebf-8001-4e8fab677d83', q_id, 'C', 'Runs infinitely with no error', FALSE, 3), ('94725637-2ca7-4929-81ce-1dd54e476a43', q_id, 'D', 'Converts to a loop', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 9) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'd7a048ed-abc6-47f7-80f7-a7961f8933b5';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'Which Pandas method computes summary statistics (count, mean, std, quartiles) for numeric columns?', 'df.describe() outputs count, mean, std, min, 25%, 50%, 75%, and max.', 1.00, 0.00, 'original', 'verified', 'a525ccae5f00f4aaa68681e7c7034bd6cb47a57e29051ad259c375a71a4c20cf', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('743c74b1-1304-4789-891e-c4745c4258da', q_id, 'A', 'df.info()', FALSE, 1), ('ccc88c99-7fd7-4361-8ed1-254f899429fd', q_id, 'B', 'df.describe()', TRUE, 2), ('fb7b8e3b-ed50-4fd6-88ac-54429d36d663', q_id, 'C', 'df.head()', FALSE, 3), ('7cbec97e-5259-4963-89b7-99486e42d467', q_id, 'D', 'df.dtypes', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 10) ON CONFLICT (examination_id, question_id) DO NOTHING;

  -- AIDS: Statistics and Probability
  SELECT id INTO s_id FROM public.examhub_subjects WHERE slug = 'au-r2021-aids-ma3391';
  ex_id := 'dd337785-23b3-4514-811d-4124ae4059fd';
  INSERT INTO public.examhub_examinations (id, slug, title, description, mode, exam_kind, subject_id, regulation_id, branch_id, duration_minutes, total_questions, marks_per_question, negative_marks_per_wrong, randomize_questions, randomize_options, access_tier, test_category, is_free_branch_sample, syllabus_verified, is_published)
  VALUES (ex_id, 'au-r2021-aids-free-stats', 'Statistics and Probability', 'Free AI&DS diagnostic test on MA3391 Probability and Statistics (10 MCQs, 15 mins).', 'college', 'practice', s_id, r2021, b_aids, 15, 10, 1.00, 0.00, TRUE, TRUE, 'free', 'free_sample', TRUE, TRUE, TRUE)
  ON CONFLICT (slug) DO NOTHING;
  q_id := '126d95ce-e3e6-4d11-88aa-204504e43426';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'If two events A and B are independent with P(A) = 0.4 and P(B) = 0.5, what is P(A ∩ B)?', 'For independent events, P(A ∩ B) = P(A) * P(B) = 0.4 * 0.5 = 0.2.', 1.00, 0.00, 'original', 'verified', '7ff908a977cbcbd9b819c66c8455394ac4dcd42fb2c7e3e92aeb69b227fb25f2', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('f984267f-12a2-45d0-82a2-458a07dfe053', q_id, 'A', '0.9', FALSE, 1), ('37537fd0-b142-4a05-8172-83debf530876', q_id, 'B', '0.2', TRUE, 2), ('4d747526-ccbe-44fd-8321-2c3a2f08ed17', q_id, 'C', '0.1', FALSE, 3), ('0790f517-d6e4-489e-8696-b459d07e8c91', q_id, 'D', '0.45', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 1) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '446d59a2-62a9-468e-87df-b2a6c362817a';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'For a Binomial distribution B(n, p), what is the variance?', 'Mean is np and variance is npq = np(1 - p).', 1.00, 0.00, 'original', 'verified', 'e8e54dd64f29927bb45241eeb0db194fc41791c88d93a6d687a0b314aedd1fe0', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('1687af83-e2ad-421f-8ddc-55eab65b52d9', q_id, 'A', 'np', FALSE, 1), ('67d1bbdd-ffe9-4f34-89e3-ca25559ff48c', q_id, 'B', 'np(1 - p)', TRUE, 2), ('1ddb0bd5-7d3b-4d25-8efd-98425b885b8e', q_id, 'C', 'n / p', FALSE, 3), ('0a68aea5-8c09-468c-84f1-a806f055f8f5', q_id, 'D', 'p(1 - p)', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 2) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '18251c46-bd69-46ce-85a5-60cc14f55f8e';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'In a standard normal distribution N(0, 1), approximately what percentage of values lie within 1 standard deviation of the mean?', 'By the empirical rule, ~68.27% of normal observations fall within ±1σ.', 1.00, 0.00, 'original', 'verified', 'd92d8faf670f25ee07a45b73690a23e5fb67987726da41d2b817f9c06a879f3d', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('569ab52d-c64c-43da-8812-ee0c1480d67f', q_id, 'A', '50%', FALSE, 1), ('2756c31f-3a32-46df-805e-82f4e8237b2b', q_id, 'B', '68.27%', TRUE, 2), ('d246eec4-7638-421e-8f94-020b8968f4e8', q_id, 'C', '95.45%', FALSE, 3), ('8832907b-64e1-40fd-872a-a8fda6bdf3a3', q_id, 'D', '99.73%', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 3) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '0d1735ad-716b-41bd-8097-93f4bd000087';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'Which theorem updates the prior probability of a hypothesis given new observed evidence?', 'Bayes'' theorem computes posterior P(H|E) = P(E|H)P(H) / P(E).', 1.00, 0.00, 'original', 'verified', '9f1ff7dcac6498a6bbb327f473e288e0643b96ec2620892e5125005fd6ed51b9', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('4e9266b6-a2aa-4d1c-8b8a-270e4c4951d8', q_id, 'A', 'Central Limit Theorem', FALSE, 1), ('bc3f8426-9c94-48ec-8785-6f884fe49366', q_id, 'B', 'Bayes'' Theorem', TRUE, 2), ('40bde949-9803-4eba-80f8-111a3bb66853', q_id, 'C', 'Chebyshev''s Inequality', FALSE, 3), ('4492c6e6-0cb4-4165-84c8-9b82f29788f4', q_id, 'D', 'Law of Large Numbers', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 4) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '2af54d36-4ea8-4d40-8c6b-bbbbd104020d';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'In hypothesis testing, what is a Type I error?', 'A Type I error (false positive) rejects H0 when H0 is actually true, bounded by significance level alpha.', 1.00, 0.00, 'original', 'verified', '53d3f332b1bb713e8b815af7a9649647809c6d0957d189f32e03bfb1ede5897f', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('a5e21041-4d25-4917-806a-4404e4d62839', q_id, 'A', 'Failing to reject a false null hypothesis', FALSE, 1), ('9e7f2cd0-84c2-4859-805c-6d1767a3c86a', q_id, 'B', 'Rejecting a true null hypothesis', TRUE, 2), ('5dbf5943-682f-4b64-833a-618a41272584', q_id, 'C', 'Choosing an alpha > 0.5', FALSE, 3), ('7ecc81f7-2ea2-4cd9-88bb-252d9c58fa9c', q_id, 'D', 'Measuring standard deviation instead of variance', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 5) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '41748c3a-925b-4b05-86ac-35c72aaae9e8';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'For a Poisson distribution with parameter lambda = 4, what are its mean and variance?', 'A Poisson(lambda) random variable has both mean = lambda and variance = lambda.', 1.00, 0.00, 'original', 'verified', '4ac15305c77fff6c8c5e3c8bea210b01e1d9c0d157a0d4d08a325fad612519f9', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('8b22f313-ba89-4e0e-8514-fd60ff8b600d', q_id, 'A', 'Mean 4, Variance 2', FALSE, 1), ('cacc409e-ba25-4811-85e9-e44be8767f50', q_id, 'B', 'Mean 4, Variance 4', TRUE, 2), ('c9dfa9df-42a5-43db-8e9e-dbba4046d047', q_id, 'C', 'Mean 2, Variance 4', FALSE, 3), ('4e744d5d-3733-4e10-828f-8371266b4658', q_id, 'D', 'Mean 4, Variance 16', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 6) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'c8b50d52-ddf2-4ec7-802d-bdb6b8fdd3bd';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'What does the Central Limit Theorem state about the sampling distribution of the sample mean as sample size n grows large?', 'CLT shows the standardized sample mean converges to a Normal distribution for large n.', 1.00, 0.00, 'original', 'verified', 'a1aa1333bda33c4fb5627729932c94d90d9baa4719e55a9f32342069cb729c81', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('9c6f2a53-b728-4af4-87ce-d7e990c9a53c', q_id, 'A', 'It becomes uniform', FALSE, 1), ('5133b5f1-f431-406b-80f5-68b7d1e88962', q_id, 'B', 'It approaches a Normal distribution regardless of population shape (finite variance)', TRUE, 2), ('331b1375-6fdf-4a36-8817-206b10a445ac', q_id, 'C', 'Variance increases with n', FALSE, 3), ('e1436491-1abd-42be-87d2-12335c23bec8', q_id, 'D', 'Mean becomes zero', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 7) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '8400110f-1b3c-4a3a-83fa-13a97a453923';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'Which statistical test is commonly used to check independence between two categorical variables in a contingency table?', 'Pearson''s Chi-square test evaluates observed vs expected counts across categorical cells.', 1.00, 0.00, 'original', 'verified', 'ac9ea9102422fa554ed2f8ccb2f573c8d229c0f6f4e8775b0e5c2ad5bcedc4d9', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('7760fd11-bb69-469e-859f-d9fd80877c35', q_id, 'A', 'Student''s t-test', FALSE, 1), ('9fd91600-fb28-4656-8790-a427ce6285c7', q_id, 'B', 'Chi-square test', TRUE, 2), ('a2ca6002-4747-4a9c-803c-7167dcfb86c5', q_id, 'C', 'Paired z-test', FALSE, 3), ('30fb5bc7-3925-43cd-8356-55571509b03e', q_id, 'D', 'Mann-Whitney U test', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 8) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '067e7e15-5b31-48d4-8418-510f74f0a572';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'If the correlation coefficient r between X and Y is -0.92, what does it indicate?', 'r close to -1 signifies a strong negative linear association.', 1.00, 0.00, 'original', 'verified', '1592a0c3a21bb181fc49c382af169a76197642ec4ebab0727dfbc112f564a0e7', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('fe49b69a-c46f-4e92-8eda-aa6db8dc9648', q_id, 'A', 'Weak positive linear relationship', FALSE, 1), ('2f418b08-1ac3-411d-8677-51f7de0e3015', q_id, 'B', 'Strong negative linear relationship', TRUE, 2), ('f8e18abe-b5fa-481e-893a-58f9db3e6124', q_id, 'C', 'No relationship', FALSE, 3), ('e0ab74fc-d698-4319-8215-09fcfea725d2', q_id, 'D', 'Causal proof', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 9) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'b1d082a0-eb24-464a-8a06-94227aecb595';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'The sum of probabilities over all possible values in the support of a discrete probability mass function equals:', 'By probability axioms, sum_x P(X = x) = 1.', 1.00, 0.00, 'original', 'verified', '9224b58a29e40f949f002b3b6ba38b140d3c5ed8a8fbc215db35fe85b13a39bc', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('795e1f71-90f9-4a1c-8865-c9bf8bb0d7f6', q_id, 'A', '0', FALSE, 1), ('4ceaf2da-b91b-46cf-87fa-01243e95aaf3', q_id, 'B', '0.5', FALSE, 2), ('bf9e83b2-eeb6-491b-84c4-568a3ed98e61', q_id, 'C', '1', TRUE, 3), ('0e748ef1-b1dc-4a1e-8315-1380338fb95e', q_id, 'D', 'Infinity', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 10) ON CONFLICT (examination_id, question_id) DO NOTHING;

  -- AIDS: Data Structures
  SELECT id INTO s_id FROM public.examhub_subjects WHERE slug = 'au-r2021-aids-ad3251';
  ex_id := '5682d209-9333-4b5f-8ef3-67052687bee4';
  INSERT INTO public.examhub_examinations (id, slug, title, description, mode, exam_kind, subject_id, regulation_id, branch_id, duration_minutes, total_questions, marks_per_question, negative_marks_per_wrong, randomize_questions, randomize_options, access_tier, test_category, is_free_branch_sample, syllabus_verified, is_published)
  VALUES (ex_id, 'au-r2021-aids-free-ds', 'Data Structures', 'Free AI&DS diagnostic test on AD3251 Data Structures Design (10 MCQs, 15 mins).', 'college', 'practice', s_id, r2021, b_aids, 15, 10, 1.00, 0.00, TRUE, TRUE, 'free', 'free_sample', TRUE, TRUE, TRUE)
  ON CONFLICT (slug) DO NOTHING;
  q_id := '724b16f5-7d3c-4bd6-8e68-c5c565d27404';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'Which Abstract Data Type follows the Last-In, First-Out (LIFO) principle?', 'A Stack pops the most recently pushed element first (LIFO).', 1.00, 0.00, 'original', 'verified', 'ed9ac4d79ca365aaf96322c50d7740c10bd8fcf12a44a368934d42097ff83cfd', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('d9ad3460-3eb2-4303-8dee-3c12be03295f', q_id, 'A', 'Queue', FALSE, 1), ('0bf72009-2d5f-4441-8201-e1da4a5945dc', q_id, 'B', 'Stack', TRUE, 2), ('329ecead-9124-400d-84be-8d39be27b6fd', q_id, 'C', 'Priority Queue', FALSE, 3), ('c4c7078d-1896-479b-89a3-8a32dcdba57e', q_id, 'D', 'Deque', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 1) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'e98c49d0-d8bd-4441-8cab-d7ac67ec04e0';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'What is the time complexity of binary search on a sorted array of n elements?', 'Binary search halves the search interval at each comparison: O(log n).', 1.00, 0.00, 'original', 'verified', 'f3696834030da605cc400305a89fccbf506bd8802911f9f70db3ed0d94c70241', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('29c1d629-0e7a-4929-8cab-859d278a9207', q_id, 'A', 'O(1)', FALSE, 1), ('df4a4f52-c610-49e9-83ba-0fac112f8309', q_id, 'B', 'O(log n)', TRUE, 2), ('c4505d77-aece-44e7-8121-e2af668c03ee', q_id, 'C', 'O(n)', FALSE, 3), ('36d49134-b70b-4e71-8e85-5181251321fc', q_id, 'D', 'O(n log n)', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 2) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '973dee97-df29-4287-8d60-a2f411ccdfd9';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'In a min-heap, where is the smallest element always located?', 'The heap-order property guarantees the minimum key sits at the root.', 1.00, 0.00, 'original', 'verified', '4e22af4b84ade7b083071a33852c29a786d627b66d7288dddb47057386c9cfac', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('364994df-dbed-4df4-8d75-5c96012e2754', q_id, 'A', 'At any leaf node', FALSE, 1), ('f12ddbd1-2045-492a-8de1-0b48d272a74c', q_id, 'B', 'At the root node', TRUE, 2), ('454ce2fb-e7cf-40ba-89bd-55881d005d42', q_id, 'C', 'At the rightmost leaf', FALSE, 3), ('dff75217-374a-4af9-8acc-841f8324d60e', q_id, 'D', 'At index n/2', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 3) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'a54c96c6-f943-46e5-8f96-6fa9c52d967b';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'Which sorting algorithm is stable and guarantees O(n log n) time complexity in worst, average, and best cases?', 'Merge Sort preserves equal-element relative order (stable) and always runs in Theta(n log n).', 1.00, 0.00, 'original', 'verified', 'ddec6fe7031cd2f16cbfbda094b8e51cb5b422f5b147033c9fb06e4fc7e33ca6', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('38e931d1-3c20-4254-8bd8-fc0e0f04528e', q_id, 'A', 'QuickSort', FALSE, 1), ('46657550-91c6-4b3f-81cb-4f62ac0d9138', q_id, 'B', 'Merge Sort', TRUE, 2), ('b3e0129c-6fd7-4ab1-872c-a72572eb2cbc', q_id, 'C', 'Selection Sort', FALSE, 3), ('7e9930e8-7008-4b77-8ffb-a9ca1b681122', q_id, 'D', 'Heap Sort', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 4) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '00bd7fb4-d71c-4589-86ef-453669312347';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'Which tree traversal visits Left subtree, then Right subtree, then Root (useful for deleting a tree)?', 'Postorder processes children before their parent, ideal for freeing tree nodes or evaluating expression trees.', 1.00, 0.00, 'original', 'verified', '37a491d0c711e2cc5e3e47967e986f2ee93c6aaaebf489c95abb87ebe2466616', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('64e9bc9a-910e-4970-8a78-d0f5e761b728', q_id, 'A', 'Preorder', FALSE, 1), ('a1637a13-3837-4b6b-8731-a93be824be9f', q_id, 'B', 'Inorder', FALSE, 2), ('0c83f827-fc8e-4127-82fd-07cfbca34c57', q_id, 'C', 'Postorder', TRUE, 3), ('9500acde-0988-4297-85b1-844f7da8dec8', q_id, 'D', 'Breadth-first', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 5) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'c228f6d9-2e26-4c0c-831e-2a9b8bac7744';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'What is the space complexity of Depth-First Search (DFS) using recursion on a tree of height h?', 'The call stack holds at most h + 1 activation frames along a root-to-leaf path.', 1.00, 0.00, 'original', 'verified', 'f82731729b8d19522d3b0dbe21220f29078c3019d744feaa28ce227a79b20fe2', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('cad66dfc-e576-45b3-8a00-635212c43635', q_id, 'A', 'O(1)', FALSE, 1), ('36cbc4c7-cfe5-4423-8548-e54494f765ce', q_id, 'B', 'O(h)', TRUE, 2), ('b4070517-4604-4b22-8a3d-ed6a58eda936', q_id, 'C', 'O(n^2)', FALSE, 3), ('781df544-433b-4887-89b2-6428daf51c9f', q_id, 'D', 'O(log log n)', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 6) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'c411225d-5ec0-4e50-8bad-486d5da7ea95';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'Which representation uses less memory for a sparse graph with 10,000 vertices and 15,000 edges?', 'An adjacency list takes O(V + E) space, avoiding the O(V^2) 10^8 cells of a matrix.', 1.00, 0.00, 'original', 'verified', '3e6cd7a64f35878306ef5ea071526c4be1c90bbeec5f47e4771a91627118b5db', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('06ca5f76-1275-4477-8645-a1844a770a1c', q_id, 'A', 'Adjacency Matrix', FALSE, 1), ('f93b6736-c1ae-49ae-8d96-6e0cfd973386', q_id, 'B', 'Adjacency List', TRUE, 2), ('3135492f-dc05-4a39-8f81-e54c67e85773', q_id, 'C', 'Incidence Matrix', FALSE, 3), ('5b5920a1-fdbf-4721-89a5-7efd78f070f3', q_id, 'D', 'Complete Matrix', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 7) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '3a4dfb75-8978-4a61-8408-180e8c0a6bc6';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'In Python''s `collections.deque`, what is the time complexity of `appendleft()` and `popleft()`?', 'deque is implemented as a doubly linked block list, supporting O(1) operations at both ends.', 1.00, 0.00, 'original', 'verified', 'a65777b61de18f9fd2e71d2a94d2da88110f88b7565943e03343c479ff3721fc', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('a02471fa-f34f-4e40-81fd-ac6582c10efc', q_id, 'A', 'O(n)', FALSE, 1), ('eb971528-b4e3-4844-80ce-6a8c7e7334eb', q_id, 'B', 'O(log n)', FALSE, 2), ('72767cd3-1a5f-4eb6-8444-2d1ebac87bef', q_id, 'C', 'O(1)', TRUE, 3), ('5def8e3b-eb83-4ded-8694-eee8e1a8e0dc', q_id, 'D', 'O(n log n)', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 8) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'bb4b40bf-1313-4553-8696-cc33557afb30';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'How many edges does any tree with n vertices contain?', 'A connected acyclic graph on n vertices always has exactly n - 1 edges.', 1.00, 0.00, 'original', 'verified', 'dcd76c75efc8d97546ec2ef760ee70ea1bfaf986346542167477cf0469c7d4cc', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('81c3af63-6c42-4b18-883f-b283edc9a0a0', q_id, 'A', 'n', FALSE, 1), ('35c6d5e6-b796-459f-8b56-48fbc7339e72', q_id, 'B', 'n - 1', TRUE, 2), ('cf823fea-f33c-493c-8fd9-8cf6fd92a83e', q_id, 'C', 'n + 1', FALSE, 3), ('e26acde1-a428-47af-8d5a-67ff6c12b984', q_id, 'D', '2n', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 9) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'ea62596a-049e-4822-8202-b39394164693';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'Which collision resolution technique stores multiple colliding keys in a linked list at the same hash bucket?', 'Separate chaining maintains a bucket list/chain for all keys mapping to that hash slot.', 1.00, 0.00, 'original', 'verified', 'fedf818d265261be1224bd28d56f5bf664196d77e79ab5230fef9dff6ce546f4', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('5b626b98-66d2-4c94-810e-c744bd79faf7', q_id, 'A', 'Linear probing', FALSE, 1), ('b9fe36aa-cf89-4326-8077-17531c4cd28c', q_id, 'B', 'Separate chaining', TRUE, 2), ('85401712-fa93-47fd-814a-fbf80d0e4e03', q_id, 'C', 'Quadratic probing', FALSE, 3), ('21798906-7dcf-4308-871b-4cbae7dcb006', q_id, 'D', 'Rehashing', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 10) ON CONFLICT (examination_id, question_id) DO NOTHING;

  -- AIDS: Introduction to Artificial Intelligence
  SELECT id INTO s_id FROM public.examhub_subjects WHERE slug = 'au-r2021-aids-al3391';
  ex_id := '8168431f-0673-4cce-827f-b0ed767f57cb';
  INSERT INTO public.examhub_examinations (id, slug, title, description, mode, exam_kind, subject_id, regulation_id, branch_id, duration_minutes, total_questions, marks_per_question, negative_marks_per_wrong, randomize_questions, randomize_options, access_tier, test_category, is_free_branch_sample, syllabus_verified, is_published)
  VALUES (ex_id, 'au-r2021-aids-free-ai', 'Introduction to Artificial Intelligence', 'Free AI&DS diagnostic test on AL3391 Artificial Intelligence (10 MCQs, 15 mins).', 'college', 'practice', s_id, r2021, b_aids, 15, 10, 1.00, 0.00, TRUE, TRUE, 'free', 'free_sample', TRUE, TRUE, TRUE)
  ON CONFLICT (slug) DO NOTHING;
  q_id := '78864b82-a90d-4518-871f-5cecc2094edc';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'Which uninformed search strategy expands the shallowest unexpanded node and is guaranteed to find the shortest path when step costs are equal?', 'BFS explores level-by-level, guaranteeing optimality for uniform step costs.', 1.00, 0.00, 'original', 'verified', 'd916e3ff50a510fa6ab4e5fef880aadec0ac6a4d65402889ca57f46423bedf67', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('75366d1f-f2d5-4ac9-8ecf-cba206d46fdb', q_id, 'A', 'Depth-First Search', FALSE, 1), ('d18b77ae-5520-4a54-8038-44022b5747fb', q_id, 'B', 'Breadth-First Search', TRUE, 2), ('918d8304-f7dd-4d5a-81d3-ad3e4a9f2cfe', q_id, 'C', 'Hill Climbing', FALSE, 3), ('07ff4903-ac0e-4790-8d47-2ab568996daf', q_id, 'D', 'Simulated Annealing', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 1) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '39b644dc-b327-471a-8332-c59be1462ef0';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'In the A* search algorithm, the evaluation function is f(n) = g(n) + h(n). What does h(n) represent?', 'h(n) is the heuristic estimate of the cheapest path from node n to a goal state.', 1.00, 0.00, 'original', 'verified', '06334f72016c9a7813f6e2c062eb205a9d03f81414082ed39447df0b76c895ba', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('3b9b3579-4010-4434-8dce-934aceb032f3', q_id, 'A', 'Exact cost from start to n', FALSE, 1), ('dcec0fd8-c74f-4680-8622-6ef1593e2b22', q_id, 'B', 'Estimated cost from n to the goal', TRUE, 2), ('c998d0fe-70fb-4c7b-83e6-bbb6980cbd00', q_id, 'C', 'Branching factor', FALSE, 3), ('8f288d71-72d1-4459-8e7c-651bfd6eec52', q_id, 'D', 'Depth of the tree', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 2) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '0377bdad-1515-4dbb-878d-5957270049a9';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'For A* search to be guaranteed optimal on tree search, what property must the heuristic h(n) satisfy?', 'An admissible heuristic satisfies 0 <= h(n) <= h*(n), ensuring A* finds an optimal solution.', 1.00, 0.00, 'original', 'verified', 'c7658c0bf5ec78de56c8ac5f90bdfe653e1716744026116f0ad87ee5d868b956', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('60236bd2-1771-4e42-85df-9ccc4670cfa2', q_id, 'A', 'It must overestimate goal distance', FALSE, 1), ('d6ec4d74-a830-4a97-87f7-d542ea823c1c', q_id, 'B', 'It must be admissible (never overestimate true cost to goal)', TRUE, 2), ('3b4835df-42bc-47d9-8226-28c6c66d17cb', q_id, 'C', 'It must always equal zero', FALSE, 3), ('d10d1320-8baf-438e-8b93-e060ad7bf1dc', q_id, 'D', 'It must be non-monotonic', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 3) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '85c041ba-5f27-4eaa-8147-3bac3860a893';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'Which adversarial search technique prunes branches in a game tree without affecting the final minimax decision?', 'Alpha-beta pruning eliminates subtrees that cannot influence the minimax root value.', 1.00, 0.00, 'original', 'verified', '3e99bbaa7868287b6e018b9eb31abd8d2c86d8ba727f08b92b1e1cc44a1fade5', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('f9843ea0-bc6b-4a5c-8527-d81accbd5f0f', q_id, 'A', 'Iterative Deepening', FALSE, 1), ('b4bb5a21-c429-4d74-8537-a990449328a6', q_id, 'B', 'Alpha-Beta Pruning', TRUE, 2), ('d5e8b365-adac-40fb-858c-d5f0856f4b15', q_id, 'C', 'Best-First Search', FALSE, 3), ('6039f3cd-e8d8-4979-88e3-8b1fd6da6f15', q_id, 'D', 'Constraint Propagation', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 4) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'c3284d98-628f-4f0d-8294-2e04d36f25e6';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'Which agent architecture maintains an internal state to handle partially observable environments?', 'A model-based reflex agent tracks unobserved aspects of the world via internal state.', 1.00, 0.00, 'original', 'verified', '94719179c8af55d0514b452a206bad1ebd27f07cb916c34533fea7ff9c870560', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('e87111e8-7c47-482c-85eb-46a3821305b2', q_id, 'A', 'Simple reflex agent', FALSE, 1), ('629db536-e5cc-4ca5-82ee-c77934b45c1d', q_id, 'B', 'Model-based reflex agent', TRUE, 2), ('303a3a81-abe8-42d6-82c6-696228eccdcb', q_id, 'C', 'Random agent', FALSE, 3), ('b1ca0556-2eef-49c3-8282-c50cf85d955c', q_id, 'D', 'Stateless table agent', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 5) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'c5036274-f56a-480d-8637-f98ea7eb8cc3';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'In constraint satisfaction problems (CSPs), which heuristic chooses the variable with the fewest remaining legal values?', 'MRV (fail-first) picks the variable most constrained in remaining domain values.', 1.00, 0.00, 'original', 'verified', '4caa9633d7852aea42f630f9f6c3402ad425c75ee890937a4461aea89d19fe5c', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('eeadee7d-b980-4f03-84c3-087408eeb7da', q_id, 'A', 'Degree heuristic', FALSE, 1), ('6fd23281-a349-4071-8451-8488267efad2', q_id, 'B', 'Minimum Remaining Values (MRV)', TRUE, 2), ('2d72ec9c-e2c9-48b7-89a1-12bd58dfe033', q_id, 'C', 'Least Constraining Value', FALSE, 3), ('8574adc5-6a55-426c-8726-a04963909105', q_id, 'D', 'Random restart', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 6) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'b99126ff-2099-4cca-82f5-fefdae75348e';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'What is the classic drawback of greedy local Hill-Climbing search?', 'Hill climbing only moves uphill and can stall at local optima or flat plateaus.', 1.00, 0.00, 'original', 'verified', '896d65b0444b336368483ff8fb5fb94d5f2a3e776608b789fbc8318645687a1b', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('43954c82-31f3-4239-84d0-ebffb4b1fae5', q_id, 'A', 'Exponential memory consumption', FALSE, 1), ('b524ec10-cb37-4f49-8d27-7a0bf374a7ad', q_id, 'B', 'Getting stuck in local maxima, plateaus, or ridges', TRUE, 2), ('4420479c-88d8-4b4d-8f92-b89305990528', q_id, 'C', 'Inability to evaluate heuristics', FALSE, 3), ('4500d81a-d1fa-4a50-89bb-dbd889df0dec', q_id, 'D', 'Requires labeled training data', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 7) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '68113e2f-3932-4e5b-863e-5fa4c1add177';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'In propositional logic, what does Modus Ponens state?', 'Modus Ponens deduces Q whenever both P -> Q and P hold.', 1.00, 0.00, 'original', 'verified', '45cb467a114cc0d38e2b9fddc6fd7d41739644ecfbf76c9d7ba1ac20663b098b', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('f69e2f0c-df66-4464-8da9-005ccdbb3421', q_id, 'A', 'From (P -> Q) and P, infer Q', TRUE, 1), ('9998cf79-434a-414e-8908-82111a3c0053', q_id, 'B', 'From (P -> Q) and Q, infer P', FALSE, 2), ('81e3a7ce-8540-42ed-8286-5db62c09dc11', q_id, 'C', 'From (P v Q), infer P', FALSE, 3), ('35810c41-acd6-4029-80ff-2e45babff717', q_id, 'D', 'From ~P, infer P', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 8) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'e6f50f16-4b51-42fb-8814-5f706cc73960';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'Which search algorithm uses O(bd) space (linear in depth d) while still finding an optimal solution for uniform step costs?', 'IDDFS combines DFS''s linear O(bd) memory with BFS''s completeness and optimality.', 1.00, 0.00, 'original', 'verified', 'd8ff8f12760ace2b082ee90e6ea15296c22a4c9528a09862b4ad19bb7ebbbd68', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('eb544376-30fa-40dc-8d56-8698b10cdbef', q_id, 'A', 'Breadth-First Search', FALSE, 1), ('5f777707-b85a-4f7e-86bb-8c3897cfc60b', q_id, 'B', 'Iterative Deepening DFS (IDDFS)', TRUE, 2), ('e10bee22-2229-4809-8c66-6a2fa83f34b3', q_id, 'C', 'Uniform-Cost Search', FALSE, 3), ('e5f2eb79-d84f-4437-85b1-7182ccd45940', q_id, 'D', 'Bidirectional BFS', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 9) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '7812bcfb-f261-42aa-8dfd-11be49218733';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'In a Bayesian Network, edges between nodes represent:', 'A Bayesian Network is a DAG encoding conditional probability relationships.', 1.00, 0.00, 'original', 'verified', '13e66a6d7025a6c64cbe7db987c3b43990347dfbaadedbda6635c44706c763e1', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('bef001a9-03ee-4e17-8faa-d60150a95aef', q_id, 'A', 'Undirected Euclidean distances', FALSE, 1), ('2b77e2c5-143a-475a-891e-38a734cf3f75', q_id, 'B', 'Conditional dependencies among random variables', TRUE, 2), ('8f18c48f-47c8-4f93-8d49-f9934f157a8d', q_id, 'C', 'TCP socket connections', FALSE, 3), ('565b776c-9485-4c62-86b9-653276afccce', q_id, 'D', 'SQL foreign keys', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 10) ON CONFLICT (examination_id, question_id) DO NOTHING;

END $$;
