-- TECHLURA ExamHub Migration 0007e: Paid Branch Library Examinations (5 Branch-Specific Examinations)
-- Depends on: 202612210005, 202612210006, and 202612210007a..202612210007d (references free-test question UUIDs)
-- Idempotent seed (ON CONFLICT DO NOTHING).

DO $$
DECLARE
  r2021 UUID;
  b_cse UUID;
  b_it UUID;
  b_aids UUID;
  b_aiml UUID;
  s_id UUID;
  ex_id UUID;
BEGIN
  SELECT id INTO r2021 FROM public.examhub_regulations WHERE code = 'R2021';
  SELECT id INTO b_cse FROM public.examhub_branches WHERE code = 'CSE';
  SELECT id INTO b_it FROM public.examhub_branches WHERE code = 'IT';
  SELECT id INTO b_aids FROM public.examhub_branches WHERE code = 'AIDS';
  SELECT id INTO b_aiml FROM public.examhub_branches WHERE code = 'AIML';

  -- Paid Library Exam (CSE): CS3301 Data Structures – Subject Mock Test
  SELECT id INTO s_id FROM public.examhub_subjects WHERE slug = 'au-r2021-cse-cs3301';
  ex_id := 'cf9ef219-36b0-4e9b-83e3-4cc9512979e7';
  INSERT INTO public.examhub_examinations (id, slug, title, description, mode, exam_kind, subject_id, regulation_id, branch_id, duration_minutes, total_questions, marks_per_question, negative_marks_per_wrong, randomize_questions, randomize_options, access_tier, test_category, is_free_branch_sample, syllabus_verified, is_published)
  VALUES (ex_id, 'au-r2021-cse-unit-subject-cs3301', 'CS3301 Data Structures – Subject Mock Test', 'Paid CSE subject-wise mock covering all 5 units of CS3301 Data Structures.', 'college', 'mock', s_id, r2021, b_cse, 25, 10, 2.00, 0.25, TRUE, TRUE, 'premium', 'subject_wise', FALSE, TRUE, TRUE)
  ON CONFLICT (slug) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, '01be0874-3af5-4656-8f82-006844c7109a', 1) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, '09444f87-ed13-4938-8ee8-5d4bc8b75eea', 2) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, '651adda0-1515-4c88-83db-b0731d3e7922', 3) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, '2062d032-5654-47e1-8d75-e894922279a1', 4) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, '47925754-143d-4fb9-88eb-b8ca3b8ab736', 5) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, '99b7d7f2-1670-43ec-831d-7c43b69bedf2', 6) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, '3772651a-f594-4a4c-8f3a-3d1029489579', 7) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, 'e585b167-037d-4a3a-82e3-76ac74705ef4', 8) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, '93a3290c-3185-46ea-8e64-f02f52a749c5', 9) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, '95d3dec5-9827-4704-8cf2-62366574179a', 10) ON CONFLICT (examination_id, question_id) DO NOTHING;

  -- Paid Library Exam (CSE): CS3492 DBMS – Arrear & Semester Model Prep
  SELECT id INTO s_id FROM public.examhub_subjects WHERE slug = 'au-r2021-cse-cs3492';
  ex_id := 'ba8c0da8-70eb-403a-8697-9a98217dc5de';
  INSERT INTO public.examhub_examinations (id, slug, title, description, mode, exam_kind, subject_id, regulation_id, branch_id, duration_minutes, total_questions, marks_per_question, negative_marks_per_wrong, randomize_questions, randomize_options, access_tier, test_category, is_free_branch_sample, syllabus_verified, is_published)
  VALUES (ex_id, 'au-r2021-cse-arrear-cs3492', 'CS3492 DBMS – Arrear & Semester Model Prep', 'Focused arrear & semester revision test for Database Management Systems.', 'college', 'mock', s_id, r2021, b_cse, 25, 10, 2.00, 0.25, TRUE, TRUE, 'premium', 'arrear_prep', FALSE, TRUE, TRUE)
  ON CONFLICT (slug) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, '053ef0f5-063b-4fe5-8dcb-4b25f605651f', 1) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, 'cd814f94-b16a-4b37-853d-f0ee3a2c6774', 2) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, '50807e6c-e4af-433a-81f7-30713796f1ee', 3) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, '36ef7457-d471-42aa-807b-876c5583b2f9', 4) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, 'e38c7dcd-031f-4331-84d3-c928c377c98f', 5) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, '5d688b9e-1ec0-41d1-80f5-a37e34e6cb5e', 6) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, '9eb37afe-0407-4f17-8db2-7af1386ff5ee', 7) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, '159a894c-cd5b-40e8-8c34-e7e1df52319f', 8) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, '109dcbaa-0f74-46d9-89dd-1ecdec47ed47', 9) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, '23b72d09-ecd7-487c-8cc0-5a4acb48dfbc', 10) ON CONFLICT (examination_id, question_id) DO NOTHING;

  -- Paid Library Exam (IT): IT3401 Web Essentials – Full Subject Assessment
  SELECT id INTO s_id FROM public.examhub_subjects WHERE slug = 'au-r2021-it-it3401';
  ex_id := 'b25b7737-949a-4552-8391-4302946f07a8';
  INSERT INTO public.examhub_examinations (id, slug, title, description, mode, exam_kind, subject_id, regulation_id, branch_id, duration_minutes, total_questions, marks_per_question, negative_marks_per_wrong, randomize_questions, randomize_options, access_tier, test_category, is_free_branch_sample, syllabus_verified, is_published)
  VALUES (ex_id, 'au-r2021-it-subject-it3401', 'IT3401 Web Essentials – Full Subject Assessment', 'Paid IT subject assessment covering HTML5, CSS3, JS, XML, and React basics.', 'college', 'mock', s_id, r2021, b_it, 25, 10, 2.00, 0.25, TRUE, TRUE, 'premium', 'subject_wise', FALSE, TRUE, TRUE)
  ON CONFLICT (slug) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, '9fded8f8-1ba2-4075-8772-39cc67473ec1', 1) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, '2969852b-1625-43de-8ebb-e3ea8ac7717a', 2) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, '9249019c-742e-4a08-8670-d3118dd26dcc', 3) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, 'f0a47a8f-24c0-48e8-88d5-ab15b050adf2', 4) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, '7155b2e7-b775-422d-862c-72785c5a050e', 5) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, '26a85239-34f0-4d55-8d69-276907626a83', 6) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, '3a7a3c81-f02a-4199-8897-d83cb19bca6c', 7) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, '44c6d585-e28c-482b-8539-542afcf35f4c', 8) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, 'f3595bf6-15e8-4ed5-8fec-63b5e7f7203e', 9) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, 'ec10900e-11eb-4d0d-8cc2-ec80186bbfaf', 10) ON CONFLICT (examination_id, question_id) DO NOTHING;

  -- Paid Library Exam (AIDS): MA3391 Probability & Statistics – Numerical Challenge
  SELECT id INTO s_id FROM public.examhub_subjects WHERE slug = 'au-r2021-aids-ma3391';
  ex_id := '4960ba25-25b5-41b1-84db-85a2521a5a1a';
  INSERT INTO public.examhub_examinations (id, slug, title, description, mode, exam_kind, subject_id, regulation_id, branch_id, duration_minutes, total_questions, marks_per_question, negative_marks_per_wrong, randomize_questions, randomize_options, access_tier, test_category, is_free_branch_sample, syllabus_verified, is_published)
  VALUES (ex_id, 'au-r2021-aids-numerical-ma3391', 'MA3391 Probability & Statistics – Numerical Challenge', 'Paid AI&DS numerical problem solving challenge on probability & distributions.', 'college', 'mock', s_id, r2021, b_aids, 25, 10, 2.00, 0.25, TRUE, TRUE, 'premium', 'numerical_challenge', FALSE, TRUE, TRUE)
  ON CONFLICT (slug) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, '126d95ce-e3e6-4d11-88aa-204504e43426', 1) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, '446d59a2-62a9-468e-87df-b2a6c362817a', 2) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, '18251c46-bd69-46ce-85a5-60cc14f55f8e', 3) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, '0d1735ad-716b-41bd-8097-93f4bd000087', 4) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, '2af54d36-4ea8-4d40-8c6b-bbbbd104020d', 5) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, '41748c3a-925b-4b05-86ac-35c72aaae9e8', 6) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, 'c8b50d52-ddf2-4ec7-802d-bdb6b8fdd3bd', 7) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, '8400110f-1b3c-4a3a-83fa-13a97a453923', 8) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, '067e7e15-5b31-48d4-8418-510f74f0a572', 9) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, 'b1d082a0-eb24-464a-8a06-94227aecb595', 10) ON CONFLICT (examination_id, question_id) DO NOTHING;

  -- Paid Library Exam (AIML): AL3451 Machine Learning – Semester Model Exam
  SELECT id INTO s_id FROM public.examhub_subjects WHERE slug = 'au-r2021-aiml-al3451';
  ex_id := '7ce0ae38-f326-40d6-8ad7-2c36e6c4fc32';
  INSERT INTO public.examhub_examinations (id, slug, title, description, mode, exam_kind, subject_id, regulation_id, branch_id, duration_minutes, total_questions, marks_per_question, negative_marks_per_wrong, randomize_questions, randomize_options, access_tier, test_category, is_free_branch_sample, syllabus_verified, is_published)
  VALUES (ex_id, 'au-r2021-aiml-subject-al3451', 'AL3451 Machine Learning – Semester Model Exam', 'Paid AI&ML semester model test on supervised, unsupervised, and ensemble ML.', 'college', 'mock', s_id, r2021, b_aiml, 25, 10, 2.00, 0.25, TRUE, TRUE, 'premium', 'semester_model', FALSE, TRUE, TRUE)
  ON CONFLICT (slug) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, '2169b43b-04b3-47f8-8b24-c1a3c445677e', 1) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, '9aac3838-760a-41ee-8d85-0df74c899c4d', 2) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, 'd48a4f68-9f1c-4aba-85a7-cef3e1e9d6a1', 3) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, '0065fefd-9ede-4f05-8024-7fe786252b27', 4) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, 'ebd0ccdf-4c02-4afa-82f1-7ddf0d29788e', 5) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, '38ecf261-fb76-4295-8053-1b321df643f3', 6) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, '118eaf79-5cbf-4d49-86a3-a3a6d405b28d', 7) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, '0508e739-99ca-4e73-8807-35e63753bf47', 8) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, 'db1fe85f-88f8-4cdd-842e-5f09f35b76e0', 9) ON CONFLICT (examination_id, question_id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, '83a5fc76-b5c3-497c-8bce-edc90dc11571', 10) ON CONFLICT (examination_id, question_id) DO NOTHING;
END $$;
