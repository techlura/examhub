-- TECHLURA ExamHub Migration 0007a: CSE Free Sample Tests (4 Tests, 40 Unique MCQs, 160 Options)
-- Depends on: 202612210005_anna_university_schema.sql, 202612210006_anna_university_seed.sql
-- Idempotent seed (ON CONFLICT DO NOTHING).

DO $$
DECLARE
  r2021 UUID;
  b_cse UUID;
  s_id UUID;
  ex_id UUID;
  q_id UUID;
BEGIN
  SELECT id INTO r2021 FROM public.examhub_regulations WHERE code = 'R2021';
  SELECT id INTO b_cse FROM public.examhub_branches WHERE code = 'CSE';

  -- CSE: Programming Fundamentals – C/Python
  SELECT id INTO s_id FROM public.examhub_subjects WHERE slug = 'au-r2021-cse-ge3151';
  ex_id := '59259a73-65b9-4f4f-8856-e85319413162';
  INSERT INTO public.examhub_examinations (id, slug, title, description, mode, exam_kind, subject_id, regulation_id, branch_id, duration_minutes, total_questions, marks_per_question, negative_marks_per_wrong, randomize_questions, randomize_options, access_tier, test_category, is_free_branch_sample, syllabus_verified, is_published)
  VALUES (ex_id, 'au-r2021-cse-free-prog-fundamentals', 'Programming Fundamentals – C/Python', 'Free CSE diagnostic test covering C & Python fundamentals (10 MCQs, 15 mins).', 'college', 'practice', s_id, r2021, b_cse, 15, 10, 1.00, 0.00, TRUE, TRUE, 'free', 'free_sample', TRUE, TRUE, TRUE)
  ON CONFLICT (slug) DO NOTHING;
  q_id := '889d4fd9-3743-47c9-8138-645f8cce9f55';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'In C, what is the size of a pointer variable on a standard 64-bit architecture regardless of the pointed data type?', 'On a 64-bit system, memory addresses are 64 bits (8 bytes), so all data pointers typically occupy 8 bytes.', 1.00, 0.00, 'original', 'verified', '9e301d33d0ceca5e198067cb0aa9d0b257bac493337c7f4c028a3226602ea58f', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('b3c3cae2-f799-457f-840b-af77455ba551', q_id, 'A', '2 bytes', FALSE, 1), ('75e14757-04cd-4525-8932-b5e3f949db31', q_id, 'B', '4 bytes', FALSE, 2), ('3ca7b23d-0af5-45dc-8fa4-1c9c4fe7e9b6', q_id, 'C', '8 bytes', TRUE, 3), ('a16e1cb1-34a1-45b3-8648-30e4f187ac2f', q_id, 'D', 'Depends on the data type', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 1) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'b545a4ef-77bc-4da8-8b0b-6338e5437a2c';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'Which Python data type is ordered, immutable, and allows duplicate elements?', 'A Python tuple is ordered, immutable, and permits duplicate values, unlike sets (unordered/unique) or lists (mutable).', 1.00, 0.00, 'original', 'verified', 'd0d6330cdf3fa1dd23e2ae4aebc39e649a3c34493c0aeb1bd857d780e3d0793d', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('19564ea7-7a8c-43d3-8bb7-c4a72b120047', q_id, 'A', 'list', FALSE, 1), ('6cef66bd-0f0d-45ce-8865-62c282e3a21f', q_id, 'B', 'set', FALSE, 2), ('f23742c7-e021-4084-8b0a-5372508903d9', q_id, 'C', 'tuple', TRUE, 3), ('a0a62516-f6bd-46ff-8123-177bcb5bfb64', q_id, 'D', 'dict', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 2) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '4011bbbd-01ad-4b51-8b71-5e5d8883bdf7';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'What is the output of the Python expression `list(range(2, 10, 3))`?', 'range(start=2, stop=10, step=3) generates 2, 5, 8 and stops before 10.', 1.00, 0.00, 'original', 'verified', '1fd5e5eeb0bf051a99761fcf36103d659252b7b58e3dc16ee8d43664e521d212', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('667e52b4-0790-4de7-820f-35e9ed220b3a', q_id, 'A', '[2, 5, 8]', TRUE, 1), ('5e5b1c93-a6f5-488b-87a9-e45c3386de39', q_id, 'B', '[2, 5, 8, 10]', FALSE, 2), ('59157298-9a48-49c1-8aad-436362b2569d', q_id, 'C', '[3, 6, 9]', FALSE, 3), ('29e524d6-5ded-4a81-8653-e7bb1a6cab85', q_id, 'D', '[2, 4, 6, 8]', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 3) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '2d59fa31-daa9-493e-8ab7-7bc289546810';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'In C, which storage class retains a local variable''s value across multiple function calls?', 'A static local variable is initialized once and preserves its value between invocations of the function.', 1.00, 0.00, 'original', 'verified', '18182ccc9806871ba11242b3f82df088dd893b7708d79884a654e33557fda4b7', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('666d2459-90c2-4106-89c2-0e24a6196066', q_id, 'A', 'auto', FALSE, 1), ('5e0e0411-0dd2-4580-8b12-7c93462925ac', q_id, 'B', 'register', FALSE, 2), ('9fe6c5b0-1168-4cff-871e-ef86699b9460', q_id, 'C', 'static', TRUE, 3), ('fbce7ed5-1bf2-4df7-8c7f-a95fa0f04d41', q_id, 'D', 'extern', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 4) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '034924c5-82f8-4d56-887c-18055888300e';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'What happens when you try to modify a string character directly in Python using `s[0] = ''A''`?', 'Python strings are immutable; item assignment raises a TypeError.', 1.00, 0.00, 'original', 'verified', 'a34d8c994dc7a63f6bbea3797c158a29525d2116e961ab069034b8f59823f81b', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('0130b897-fd4e-4f93-8717-0f19a45d9755', q_id, 'A', 'First character changes to ''A''', FALSE, 1), ('6149112d-08b6-4cbe-8ee7-a91c4c34f146', q_id, 'B', 'TypeError is raised', TRUE, 2), ('b932b657-26a2-4de0-84b0-69854c3303d1', q_id, 'C', 'ValueError is raised', FALSE, 3), ('86601524-f37d-416e-8bb3-325db96bcd93', q_id, 'D', 'A new string is returned automatically', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 5) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '64c49223-b704-48ce-8f12-81ab4c68eede';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'In C, what does `*(arr + 3)` evaluate to for an integer array `int arr[] = {10, 20, 30, 40, 50};`?', 'Pointer arithmetic advances by 3 integer elements, so *(arr + 3) equals arr[3], which is 40.', 1.00, 0.00, 'original', 'verified', '961c795fd11baff2bc108d61ff0c2d19e1f0b4a06751104e1546a39ef2c43470', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('fc265ab0-5928-4578-872c-d6385d985a43', q_id, 'A', '10', FALSE, 1), ('5bdd86dc-fd14-4fac-8053-038e751c60aa', q_id, 'B', '30', FALSE, 2), ('a79c4f51-7d91-454a-83d8-0afb9ecd72ad', q_id, 'C', '40', TRUE, 3), ('56e27ff0-f1e9-4d46-8b35-c3bf3f896156', q_id, 'D', 'Address of arr[3]', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 6) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'cca67440-1b0b-4236-835b-40679d877133';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'Which Python keyword is used to create a generator function that yields values lazily?', 'Using yield turns a function into a generator that produces values one at a time on iteration.', 1.00, 0.00, 'original', 'verified', '92df8b1922532b81127e955fa32e87539a95ae107d890d7189e0efdd4ba8f696', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('96a4f886-c6e1-4c14-8f21-84cecaf599de', q_id, 'A', 'return', FALSE, 1), ('fe655bc3-496a-4765-86f6-eaf3e708ac4d', q_id, 'B', 'yield', TRUE, 2), ('18711f0a-d0ab-42dd-858e-2b48f6319ae3', q_id, 'C', 'async', FALSE, 3), ('d1d8405a-6ee7-4560-8fa1-a4b76435112a', q_id, 'D', 'lambda', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 7) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '6d5401b7-56d1-479c-8cec-58a1d19a7407';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'In C, which standard library function allocates zero-initialized contiguous memory for an array?', 'calloc(num, size) allocates memory for an array and initializes all bytes to zero.', 1.00, 0.00, 'original', 'verified', 'c4105e1eac32e9667e09ad3ef1c3b57232d213c08be3728aef335cf8d898d77e', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('5df321b9-d9fe-4651-889e-56072e68e271', q_id, 'A', 'malloc()', FALSE, 1), ('6960973d-41e0-4f41-8792-12dbc89761f6', q_id, 'B', 'calloc()', TRUE, 2), ('f21d1ebf-dd39-45c0-8a93-1e7710f177b6', q_id, 'C', 'realloc()', FALSE, 3), ('ac8be85c-c1f5-400c-8d6a-0ee8c6d5be64', q_id, 'D', 'free()', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 8) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '58af36e9-075f-4228-896b-dd3ffc21daf0';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'What is the worst-case time complexity of checking membership `x in d` for a Python dictionary `d` of size n (assuming good hash distribution)?', 'Dictionaries use hash tables: lookup is O(1) on average and O(n) in the rare worst-case hash collision.', 1.00, 0.00, 'original', 'verified', '6416cdae0e4c78b4361b593da7b988bf18d6aac010032d8ac5a3ef4d359a6067', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('89afbc3a-165d-413a-8a03-52c5e20df1dd', q_id, 'A', 'O(1) average / O(n) worst', TRUE, 1), ('65aaf028-a47e-45ae-8b95-865f6cbbe3a8', q_id, 'B', 'O(log n)', FALSE, 2), ('b138bab6-b700-442c-8fc6-06388adc89c0', q_id, 'C', 'O(n^2)', FALSE, 3), ('ebf1a3db-0e98-4562-8103-9376f3c695e8', q_id, 'D', 'Always O(n)', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 9) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'a6086fe8-a9e0-4674-856a-76c32b7acc65';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'Which C operator is used to access a structure member through a pointer to that structure?', 'The arrow operator (->) dereferences a struct pointer and accesses its member.', 1.00, 0.00, 'original', 'verified', 'e59685216c0c9d25c7c797e2e5bfdb42cd7750453851f8e35b98713d9ff19506', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('a4b2c51b-60a4-4594-85fd-89d51b109a36', q_id, 'A', '.', FALSE, 1), ('b54a4eba-2169-442d-83f9-1ed44fc9e9d4', q_id, 'B', '->', TRUE, 2), ('d44d2916-a00c-4c09-8984-add281daac13', q_id, 'C', '&', FALSE, 3), ('446adcb3-93af-4179-8def-af458cef49c6', q_id, 'D', '::', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 10) ON CONFLICT (examination_id, question_id) DO NOTHING;

  -- CSE: Data Structures and Algorithms
  SELECT id INTO s_id FROM public.examhub_subjects WHERE slug = 'au-r2021-cse-cs3301';
  ex_id := 'aded4011-22d5-46a3-8b68-fa1cb40de85e';
  INSERT INTO public.examhub_examinations (id, slug, title, description, mode, exam_kind, subject_id, regulation_id, branch_id, duration_minutes, total_questions, marks_per_question, negative_marks_per_wrong, randomize_questions, randomize_options, access_tier, test_category, is_free_branch_sample, syllabus_verified, is_published)
  VALUES (ex_id, 'au-r2021-cse-free-dsa', 'Data Structures and Algorithms', 'Free CSE diagnostic test on CS3301 Data Structures & Algorithms (10 MCQs, 15 mins).', 'college', 'practice', s_id, r2021, b_cse, 15, 10, 1.00, 0.00, TRUE, TRUE, 'free', 'free_sample', TRUE, TRUE, TRUE)
  ON CONFLICT (slug) DO NOTHING;
  q_id := '01be0874-3af5-4656-8f82-006844c7109a';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'Which traversal of a Binary Search Tree (BST) always produces elements in non-decreasing sorted order?', 'Inorder traversal visits Left -> Root -> Right, yielding BST keys in sorted ascending order.', 1.00, 0.00, 'original', 'verified', '66fb84492054896e9322e549ec0db81d2ac28105ed106983a0acc219072ec91b', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('b1b8e31a-7e9f-49b7-8df4-457a1f30c3d0', q_id, 'A', 'Preorder', FALSE, 1), ('fa8559a9-5966-4841-85f6-ec39deb419dc', q_id, 'B', 'Inorder', TRUE, 2), ('205d52a2-773a-4e9d-8e99-023503d1bd6d', q_id, 'C', 'Postorder', FALSE, 3), ('7ccaf0c3-4500-4994-861e-0ee4d74cd322', q_id, 'D', 'Level-order', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 1) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '09444f87-ed13-4938-8ee8-5d4bc8b75eea';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'In a circular queue of capacity N implemented with an array, what condition indicates the queue is full (leaving one slot empty)?', 'When advancing rear by one modulo N equals front, the circular buffer is full.', 1.00, 0.00, 'original', 'verified', 'f1ca60625913b95899afcf7d3230a5a0a9dbf527c2ebd4723f1e694f0a155a1f', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('2db0ce05-a8ab-479b-84c8-fb59bc5b6406', q_id, 'A', '(rear + 1) % N == front', TRUE, 1), ('d928a5c7-c8d0-4742-8be8-9d32796909ed', q_id, 'B', 'rear == front', FALSE, 2), ('2996d623-1e9e-4db3-8982-897ef52bc754', q_id, 'C', '(front + 1) % N == rear', FALSE, 3), ('8c576804-baa4-4364-85eb-efe390377cab', q_id, 'D', 'rear == N - 1', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 2) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '651adda0-1515-4c88-83db-b0731d3e7922';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'hard', 'What is the time complexity of building a binary heap from an unsorted array of n elements using bottom-up heapify?', 'Floyd''s bottom-up heap construction runs in linear O(n) time.', 1.00, 0.00, 'original', 'verified', '14f085d9ae3b243f09f7c830e336a019b3c467ce9aa07f67de0cb6be33e7dd6d', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('f0d22dbb-617a-4ee4-8de9-28dc99e12a39', q_id, 'A', 'O(n log n)', FALSE, 1), ('fe9af5e1-d044-4a10-8e8a-16ababedcea1', q_id, 'B', 'O(n)', TRUE, 2), ('4148199b-e8bb-480f-8825-ba23472c1e56', q_id, 'C', 'O(log n)', FALSE, 3), ('004a2a7d-7685-4fcf-8db8-3239c92ad42c', q_id, 'D', 'O(n^2)', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 3) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '2062d032-5654-47e1-8d75-e894922279a1';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'Which data structure is primarily used to evaluate a postfix arithmetic expression?', 'Operands are pushed onto a stack and popped when an operator is encountered.', 1.00, 0.00, 'original', 'verified', 'afde83b57129771a289d8bc9b379a50b1567f6644a0f1ef4ce2bff27a37d846f', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('e45c0032-cc98-41e4-81e1-54eb0b79c29c', q_id, 'A', 'Queue', FALSE, 1), ('a6bcf5b9-3858-409f-8cfa-dc8c91bc1d95', q_id, 'B', 'Stack', TRUE, 2), ('e1107b05-f2b2-40de-8820-1a79a6ba3d19', q_id, 'C', 'Binary Tree', FALSE, 3), ('8f43b4da-5d63-4680-8700-becfc947b6ad', q_id, 'D', 'Hash Map', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 4) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '47925754-143d-4fb9-88eb-b8ca3b8ab736';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'What is the maximum permissible balance factor range for every node in an AVL tree?', 'An AVL tree enforces |height(left) - height(right)| <= 1, i.e., balance factor in {-1, 0, 1}.', 1.00, 0.00, 'original', 'verified', '8b710aa88225c905cf355fc6ba813f69be5d2db0e8e712bf5ff6f7faa231559b', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('c9cfa6e4-2f0d-4174-8df6-53f489a0ccbe', q_id, 'A', '{0, 1}', FALSE, 1), ('2a30223b-9311-4b16-8033-5faadb162c10', q_id, 'B', '{-1, 0, 1}', TRUE, 2), ('16f333be-c40a-49fe-8baf-e6be6122db0e', q_id, 'C', '{-2, -1, 0, 1, 2}', FALSE, 3), ('0b094da0-1131-4dff-8e5f-e4838cf04fc6', q_id, 'D', '{-1, 1}', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 5) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '99b7d7f2-1670-43ec-831d-7c43b69bedf2';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'Which graph algorithm finds a Minimum Spanning Tree by repeatedly picking the lowest-weight edge that does not form a cycle?', 'Kruskal''s algorithm sorts edges by weight and uses Disjoint Set Union to avoid cycles.', 1.00, 0.00, 'original', 'verified', '9aa4f0c60af10a7d2107ce94d71b57392ba42b789c63b3d9c8e5413898faa414', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('e76382d1-e997-4e88-89ee-101017024233', q_id, 'A', 'Dijkstra''s algorithm', FALSE, 1), ('dda703f8-3b26-4fa8-8d40-cb3b073d19a8', q_id, 'B', 'Kruskal''s algorithm', TRUE, 2), ('0f95017f-8520-44cc-88ec-aab3fd1d61dd', q_id, 'C', 'Bellman-Ford algorithm', FALSE, 3), ('08b3c60f-d95c-4c17-805c-2928e5967d1c', q_id, 'D', 'Floyd-Warshall algorithm', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 6) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '3772651a-f594-4a4c-8f3a-3d1029489579';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'In open addressing hash tables, which probing technique reduces primary clustering?', 'Quadratic probing and double hashing eliminate primary clustering caused by linear probing.', 1.00, 0.00, 'original', 'verified', 'afc5b706a3614e731f969a813b1b98b3d6c9f9d21c29dccaefff6eede9f799f3', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('ff8a0b00-cf64-489c-8573-ffb1a8464653', q_id, 'A', 'Separate chaining', FALSE, 1), ('fd5fd8de-be2c-4d9b-8a78-d645a0b2306d', q_id, 'B', 'Linear probing', FALSE, 2), ('19739ead-ac03-4c15-8ed0-05b3700a8c19', q_id, 'C', 'Quadratic probing / Double hashing', TRUE, 3), ('5ab1748d-06b4-4735-82dd-7f375abee269', q_id, 'D', 'Direct addressing', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 7) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'e585b167-037d-4a3a-82e3-76ac74705ef4';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'What is the worst-case time complexity of QuickSort when the pivot is consistently the smallest element?', 'Unbalanced partitions of size 0 and n-1 degrade QuickSort to O(n^2).', 1.00, 0.00, 'original', 'verified', '41e0693225525bbdfc23ffc6d74999027a67a86db7acb06c8e92c7d7ebf4a52d', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('34d1c2c5-ea79-4301-81fa-406e52660bfb', q_id, 'A', 'O(n log n)', FALSE, 1), ('fec60754-1888-4d25-8578-579e1cfe3a3a', q_id, 'B', 'O(n)', FALSE, 2), ('3406d506-82dd-4500-8056-80840e225924', q_id, 'C', 'O(n^2)', TRUE, 3), ('5d831d42-0565-4b65-82bf-8f02da3ea860', q_id, 'D', 'O(log n)', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 8) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '93a3290c-3185-46ea-8e64-f02f52a749c5';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'Which traversal uses a Queue data structure to explore a graph level by level?', 'BFS visits vertices in order of distance from the source using a FIFO queue.', 1.00, 0.00, 'original', 'verified', '1cb8862ceb42d07d224bc697c5835b5282970ee7907b15daec6657b210cfacdd', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('30620bed-be52-4565-80cf-c6ed171b1748', q_id, 'A', 'Depth-First Search (DFS)', FALSE, 1), ('5a88ada3-d7c8-4038-8cf2-b9aee9529de7', q_id, 'B', 'Breadth-First Search (BFS)', TRUE, 2), ('851af0e1-4ee0-4090-887a-4552f3e17144', q_id, 'C', 'Topological Sort', FALSE, 3), ('34d5719d-d222-4366-863c-9a49507e215b', q_id, 'D', 'Prim''s Traversal', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 9) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '95d3dec5-9827-4704-8cf2-62366574179a';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'How many null pointers exist in a singly linked list with n nodes?', 'Only the last node''s next pointer is NULL in a standard singly linked list.', 1.00, 0.00, 'original', 'verified', '115bad52a879ef9eb212b1b6ee44c71fad15410666e80bb06ca36510b6e2a742', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('2b3d4ff8-878f-4f82-8c2e-fac3cf69d08c', q_id, 'A', '0', FALSE, 1), ('772be20f-8b21-47ce-8b29-049775d4985e', q_id, 'B', '1', TRUE, 2), ('a801433d-b238-44e9-8968-b3acf3ab7a7a', q_id, 'C', 'n', FALSE, 3), ('38343a55-999d-41e8-842a-7f7d6b0f120c', q_id, 'D', 'n + 1', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 10) ON CONFLICT (examination_id, question_id) DO NOTHING;

  -- CSE: Database Management Systems
  SELECT id INTO s_id FROM public.examhub_subjects WHERE slug = 'au-r2021-cse-cs3492';
  ex_id := '7b1f66a6-2227-480f-8b95-e5e796dab7fc';
  INSERT INTO public.examhub_examinations (id, slug, title, description, mode, exam_kind, subject_id, regulation_id, branch_id, duration_minutes, total_questions, marks_per_question, negative_marks_per_wrong, randomize_questions, randomize_options, access_tier, test_category, is_free_branch_sample, syllabus_verified, is_published)
  VALUES (ex_id, 'au-r2021-cse-free-dbms', 'Database Management Systems', 'Free CSE diagnostic test on CS3492 Database Management Systems (10 MCQs, 15 mins).', 'college', 'practice', s_id, r2021, b_cse, 15, 10, 1.00, 0.00, TRUE, TRUE, 'free', 'free_sample', TRUE, TRUE, TRUE)
  ON CONFLICT (slug) DO NOTHING;
  q_id := '053ef0f5-063b-4fe5-8dcb-4b25f605651f';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'Which normal form requires that every non-prime attribute is fully functionally dependent on the entire primary key (no partial dependencies)?', 'Second Normal Form (2NF) eliminates partial dependencies on composite candidate keys.', 1.00, 0.00, 'original', 'verified', 'd2872fa888afe8bfa36c6965931b6e2970a8b8cb422455124934e6da162fce89', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('352a26bb-6f6b-4db1-88c2-06d3c16a5055', q_id, 'A', '1NF', FALSE, 1), ('ca9b3a64-0f41-4183-8236-1095eb3b1fe1', q_id, 'B', '2NF', TRUE, 2), ('3627ecd8-35ab-4ba2-8689-b18ac0b0baad', q_id, 'C', '3NF', FALSE, 3), ('c142d775-b663-4c64-85e8-e50dcd6f5de3', q_id, 'D', '4NF', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 1) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'cd814f94-b16a-4b37-853d-f0ee3a2c6774';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'In Boyce-Codd Normal Form (BCNF), for every non-trivial functional dependency X -> Y, what must X be?', 'BCNF requires the determinant X of every non-trivial FD X -> Y to be a superkey.', 1.00, 0.00, 'original', 'verified', '1b20a00c92d100eb5c4af3ecea78d7a6766402afa395ee6b9b58fa9fad29ae39', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('aa2726e5-cbda-4bf0-8786-2458817df628', q_id, 'A', 'A foreign key', FALSE, 1), ('5e68c842-be05-49eb-8e7b-7ab7bd47f51b', q_id, 'B', 'A superkey', TRUE, 2), ('3b17ca3b-578d-4024-8eb3-ae6991535a70', q_id, 'C', 'A prime attribute', FALSE, 3), ('b7cda3b5-8a71-4554-827a-69a1f7b0e8fd', q_id, 'D', 'Atomic', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 2) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '50807e6c-e4af-433a-81f7-30713796f1ee';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'Which ACID property ensures that concurrent transactions do not interfere with each other''s intermediate states?', 'Isolation guarantees that concurrent execution leaves the database equivalent to a serial schedule.', 1.00, 0.00, 'original', 'verified', '4d535ef54a2e58946b8e3a83a70ecf50c886f2b513c5fbb3859ad6cdc86e0fbf', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('f4656e8d-6e69-4c9a-8d83-773c0d7473c7', q_id, 'A', 'Atomicity', FALSE, 1), ('fc7e5812-6583-46bf-863b-74c850949fb8', q_id, 'B', 'Consistency', FALSE, 2), ('3efcc7ca-9d8f-4538-8058-f8b71ad326d9', q_id, 'C', 'Isolation', TRUE, 3), ('7be4dae2-bca0-47a2-8411-bfd393df25bc', q_id, 'D', 'Durability', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 3) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '36ef7457-d471-42aa-807b-876c5583b2f9';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'Which SQL command removes all rows from a table without logging individual row deletions and cannot usually be rolled back in standard DDL semantics?', 'TRUNCATE deallocates table data pages quickly as a DDL operation while keeping the table structure.', 1.00, 0.00, 'original', 'verified', '62a54386afa0aadd813171c289146119f4fb1a28b0c7e09fbe374039c7065c3a', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('a1847ab5-1d6f-4f36-88f4-a43a3ac489d3', q_id, 'A', 'DELETE', FALSE, 1), ('c6a8bf65-482b-4f67-847c-74b77e970ef5', q_id, 'B', 'TRUNCATE', TRUE, 2), ('269555f4-5b51-4aa9-813c-b5520656d7ac', q_id, 'C', 'DROP', FALSE, 3), ('1645abe0-ff53-4e2f-81ab-5467de0dcdf0', q_id, 'D', 'ALTER', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 4) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'e38c7dcd-031f-4331-84d3-c928c377c98f';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'In a B+ tree, where are all actual record pointers (or data records) stored?', 'In a B+ tree, internal nodes store routing keys only, while all data pointers reside in linked leaf nodes.', 1.00, 0.00, 'original', 'verified', '3c32532e1ef95e061692f98e99dd5ed54523929cfd83d814a3081157c5866890', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('2d8e83b6-bbca-4ce7-8865-2898bacd4bc3', q_id, 'A', 'In root nodes only', FALSE, 1), ('b89b1b7d-5033-4860-837f-aa0574137580', q_id, 'B', 'In internal and leaf nodes', FALSE, 2), ('86a48a96-a67d-49ad-8568-aa280ebc4214', q_id, 'C', 'Only in leaf nodes', TRUE, 3), ('ed342f11-c54a-4dd6-811c-52787e1bb6e2', q_id, 'D', 'Only in hash buckets', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 5) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '5d688b9e-1ec0-41d1-80f5-a37e34e6cb5e';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'Which relational algebra operator combines tuples from two relations that satisfy a matching condition on common attributes?', 'Natural join matches tuples with equal values on identically named attributes.', 1.00, 0.00, 'original', 'verified', '8ecea5b2c4584568e481494b0b36dfcfe17736af5c71b57785b39ad53867ef29', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('74a7bea2-c297-450f-8e9d-a0dbf7486919', q_id, 'A', 'Projection', FALSE, 1), ('569b97b6-c55e-41c3-869c-c26357cc95b4', q_id, 'B', 'Union', FALSE, 2), ('0e515925-6d69-40d7-82a5-96c9367b97ef', q_id, 'C', 'Natural Join', TRUE, 3), ('aac6c4ff-d3bf-4e92-8155-d780f7fb531c', q_id, 'D', 'Set Difference', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 6) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '9eb37afe-0407-4f17-8db2-7af1386ff5ee';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'What problem occurs when a transaction reads data written by another uncommitted transaction that later aborts?', 'Reading uncommitted changes that are subsequently rolled back is a dirty read.', 1.00, 0.00, 'original', 'verified', '1be6043306d8252f38836cdd70682a7bd004eaf4b27886bde0eb5e330aa6522d', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('1ee562e8-73bc-4386-864d-08ac0649e234', q_id, 'A', 'Lost update', FALSE, 1), ('67c573a1-09fd-49ab-8752-baa7e13b87b2', q_id, 'B', 'Dirty read', TRUE, 2), ('95ea198a-b35e-419a-8258-f634f16a812d', q_id, 'C', 'Phantom lock', FALSE, 3), ('2f8ac983-6f81-4a87-823d-3c6fb3d775dc', q_id, 'D', 'Deadlock', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 7) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '159a894c-cd5b-40e8-8c34-e7e1df52319f';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'Which concurrency control protocol acquires locks in a growing phase and releases them only in a shrinking phase?', 'Two-Phase Locking separates lock acquisition (growing) from lock release (shrinking) to guarantee conflict serializability.', 1.00, 0.00, 'original', 'verified', '39d8b3a39c7249179fcc95f68acad949e7d61eee4dfcd69606954c9345795cfa', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('34d1c4c4-aa90-4787-8fbf-5aa568bc374b', q_id, 'A', 'Timestamp ordering', FALSE, 1), ('419ef83c-d5c3-4618-8ead-a974cea3c87b', q_id, 'B', 'Two-Phase Locking (2PL)', TRUE, 2), ('c034253b-75c3-4212-86d1-6c311b2d1721', q_id, 'C', 'Optimistic concurrency', FALSE, 3), ('55107924-2b87-4a90-8964-b7e014a2c7d8', q_id, 'D', 'Wait-Die', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 8) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '109dcbaa-0f74-46d9-89dd-1ecdec47ed47';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'In the CAP theorem for distributed databases, during a network partition (P), a system must choose between which two properties?', 'Under a partition, a distributed store trades off Consistency (C) versus Availability (A).', 1.00, 0.00, 'original', 'verified', '406023f841332fab15d24a715e9bdd8d8565a3752decb6c33a6ccce4f3f93707', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('121a4ce0-0695-491a-8a3e-f5fc3f5e6933', q_id, 'A', 'Atomicity and Durability', FALSE, 1), ('43f2fb4e-ee8d-4b52-8f3f-e0f6c6d6f383', q_id, 'B', 'Consistency and Availability', TRUE, 2), ('36a0ad8a-421b-4563-8457-2f31dbb6e40f', q_id, 'C', 'Isolation and Partitioning', FALSE, 3), ('2571823c-bb09-4340-8801-5829e71e7096', q_id, 'D', 'Speed and Replication', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 9) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '23b72d09-ecd7-487c-8cc0-5a4acb48dfbc';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'Which type of SQL JOIN returns all rows from the left table and matched rows (or NULLs) from the right table?', 'LEFT OUTER JOIN preserves every row from the left relation regardless of matches on the right.', 1.00, 0.00, 'original', 'verified', 'b2f651f6046e11dcc97cc5ac4d7f7542311df51ad1bac6a4438afa4b27453349', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('3531d8f0-6402-4160-8cd3-c5a53c0c4c5b', q_id, 'A', 'INNER JOIN', FALSE, 1), ('f92dc86b-5377-4076-8fc5-4e8505316964', q_id, 'B', 'LEFT OUTER JOIN', TRUE, 2), ('e00e73b6-8939-40ee-85b0-74f998f67466', q_id, 'C', 'RIGHT OUTER JOIN', FALSE, 3), ('605d00c9-e7d4-4f73-8bf1-f3f5bc1170b4', q_id, 'D', 'CROSS JOIN', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 10) ON CONFLICT (examination_id, question_id) DO NOTHING;

  -- CSE: Computer Networks
  SELECT id INTO s_id FROM public.examhub_subjects WHERE slug = 'au-r2021-cse-cs3591';
  ex_id := '76ec6589-99a2-4506-8a3b-5fea571868fb';
  INSERT INTO public.examhub_examinations (id, slug, title, description, mode, exam_kind, subject_id, regulation_id, branch_id, duration_minutes, total_questions, marks_per_question, negative_marks_per_wrong, randomize_questions, randomize_options, access_tier, test_category, is_free_branch_sample, syllabus_verified, is_published)
  VALUES (ex_id, 'au-r2021-cse-free-cn', 'Computer Networks', 'Free CSE diagnostic test on CS3591 Computer Networks (10 MCQs, 15 mins).', 'college', 'practice', s_id, r2021, b_cse, 15, 10, 1.00, 0.00, TRUE, TRUE, 'free', 'free_sample', TRUE, TRUE, TRUE)
  ON CONFLICT (slug) DO NOTHING;
  q_id := '538c6c3b-d24c-47a9-87b6-e099c8204209';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'Which OSI layer is responsible for logical IP addressing and packet routing across networks?', 'The Network layer (Layer 3) handles logical IP addressing and path selection/routing.', 1.00, 0.00, 'original', 'verified', 'e09c87e5bcf6c4bb4bfb95a7d64e35db2af1f97704ed974514de971824ebc0cb', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('f5fad2a1-a616-47ab-8213-09a4b1bc37fa', q_id, 'A', 'Data Link Layer', FALSE, 1), ('484853a3-b11a-43eb-8e16-d67fd014a34a', q_id, 'B', 'Network Layer', TRUE, 2), ('77ac57d9-7a59-4759-8863-2a7f3aca5a1b', q_id, 'C', 'Transport Layer', FALSE, 3), ('dec31edd-4dde-4127-8b30-0b5488851a58', q_id, 'D', 'Session Layer', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 1) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'ab7ef645-a43f-4a63-8186-bcb6a47cc8bf';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'How many usable host addresses are available in an IPv4 /26 subnet?', 'With a /26 prefix, 6 host bits remain: 2^6 - 2 = 64 - 2 = 62 usable host addresses.', 1.00, 0.00, 'original', 'verified', 'a7ea27050a23aab1d0603656dee47801742df8a2209249837da40b6b2c17025f', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('8ebc5dfa-cf5d-4b21-8d78-ef60fe167b84', q_id, 'A', '30', FALSE, 1), ('b4e9759a-872d-4ef4-8002-222c08837246', q_id, 'B', '62', TRUE, 2), ('0f80d303-5603-42d5-83dd-8d0c11a8394d', q_id, 'C', '64', FALSE, 3), ('84145505-6d3d-4776-8632-758f2991a7d7', q_id, 'D', '126', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 2) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'f0b5b927-b22a-4e9f-81d7-ac5fadefbdcc';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'Which protocol translates domain names like annauniv.edu into IP addresses?', 'The Domain Name System (DNS) resolves human-readable hostnames to IP addresses.', 1.00, 0.00, 'original', 'verified', '7ae8ee85063a9e92f85cf9dc10ffa257284aecba99c66d279c60055bca03339b', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('42f124bb-6bf8-49da-8e78-af154eea4098', q_id, 'A', 'DHCP', FALSE, 1), ('b0d4c04e-219c-4ba1-85e7-76f96e51637c', q_id, 'B', 'ARP', FALSE, 2), ('a797ee37-9e33-497d-8cce-e93801cb84fa', q_id, 'C', 'DNS', TRUE, 3), ('74ac8cd6-eee5-4e2e-8b84-dec94497012f', q_id, 'D', 'ICMP', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 3) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '5977f058-bf7c-43b5-82fd-99d92e0cd8da';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'What is the three-step sequence used by TCP to establish a reliable connection?', 'TCP uses the 3-way handshake: SYN, SYN-ACK, and ACK.', 1.00, 0.00, 'original', 'verified', '6c8b7e3a7fd883fba7c70af14fca0bc80270afaf69d37b2598eaa81af803b3f0', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('bb475b73-0f98-4b10-8966-ee5488a82f25', q_id, 'A', 'SYN -> ACK -> FIN', FALSE, 1), ('62c2b6b7-ac0f-4e59-8aba-d3113ba33a73', q_id, 'B', 'SYN -> SYN-ACK -> ACK', TRUE, 2), ('004c0044-dd98-458f-873c-ae90e703c245', q_id, 'C', 'ACK -> SYN -> RST', FALSE, 3), ('d62b93b2-ada3-437f-894a-8e8ee930a5c9', q_id, 'D', 'HELLO -> SYN -> ACK', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 4) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '01e72b83-64ad-4385-8d72-140fd8ed199b';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'Which error-detection method appends a remainder obtained by modulo-2 polynomial division?', 'CRC treats bitstreams as polynomials over GF(2) and appends the division remainder.', 1.00, 0.00, 'original', 'verified', '1b014f13927c2007e02b0aff78c0dfa89de8320634a764a473eaa1db5032ec35', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('b139bc7f-b435-42b0-87bd-74b1ba8afbb3', q_id, 'A', 'Parity check', FALSE, 1), ('b23d2efc-571d-4ee0-86dc-1a3e8b1e04f8', q_id, 'B', 'Checksum', FALSE, 2), ('1c19b6c9-e6a4-49c4-88eb-6da673dca81e', q_id, 'C', 'Cyclic Redundancy Check (CRC)', TRUE, 3), ('50b95ae6-f6f4-47c8-8105-0e1f69e75564', q_id, 'D', 'Hamming code', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 5) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '61f9c06b-5175-40da-8ac7-3498d5773672';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'Which routing protocol uses Dijkstra''s shortest path first (link-state) algorithm?', 'OSPF (Open Shortest Path First) is a link-state routing protocol using Dijkstra''s algorithm.', 1.00, 0.00, 'original', 'verified', '7049041fe40f11ffde249cd6efcedafc066f180b0a73243328cc1d518813a034', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('55237576-9a07-4e64-8fa6-ac4d607d8678', q_id, 'A', 'RIP', FALSE, 1), ('77953328-eed4-4411-8526-1afcd94047f4', q_id, 'B', 'OSPF', TRUE, 2), ('abda4be0-99e0-45fb-847e-5650f099df38', q_id, 'C', 'BGP', FALSE, 3), ('837db1f7-880a-484d-8247-246167784fa4', q_id, 'D', 'ARP', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 6) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '6cf21227-3638-4563-87d3-b8da36fd91b7';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'During TCP congestion control, how does the congestion window (cwnd) grow in the Slow Start phase?', 'In Slow Start, cwnd increases by 1 MSS for each ACK received, effectively doubling each RTT.', 1.00, 0.00, 'original', 'verified', '7e88d7d3ef7782901b9950e0ec9315618906da5405a188d47fe6794c0b3f8e75', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('718a6d2f-9672-4c85-86ca-d6d0f626a6a7', q_id, 'A', 'Linearly by 1 MSS per RTT', FALSE, 1), ('e6b54fac-7d3e-4c5b-85c0-47d8813d4d0f', q_id, 'B', 'Exponentially (doubles every RTT)', TRUE, 2), ('6746360d-840b-4028-8e46-d6ec53712ab3', q_id, 'C', 'Remains constant', FALSE, 3), ('ec8f5f83-45ef-4ec2-8c33-a760978ff019', q_id, 'D', 'Halves every RTT', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 7) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'd509c867-5173-43b1-8919-28bd4bcf5fdb';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'Which MAC protocol is used by classic wired IEEE 802.3 Ethernet to handle shared-medium collisions?', 'Wired Ethernet uses Carrier Sense Multiple Access with Collision Detection (CSMA/CD).', 1.00, 0.00, 'original', 'verified', '23fffd31368bda64252a9cc337cf4a77fc154e91ffaabb10441448d88e60e914', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('af52eb2e-38e1-4309-830e-030bd8b6896e', q_id, 'A', 'CSMA/CA', FALSE, 1), ('b261c463-a2d6-4c36-89f2-f10a00c3b693', q_id, 'B', 'CSMA/CD', TRUE, 2), ('0b77689b-91d5-407e-8148-353167ce4de4', q_id, 'C', 'Token Ring', FALSE, 3), ('9c18ca3d-927a-4c4a-8c49-dc27bc7b622d', q_id, 'D', 'ALOHA', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 8) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '2586bc1b-6192-4b2b-883d-7753b45deda2';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'What is the default well-known port number for HTTPS traffic?', 'HTTPS runs over TLS on port 443 (whereas plain HTTP uses port 80).', 1.00, 0.00, 'original', 'verified', '065811b6fe1e2e7d42ecf80b7083dd238aa85f3bfaefa75c07ce78b9740b371e', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('9ab87d57-f548-4176-8217-69a224157814', q_id, 'A', '21', FALSE, 1), ('0afce50b-0a92-4005-8d34-31349793a6a5', q_id, 'B', '53', FALSE, 2), ('05848a96-8262-4b09-830b-a82cc257a998', q_id, 'C', '80', FALSE, 3), ('1af4d470-f348-44df-84c4-b0211c5a7aee', q_id, 'D', '443', TRUE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 9) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '89b3ce29-411d-4c06-8a61-c43f68bacfcc';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'Which IPv4 protocol resolves a known IP address to its local Ethernet MAC address?', 'Address Resolution Protocol (ARP) maps a Layer-3 IPv4 address to a Layer-2 MAC address.', 1.00, 0.00, 'original', 'verified', '80b4aecaf6f1c23f5f2e754629f9a164c432b81d3f1cb1b6f01a4ddcdc70b633', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('afa977c1-b8f8-4bc5-80dc-29128e996ce7', q_id, 'A', 'RARP', FALSE, 1), ('cd41f009-f34b-449f-88a1-91cd174ee0e7', q_id, 'B', 'ARP', TRUE, 2), ('49a3611b-1630-4e3b-89da-c255e9973003', q_id, 'C', 'DNS', FALSE, 3), ('e0f721ed-2bc5-4fe6-8eb7-872a98eba1ba', q_id, 'D', 'NAT', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 10) ON CONFLICT (examination_id, question_id) DO NOTHING;

END $$;
