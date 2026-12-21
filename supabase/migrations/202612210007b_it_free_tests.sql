-- TECHLURA ExamHub Migration 0007b: IT Free Sample Tests (4 Tests, 40 Unique MCQs, 160 Options)
-- Depends on: 202612210005_anna_university_schema.sql, 202612210006_anna_university_seed.sql
-- Idempotent seed (ON CONFLICT DO NOTHING).

DO $$
DECLARE
  r2021 UUID;
  b_it UUID;
  s_id UUID;
  ex_id UUID;
  q_id UUID;
BEGIN
  SELECT id INTO r2021 FROM public.examhub_regulations WHERE code = 'R2021';
  SELECT id INTO b_it FROM public.examhub_branches WHERE code = 'IT';

  -- IT: Python Programming
  SELECT id INTO s_id FROM public.examhub_subjects WHERE slug = 'au-r2021-it-ge3151';
  ex_id := 'edeafdab-c111-4f53-806e-f51c357fa179';
  INSERT INTO public.examhub_examinations (id, slug, title, description, mode, exam_kind, subject_id, regulation_id, branch_id, duration_minutes, total_questions, marks_per_question, negative_marks_per_wrong, randomize_questions, randomize_options, access_tier, test_category, is_free_branch_sample, syllabus_verified, is_published)
  VALUES (ex_id, 'au-r2021-it-free-python', 'Python Programming', 'Free IT diagnostic test covering GE3151 Python Programming (10 MCQs, 15 mins).', 'college', 'practice', s_id, r2021, b_it, 15, 10, 1.00, 0.00, TRUE, TRUE, 'free', 'free_sample', TRUE, TRUE, TRUE)
  ON CONFLICT (slug) DO NOTHING;
  q_id := '192e88ca-a1bf-45df-832d-89ce91ee4e18';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'What does `len({1, 2, 2, 3, 3, 3})` return in Python?', 'A Python set stores only unique elements {1, 2, 3}, so its length is 3.', 1.00, 0.00, 'original', 'verified', '848d34f618db55269391409ab18201528ecea615ced479a9680902030af88639', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('c3728d4d-1680-407b-88c8-99d9dd7d619e', q_id, 'A', '6', FALSE, 1), ('3ab413ce-10cf-4cb0-8895-e0d526e39ca1', q_id, 'B', '3', TRUE, 2), ('bf3dbc62-e540-4a48-8a4e-1ab1b0ad7f76', q_id, 'C', '4', FALSE, 3), ('fba3e829-0868-4ca7-80aa-b79e5d7ba4a8', q_id, 'D', 'Raises TypeError', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 1) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'c049fffb-6ebb-4fa5-8d6d-b9e65ba2aab3';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'Which built-in Python function converts an iterable of (key, value) pairs into a dictionary?', 'dict() constructs a dictionary from key-value pairs.', 1.00, 0.00, 'original', 'verified', 'f9d7fed6e80ef4d8a5bd95c580ff7d02723651bc403debc103de900617b8d585', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('82e6fa70-c85b-4f94-8116-0c113997300a', q_id, 'A', 'list()', FALSE, 1), ('3f99912a-b7ef-41f5-8a47-a0ab0cfc96a3', q_id, 'B', 'dict()', TRUE, 2), ('3cf35fdb-d486-4f5f-8246-c579396b80cb', q_id, 'C', 'zip()', FALSE, 3), ('2e14f69a-d850-4729-8148-bb0d54137c89', q_id, 'D', 'set()', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 2) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '2e11ff4c-77ea-4acb-866e-abeecece1593';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'What is the result of `[x * 2 for x in [1, 2, 3] if x > 1]`?', 'The filter x > 1 selects 2 and 3, doubling them to [4, 6].', 1.00, 0.00, 'original', 'verified', 'b200accb1334ac293fc6b47baed127de217b1885c6a34a9f98f10a81abcd805c', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('d571bbb2-9cc3-40d1-8bdf-87525c650b59', q_id, 'A', '[2, 4, 6]', FALSE, 1), ('43570c10-9cf1-4083-83e2-585371050236', q_id, 'B', '[4, 6]', TRUE, 2), ('9f1bc6fb-f34c-499f-8bab-de9207f9b1be', q_id, 'C', '[2, 3]', FALSE, 3), ('b75982b9-a16a-429d-8364-5bffd1f9c6bb', q_id, 'D', '[1, 4, 6]', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 3) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '8af8b1bc-84c9-412e-8be8-e1d5966eeb55';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'In Python, which file mode opens a file for writing and truncates any existing content, creating the file if absent?', 'Mode ''w'' opens for writing, truncating existing files or creating a new one.', 1.00, 0.00, 'original', 'verified', 'b214c4c0acf7e24b84bb74af3c3ecc58d8972cdd4fd4222dfde59903f75070eb', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('5db82673-0530-45c3-8ea0-940cf089946f', q_id, 'A', '''r''', FALSE, 1), ('b936ec8d-6e65-4f23-814d-7ae5230c2b2c', q_id, 'B', '''a''', FALSE, 2), ('dc42a11d-b763-41bf-8821-66269d20ede1', q_id, 'C', '''w''', TRUE, 3), ('eb64f016-607a-4515-864d-5f9ad73db695', q_id, 'D', '''x''', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 4) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'bda8f1f5-d4ff-4f47-861a-ef98ffeda03b';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'What is the output of `''ExamHub''[::-1]`?', 'Slice step -1 reverses the string to ''buHmaxE''.', 1.00, 0.00, 'original', 'verified', 'd2252c1da730900605d91a9b358d5154ed494ddbf2d4311129874991e4756adf', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('5ab27b98-8d0c-468f-8a5c-0133e142080f', q_id, 'A', '''ExamHub''', FALSE, 1), ('d1409934-b6f0-4a75-816f-eb54e0b4d36c', q_id, 'B', '''buHmaxE''', TRUE, 2), ('b790e47e-9538-45f6-858c-9253e2cd1a2b', q_id, 'C', '''E''', FALSE, 3), ('1edd28f5-ca4a-403e-847b-3cec9edf9db0', q_id, 'D', 'IndexError', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 5) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'e328119a-4e9e-456b-8c50-78d4fa04b29e';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'Which statement ensures a file resource is automatically closed even if an exception occurs inside the block?', 'The with context manager calls f.__exit__() and closes the file reliably.', 1.00, 0.00, 'original', 'verified', 'e84d53cb72ce8aadfb558aa0caf88755c8cbbdba22fdbd2c0de5eda992974167', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('60b29dfb-1ee2-4442-824b-25e4238d8802', q_id, 'A', 'try ... finally only', FALSE, 1), ('934a9ac4-ed42-48de-8adb-88dc9bd4e80b', q_id, 'B', 'with open(...) as f:', TRUE, 2), ('f91ed238-bc9e-4e9e-89ca-ac21b70d8e1b', q_id, 'C', 'del f', FALSE, 3), ('e80cd6aa-33ff-4878-86e0-9c259ee14df7', q_id, 'D', 'import close', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 6) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '1ba91234-4ab7-4d1b-8ce8-30f81b2f49a5';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'What is the difference between `list.sort()` and `sorted(list)` in Python?', 'list.sort() mutates the list in place and returns None; sorted() creates and returns a new list.', 1.00, 0.00, 'original', 'verified', 'c1732d44d1b0970fe3ed60c56c2807f1b4d2d819b944c05dd4f797f6ce58f201', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('1c61aa73-65de-4c84-8b01-4494e1d6e62b', q_id, 'A', 'sort() returns a new list; sorted() modifies in place', FALSE, 1), ('30ebd472-6734-40a2-89ef-1a1a516f2984', q_id, 'B', 'sort() modifies in place and returns None; sorted() returns a new sorted list', TRUE, 2), ('09d0711e-60f6-4d49-8ae1-457bcc629466', q_id, 'C', 'Both return a new list', FALSE, 3), ('5f96979b-f741-4a48-882f-11344ed835e6', q_id, 'D', 'sorted() works only on numbers', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 7) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '339a556a-4cf6-4f29-8af3-b94a52f32587';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'What does `*args` allow in a Python function definition?', '*args collects extra positional arguments into a tuple.', 1.00, 0.00, 'original', 'verified', '91df9c5270383d31040b821eafcc6c71c72682ee3fbad723a675737712b5818d', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('477f1921-050d-4d32-861d-fe2f15a43ed2', q_id, 'A', 'Keyword-only arguments', FALSE, 1), ('de019e16-5976-4e2e-8489-2cc4192ed5f6', q_id, 'B', 'Variable number of positional arguments', TRUE, 2), ('1ba0f0c7-df91-43bc-8a9a-b7b1d4b23437', q_id, 'C', 'Pointer dereferencing', FALSE, 3), ('76035c9b-6900-40a6-84e8-70f8667672a2', q_id, 'D', 'Required default values', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 8) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '5ed5f2b7-51e8-49c4-8a12-04b1a8c3adc9';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'Which exception is raised when accessing a missing key using `my_dict[''missing'']`?', 'Direct bracket lookup for an absent dictionary key raises KeyError.', 1.00, 0.00, 'original', 'verified', '527a89ca25224632c871d03d9afec7bb750ddc9258447b6641e935ef8ec72f5e', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('91c1144e-c5fd-4734-850d-b1669197bd73', q_id, 'A', 'IndexError', FALSE, 1), ('7cbfcf53-2060-44a9-803e-7490dbd2be4f', q_id, 'B', 'KeyError', TRUE, 2), ('9ddfbd53-3861-451d-82cc-03686d314440', q_id, 'C', 'AttributeError', FALSE, 3), ('46af3788-9430-4a08-8999-ae4ba01fab78', q_id, 'D', 'NameError', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 9) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '117f66cd-314f-457e-8785-2ebde78bd654';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'What is the output of `bool([])` and `bool([0])` respectively?', 'An empty list is falsy (False), whereas a non-empty list [0] is truthy (True).', 1.00, 0.00, 'original', 'verified', '0d0969deb5ce4feac82193690336293ab557f79520a78dd080fe9ba3aa6cbfa5', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('98f7655a-4a06-4768-89f5-7d52ac7f95a5', q_id, 'A', 'False, False', FALSE, 1), ('8eadfad4-ece0-49a9-8574-ed5d0668f0f3', q_id, 'B', 'False, True', TRUE, 2), ('b0849b73-e6b1-405d-8b7f-7c0134547f91', q_id, 'C', 'True, False', FALSE, 3), ('3cea20fa-8922-4823-8f7d-bb9bafb36436', q_id, 'D', 'True, True', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 10) ON CONFLICT (examination_id, question_id) DO NOTHING;

  -- IT: Database Management Systems
  SELECT id INTO s_id FROM public.examhub_subjects WHERE slug = 'au-r2021-it-cs3492';
  ex_id := 'e027e8dc-713e-4f51-8a50-00b3cc1185f7';
  INSERT INTO public.examhub_examinations (id, slug, title, description, mode, exam_kind, subject_id, regulation_id, branch_id, duration_minutes, total_questions, marks_per_question, negative_marks_per_wrong, randomize_questions, randomize_options, access_tier, test_category, is_free_branch_sample, syllabus_verified, is_published)
  VALUES (ex_id, 'au-r2021-it-free-dbms', 'Database Management Systems', 'Free IT diagnostic test on CS3492 Database Management Systems (10 MCQs, 15 mins).', 'college', 'practice', s_id, r2021, b_it, 15, 10, 1.00, 0.00, TRUE, TRUE, 'free', 'free_sample', TRUE, TRUE, TRUE)
  ON CONFLICT (slug) DO NOTHING;
  q_id := '20fc0a01-1058-48c7-83b8-9b54dcfef55d';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'Which constraint guarantees that every value in a column is unique and cannot be NULL?', 'A PRIMARY KEY enforces both uniqueness and NOT NULL.', 1.00, 0.00, 'original', 'verified', 'c7b63054347ca79230a3e8140e3b3e8bcf84e4d6b3f50c3693d6229982a93af0', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('c5f3eac9-47e7-4e1c-8aa3-7e0e137546d0', q_id, 'A', 'FOREIGN KEY', FALSE, 1), ('3200579c-8195-4225-8428-1bc3b51ac912', q_id, 'B', 'PRIMARY KEY', TRUE, 2), ('ca7915d5-70e8-4714-83ec-0284c55ba7ec', q_id, 'C', 'CHECK', FALSE, 3), ('e75b6661-826f-4940-8c09-451dc3c68bdd', q_id, 'D', 'DEFAULT', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 1) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'b5904241-7352-4b7f-8829-217759d4cf0b';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'Which SQL aggregate clause filters groups created by `GROUP BY`?', 'HAVING filters aggregated groups after GROUP BY, whereas WHERE filters rows beforehand.', 1.00, 0.00, 'original', 'verified', '1e53b24a60ac6adb6c5de79dc4623b835884989613111eddf7e975dbf9dffa55', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('f656d7ac-ba34-4f54-8d8e-3326a84f85ae', q_id, 'A', 'WHERE', FALSE, 1), ('8f9c4efb-5e90-4b80-8d05-961dcbfe693e', q_id, 'B', 'HAVING', TRUE, 2), ('c97dd0e1-dc99-4519-8238-a1f4da42b7f2', q_id, 'C', 'ORDER BY', FALSE, 3), ('13f3a7c8-48c3-4d32-8834-6bea572409e0', q_id, 'D', 'LIMIT', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 2) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '6f4e2fa7-2409-4641-8699-5b8f9bbc2a0a';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'In an ER diagram, what shape represents a relationship set?', 'Standard Chen ER notation uses diamonds for relationship sets.', 1.00, 0.00, 'original', 'verified', 'f44d5aad8925a041e69a4483221f2b5493c3a2074d28aeb904a65589448a02f3', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('5b1520d2-bec8-42ab-8027-d7dacef4d19d', q_id, 'A', 'Rectangle', FALSE, 1), ('754c84ef-5cd9-4096-84c2-52cd6e074dc7', q_id, 'B', 'Ellipse', FALSE, 2), ('a4e97d95-c4a7-4042-8024-3d70fd3539c1', q_id, 'C', 'Diamond', TRUE, 3), ('d32ddd32-4dde-4ea1-8acf-7c6debfa3da9', q_id, 'D', 'Double rectangle', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 3) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'ff662681-924c-4f96-86ab-88f613475a0b';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'What is a transitive dependency in relational normalization?', 'Transitive dependency occurs when a non-prime attribute determines another non-prime attribute; 3NF removes it.', 1.00, 0.00, 'original', 'verified', 'cb813899e5958980ad1663bca937c86f246df7f4089476cf7e9fb652b1d7ba08', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('cf86dee2-042a-4edd-86d4-97b671162cd9', q_id, 'A', 'A -> B and B -> C where A is primary key and B, C are non-prime attributes', TRUE, 1), ('d610ed32-5077-4e35-8d5c-6624e070a0a7', q_id, 'B', 'A composite key containing 3 columns', FALSE, 2), ('349c25e6-4da9-44cc-8dbb-ffa07bb2f88a', q_id, 'C', 'A foreign key referencing itself', FALSE, 3), ('3117e34c-1037-44af-879f-ed574f19a117', q_id, 'D', 'A multi-valued dependency', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 4) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '718dcb1c-e714-4044-886c-e969da9b022d';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'Which transaction log strategy records changes to stable storage before modifying database pages on disk?', 'WAL requires log records to hit disk before the corresponding dirty data pages are flushed.', 1.00, 0.00, 'original', 'verified', '4c639cb1d2ee50745b68858131fd7ed9a1e687b48dca379526b9c00f961db51c', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('27cd3319-a30c-45e6-80d0-ba3b807a2761', q_id, 'A', 'Checkpointing only', FALSE, 1), ('f3b6ed35-cbee-4f81-823f-1f3995f2f46f', q_id, 'B', 'Write-Ahead Logging (WAL)', TRUE, 2), ('1b710bd0-6783-4334-8742-554e075c022d', q_id, 'C', 'Shadow paging', FALSE, 3), ('44fe7ad9-b15a-483c-8b15-a8f60d3c94d7', q_id, 'D', 'Hash indexing', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 5) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'c0fdc9f1-7a93-4892-8298-9f2adace8bd7';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'Which SQL operator checks whether a subquery returns at least one row?', 'EXISTS evaluates to TRUE if the correlated or uncorrelated subquery produces one or more rows.', 1.00, 0.00, 'original', 'verified', '64a13e1134f181bd2f6692aa9c31b4bd8bf991f607293b2eba006f0cb3c760ce', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('776e1930-abb1-467c-8e32-9d1fe2ab9588', q_id, 'A', 'IN', FALSE, 1), ('a5d3a2d6-fbef-4e5f-8b4d-21bba5f23be9', q_id, 'B', 'EXISTS', TRUE, 2), ('d0b30465-efd0-4809-84a7-522660cf44ba', q_id, 'C', 'BETWEEN', FALSE, 3), ('b0ce8e1b-ee5c-4027-89b6-821a415d8f3b', q_id, 'D', 'LIKE', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 6) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '0089e088-b917-48e3-8fc3-12814b59ab9e';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'What is the degree (arity) of a relation with 5 columns and 120 rows?', 'Degree is the number of attributes (columns), while cardinality is the number of tuples (rows).', 1.00, 0.00, 'original', 'verified', '6f7c711c6fc5195ce7269022134312eb0dff54272d0a47d3544458942a381e21', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('f940c262-103e-479a-8d8b-7fcadb096488', q_id, 'A', '120', FALSE, 1), ('9df00000-c803-4b16-8a35-a0b368b177b3', q_id, 'B', '5', TRUE, 2), ('941345d4-cc12-431c-8aac-c5b56e89dc0f', q_id, 'C', '125', FALSE, 3), ('33b8101a-5e9d-4de1-8a5a-8f461fc28dca', q_id, 'D', '600', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 7) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '6e037247-406f-4dd7-89a8-7941c153742d';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'hard', 'Which isolation anomaly occurs when re-running a range query within the same transaction sees newly inserted rows?', 'Phantom reads happen when new rows matching a WHERE predicate are committed by another transaction mid-scan.', 1.00, 0.00, 'original', 'verified', 'de156c8f6bb297b9c4a037899bc2e0adb8107babb598532bdb11b031413a8572', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('306bfba1-c197-4d4f-8088-e20dd208a4a7', q_id, 'A', 'Dirty read', FALSE, 1), ('afc23eae-60a1-4ecf-81cb-e9e8058b53b2', q_id, 'B', 'Phantom read', TRUE, 2), ('99c65764-6c4f-43a1-833d-49848584173a', q_id, 'C', 'Write skew', FALSE, 3), ('2916b843-38f3-453c-8f49-0d46fe3c7299', q_id, 'D', 'Cascading abort', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 8) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '5665b8ae-f5d0-4b62-8b2c-27d3cc664a24';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'What does the SQL `COALESCE(a, b, ''N/A'')` function return?', 'COALESCE returns the first non-NULL value from left to right.', 1.00, 0.00, 'original', 'verified', '2859a5a64262fcbef604a07d2eb102cc07293eae6d8a2dcd6cacb896132b04be', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('f0ac0af9-71aa-4142-8a6f-84b89b93fba0', q_id, 'A', 'The largest value', FALSE, 1), ('e5748d44-83f4-4706-85fd-de4f23ccd922', q_id, 'B', 'The first non-NULL expression', TRUE, 2), ('c51a6665-4729-465c-8ead-c53e92174753', q_id, 'C', 'Concatenation of all arguments', FALSE, 3), ('e42222fa-35ff-4206-8fd9-63ccb4af06a5', q_id, 'D', 'Count of NULLs', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 9) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '65aeb904-cd43-49f4-872b-e457c99a6575';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'Which index structure is optimized for equality lookups in O(1) average time but inefficient for range queries?', 'Hash indexes excel at exact equality predicates (=) but cannot scan sorted ranges efficiently.', 1.00, 0.00, 'original', 'verified', 'a92a7a50b7b4cd9db0251b8c9827886b9cf852980560e606e1fc5d8cd0149126', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('4d97cebd-af66-4fc3-811d-68aa3cc9ca6a', q_id, 'A', 'B+ Tree index', FALSE, 1), ('5f0e1f8a-cd6a-4dff-86f1-24c3219a79e5', q_id, 'B', 'Hash index', TRUE, 2), ('64863d11-03b7-4791-8c7b-d4b6340408cc', q_id, 'C', 'Bitmap index', FALSE, 3), ('393c86e2-078d-44ae-88bd-36b918ba6a8e', q_id, 'D', 'Clustered B-Tree', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 10) ON CONFLICT (examination_id, question_id) DO NOTHING;

  -- IT: Web Technology
  SELECT id INTO s_id FROM public.examhub_subjects WHERE slug = 'au-r2021-it-it3401';
  ex_id := '40331333-f214-4b12-83f5-5bf801e82c88';
  INSERT INTO public.examhub_examinations (id, slug, title, description, mode, exam_kind, subject_id, regulation_id, branch_id, duration_minutes, total_questions, marks_per_question, negative_marks_per_wrong, randomize_questions, randomize_options, access_tier, test_category, is_free_branch_sample, syllabus_verified, is_published)
  VALUES (ex_id, 'au-r2021-it-free-web', 'Web Technology', 'Free IT diagnostic test on IT3401 Web Essentials & IT3501 Full Stack Web (10 MCQs, 15 mins).', 'college', 'practice', s_id, r2021, b_it, 15, 10, 1.00, 0.00, TRUE, TRUE, 'free', 'free_sample', TRUE, TRUE, TRUE)
  ON CONFLICT (slug) DO NOTHING;
  q_id := '9fded8f8-1ba2-4075-8772-39cc67473ec1';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'Which HTTP method is idempotent and typically used to replace or update an entire resource?', 'PUT is idempotent and replaces the target resource representation; POST is non-idempotent.', 1.00, 0.00, 'original', 'verified', '629e084c22384712b471e19600c3aa716c26833c5bb697ee393327f48b369823', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('b1be5762-a1bc-429e-841f-6d6197808ec7', q_id, 'A', 'POST', FALSE, 1), ('23a1c851-a1d0-4948-88b7-b8ee079baf88', q_id, 'B', 'PUT', TRUE, 2), ('bde3c926-72aa-4c8a-8405-69efa03a5ade', q_id, 'C', 'CONNECT', FALSE, 3), ('04f3bc0d-da64-459b-8795-42d07272c013', q_id, 'D', 'PATCH', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 1) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '2969852b-1625-43de-8ebb-e3ea8ac7717a';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'In CSS, which `display` layout model arranges children along a single main axis (row or column)?', 'Flexbox (display: flex) is a one-dimensional layout system along a main and cross axis.', 1.00, 0.00, 'original', 'verified', 'f91b7ab9eef0b4b3c0f149dc1f741de778f90057550df1803d131381426b3a39', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('a70d9afa-d7fe-4517-8954-28b65f043595', q_id, 'A', 'display: block', FALSE, 1), ('5dfdb893-d5de-4ba2-8287-2ec3532e7acb', q_id, 'B', 'display: flex', TRUE, 2), ('e6cad55a-215f-4648-85fb-139578b7f6fc', q_id, 'C', 'display: inline', FALSE, 3), ('de40499b-5596-46c2-8f85-0af821c754c3', q_id, 'D', 'display: table', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 2) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '9249019c-742e-4a08-8670-d3118dd26dcc';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'Which browser API allows JavaScript to attach a handler when a user clicks a DOM element?', 'addEventListener registers event callbacks cleanly without overwriting existing listeners.', 1.00, 0.00, 'original', 'verified', 'd2d6cd64af7d48156b8f3224ec55797ab924026659b02dfe97b68308777fd801', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('c6148733-6c77-40ea-846d-d3880c38bda4', q_id, 'A', 'element.addEventListener(''click'', fn)', TRUE, 1), ('26ea4ea7-7269-4baf-887e-157d7ab589eb', q_id, 'B', 'element.onTrigger()', FALSE, 2), ('318e1847-a617-4368-8036-415966d43c31', q_id, 'C', 'document.listenClick()', FALSE, 3), ('1dfc3461-6541-4731-853d-e625e0eca4f7', q_id, 'D', 'window.bindEvent()', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 3) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'f0a47a8f-24c0-48e8-88d5-ab15b050adf2';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'What HTTP status code indicates that a request succeeded and a new resource was created?', 'HTTP 201 Created confirms successful creation of a new resource.', 1.00, 0.00, 'original', 'verified', '89bd50a9f0d60c403e79a91d058a32f867f98780d2adc9efa6cba940a1a6257a', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('4e37faae-9578-4256-8eb1-4c79711c2560', q_id, 'A', '200 OK', FALSE, 1), ('25e88f19-b947-4b1a-881c-0dbb679fcb4a', q_id, 'B', '201 Created', TRUE, 2), ('f9ede5fd-3470-49ba-8279-940af92f3414', q_id, 'C', '204 No Content', FALSE, 3), ('299c4790-548d-481e-8990-9cd202daa646', q_id, 'D', '304 Not Modified', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 4) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '7155b2e7-b775-422d-862c-72785c5a050e';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'In JavaScript, what does `JSON.parse(str)` do?', 'JSON.parse deserializes a JSON string into a JS object; JSON.stringify serializes.', 1.00, 0.00, 'original', 'verified', 'c2968c48cb2c81f8f3164055f5842d3d31629047c8efd6bf516b50e503152e5b', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('e4972d36-9d83-4e86-8253-3ccc0ad12f97', q_id, 'A', 'Converts a JS object into a JSON string', FALSE, 1), ('c127b206-fa3b-43ec-82ce-54a16fec5121', q_id, 'B', 'Parses a JSON-formatted string into a JavaScript value/object', TRUE, 2), ('9ab6a1a1-8763-46f6-8c25-1f1a12191dc4', q_id, 'C', 'Sends an HTTP GET request', FALSE, 3), ('7024e921-14b5-4a89-8db4-3bb85c3d2843', q_id, 'D', 'Validates an XML schema', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 5) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '26a85239-34f0-4d55-8d69-276907626a83';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'Which HTTP security header/attribute prevents client-side JavaScript (`document.cookie`) from reading a session cookie?', 'HttpOnly blocks access to cookies via document.cookie, mitigating XSS token theft.', 1.00, 0.00, 'original', 'verified', '843dd60c1928e8737ad17adfdff3dfc56a6a7b056297d398217f22376a839f67', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('a4aaf0d7-5141-4b56-838b-85699dc38090', q_id, 'A', 'Secure', FALSE, 1), ('ddd2d68d-f229-433a-89a6-e80e9696ef28', q_id, 'B', 'HttpOnly', TRUE, 2), ('47e7701f-656b-4640-835d-a2941aa501b7', q_id, 'C', 'SameSite=None', FALSE, 3), ('9a6b09e6-edca-4cf7-848f-b855a4f0ada7', q_id, 'D', 'Max-Age', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 6) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '3a7a3c81-f02a-4199-8897-d83cb19bca6c';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'In HTML5, which semantic element should wrap the primary navigation links of a page?', 'The <nav> element semantically identifies major navigation blocks.', 1.00, 0.00, 'original', 'verified', 'c69c49a5d51c6fa2efe5188a9d3a6685683405c215647a8b0ba4333adccf2f7e', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('d6f9b772-547c-4db2-8b6f-1ef4d7fe8f33', q_id, 'A', '<section>', FALSE, 1), ('9c7b8ff7-0f12-4d38-8136-88e966b5b5cb', q_id, 'B', '<nav>', TRUE, 2), ('563ac26e-8f94-46c8-8466-b1a20bc34604', q_id, 'C', '<aside>', FALSE, 3), ('bf2ca1fa-02e4-4584-83cf-009b0f53c707', q_id, 'D', '<article>', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 7) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '44c6d585-e28c-482b-8539-542afcf35f4c';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'What does CORS (Cross-Origin Resource Sharing) control in web browsers?', 'CORS uses HTTP response headers like Access-Control-Allow-Origin to permit cross-origin requests.', 1.00, 0.00, 'original', 'verified', '7edf0f7dade711090db811597d4c6b222931c0f134deb30d25e54270be2126ed', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('bb4e55f1-49cb-4f5d-8f0d-cb204bf4efa2', q_id, 'A', 'Database foreign keys', FALSE, 1), ('381ab400-4326-44a4-8aaf-2e70f7aa4fcd', q_id, 'B', 'Whether a web page from one origin can access responses from another origin', TRUE, 2), ('387767be-ad00-402f-8850-bc338225d31a', q_id, 'C', 'CSS specificity', FALSE, 3), ('65234fed-8f77-4bb9-8a05-b1f7932ef0f6', q_id, 'D', 'TLS certificate expiry', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 8) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'f3595bf6-15e8-4ed5-8fec-63b5e7f7203e';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'In React, which hook is used to manage local component state in a functional component?', 'useState declares reactive local state in functional React components.', 1.00, 0.00, 'original', 'verified', '2dcf6d97dde6fb55b9007168d98a017703085de6c9bb138868966b14573222c2', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('b7016848-43b3-45de-808b-142a08642258', q_id, 'A', 'useEffect', FALSE, 1), ('81c48010-b321-4699-80ba-45ba86d40ca8', q_id, 'B', 'useState', TRUE, 2), ('6b7f13dc-9cbb-4103-8a30-96cbd95a4f54', q_id, 'C', 'useRef', FALSE, 3), ('40f0b0af-b7d4-4231-8552-b331875f9c89', q_id, 'D', 'useMemo', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 9) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'ec10900e-11eb-4d0d-8cc2-ec80186bbfaf';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'Which XML technology defines rules for valid elements, attributes, and data types in an XML document?', 'XSD (XML Schema Definition) specifies structure and strong data types for XML documents.', 1.00, 0.00, 'original', 'verified', '403966f2f7c6bf0785c618b116dfb03856b6afcb843e3f7f339c6b0c74f7c991', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('e829a584-f288-4c17-8665-6edca31ef885', q_id, 'A', 'XSLT', FALSE, 1), ('e569c23b-e219-4a76-8da8-06fdedb8a1ff', q_id, 'B', 'XPath', FALSE, 2), ('e75ef684-ade0-4f8b-8c2d-f09bbd113906', q_id, 'C', 'XML Schema (XSD)', TRUE, 3), ('bc9c6bb3-e03e-495e-8fa3-91cd991f56d1', q_id, 'D', 'AJAX', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 10) ON CONFLICT (examination_id, question_id) DO NOTHING;

  -- IT: Computer Networks
  SELECT id INTO s_id FROM public.examhub_subjects WHERE slug = 'au-r2021-it-cs3591';
  ex_id := '72cf7e78-df7a-483d-8124-797a3465e2f4';
  INSERT INTO public.examhub_examinations (id, slug, title, description, mode, exam_kind, subject_id, regulation_id, branch_id, duration_minutes, total_questions, marks_per_question, negative_marks_per_wrong, randomize_questions, randomize_options, access_tier, test_category, is_free_branch_sample, syllabus_verified, is_published)
  VALUES (ex_id, 'au-r2021-it-free-cn', 'Computer Networks', 'Free IT diagnostic test on CS3591 Computer Networks (10 MCQs, 15 mins).', 'college', 'practice', s_id, r2021, b_it, 15, 10, 1.00, 0.00, TRUE, TRUE, 'free', 'free_sample', TRUE, TRUE, TRUE)
  ON CONFLICT (slug) DO NOTHING;
  q_id := '22384f60-bbeb-4cb5-8962-b935d78a47c5';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'Which transport layer protocol is connectionless and suitable for real-time voice or video streaming?', 'UDP provides low-overhead, connectionless datagram delivery without retransmission delays.', 1.00, 0.00, 'original', 'verified', 'f5f632b915c979b2a2344d98f156fd61fd9abe69d11cf1fc84b9f1b715254894', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('5ccf8721-14e7-4f7f-8370-bd3e304fa00c', q_id, 'A', 'TCP', FALSE, 1), ('24fa5fde-5588-42ba-81a2-c5a6df1663af', q_id, 'B', 'UDP', TRUE, 2), ('c249fd86-b2e2-4c03-8d90-62dde0ba445b', q_id, 'C', 'SCTP', FALSE, 3), ('16fbf32e-133d-4ed2-89c7-6f9ff11c23a1', q_id, 'D', 'FTP', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 1) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '2abd0f52-083d-4ebd-8a1c-367f91122e39';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'What is the length of an IPv6 address in bits?', 'IPv6 uses 128-bit addresses written as eight 16-bit hexadecimal groups.', 1.00, 0.00, 'original', 'verified', '15655935168471c6abd9f43d1fe0f11ff00ec0e27842eede239b5089460a7edb', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('e3b532af-08f0-48a6-81aa-98abec2f32bb', q_id, 'A', '32 bits', FALSE, 1), ('2eec5ef2-37af-425d-877b-01dac85662e9', q_id, 'B', '64 bits', FALSE, 2), ('52befee6-509a-4a5b-8ecb-136922a2f4de', q_id, 'C', '128 bits', TRUE, 3), ('f5e93dc2-37c2-4965-88c5-9cd79462cebf', q_id, 'D', '256 bits', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 2) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'b75417e1-a591-4234-86d5-4f1bace01edd';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'Which field in the IPv4 header prevents packets from looping indefinitely across routers?', 'Each router decrements TTL by 1 and drops the packet if TTL reaches 0.', 1.00, 0.00, 'original', 'verified', '04d551ecca1e328ff7407809feb0831999dfe0007e055f5f0197bb6af653100d', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('b5f1dc17-a58e-427e-8854-4648a2b2e877', q_id, 'A', 'Protocol', FALSE, 1), ('c044da6e-2051-4632-8a0b-b0366b0136c8', q_id, 'B', 'Time to Live (TTL)', TRUE, 2), ('1808b976-b132-447d-8598-bb0fbc9794dc', q_id, 'C', 'Header Checksum', FALSE, 3), ('40558683-188b-4eb0-86f9-7f0a003f5e20', q_id, 'D', 'Identification', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 3) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'e9f6ef60-a2d0-456e-8607-df901ae2ec9a';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'What mechanism enables multiple private LAN devices to share one public IPv4 address?', 'NAT/PAT maps private IP:port pairs to public IP:port pairs at the gateway.', 1.00, 0.00, 'original', 'verified', '13b59e2804d260ee8f8cdc175263a0629068a22af97928338eb9a8d2a3e06129', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('d899deb1-ebf4-4e91-8243-853869cd3b8e', q_id, 'A', 'DNS', FALSE, 1), ('d4ef918e-ad78-40c1-8ee8-0e30fa88372f', q_id, 'B', 'NAT (Network Address Translation)', TRUE, 2), ('586caaf4-d253-4184-8c42-cda32c55f8d0', q_id, 'C', 'ICMP', FALSE, 3), ('54418b8b-0132-452f-8efa-d0cdac33453d', q_id, 'D', 'BGP', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 4) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'd40defc0-4bd3-43bd-88c8-85738fac0abd';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'In sliding-window protocols, which ARQ scheme retransmits ONLY the corrupted or lost frame rather than all subsequent frames?', 'Selective Repeat buffers out-of-order frames and selectively resends only missing ones.', 1.00, 0.00, 'original', 'verified', 'b78e2a89da2aefad04b275d51f584f680d4fedce38503f9f67fbe2f381e0f6d7', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('f2097aa6-cdef-45e9-8b18-aa13e03a03db', q_id, 'A', 'Stop-and-Wait', FALSE, 1), ('86a08784-01b0-4248-80a4-a18c8293beeb', q_id, 'B', 'Go-Back-N', FALSE, 2), ('176b45f8-0b5b-4c0c-81ca-d801c6d16f04', q_id, 'C', 'Selective Repeat', TRUE, 3), ('285a321f-56c4-432e-8258-d1404e0fb815', q_id, 'D', 'Pure ALOHA', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 5) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'ba29dc4b-6272-4884-8837-44bd31b917f2';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'Which application-layer protocol is used to automatically assign IP addresses, subnet masks, and gateways to hosts?', 'Dynamic Host Configuration Protocol (DHCP) leases IP configurations dynamically.', 1.00, 0.00, 'original', 'verified', '107dcea5a371467e1d8f8e817bb30fffba154ba4561f405fccc9fe92f7e9e068', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('1f95a2cb-8765-445a-8b40-554f91d7b946', q_id, 'A', 'SNMP', FALSE, 1), ('c4341731-f6db-400c-8468-5be85f8a6068', q_id, 'B', 'DHCP', TRUE, 2), ('7f4b49b5-d89f-43a4-8cc4-eb25d57195cb', q_id, 'C', 'SMTP', FALSE, 3), ('026a1b86-9570-4e53-88eb-38ff2b9101f1', q_id, 'D', 'POP3', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 6) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '96515440-efab-45c0-86da-d205f5453151';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'What is the size of an IEEE 802.3 Ethernet MAC address?', 'Standard Ethernet MAC addresses are 48 bits (6 bytes), typically written in hex.', 1.00, 0.00, 'original', 'verified', 'ae5184cbd9e0630933dbe7b77c2dbb03db670d799d81c797190f582610586d4b', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('00ba6e1f-cc12-48cf-80b5-5153a9f031f6', q_id, 'A', '32 bits', FALSE, 1), ('05922c9b-befb-4c4a-8d77-a7fbf163127f', q_id, 'B', '48 bits', TRUE, 2), ('a6f01b95-98d2-4c74-87ce-fd01d252c5d0', q_id, 'C', '64 bits', FALSE, 3), ('4647c959-cf30-49ab-8431-79c276c649a8', q_id, 'D', '128 bits', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 7) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '00266434-c5e1-4d96-8a36-8c2bf055ea8a';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'hard', 'Which BGP path-vector property prevents inter-autonomous-system routing loops?', 'A BGP speaker rejects routes whose AS-PATH already contains its own Autonomous System number.', 1.00, 0.00, 'original', 'verified', 'cd1bcf59290db003aa1e7f30cb9e3f20c4dea9db3507fac3d1fee3942259e5b9', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('e6fdd4c4-800c-4186-88e6-f9be5d3a1caf', q_id, 'A', 'Hop count <= 15', FALSE, 1), ('70fc783b-f326-424f-8791-5a938a7737a1', q_id, 'B', 'AS-PATH attribute', TRUE, 2), ('d785ef02-b53b-43c0-8789-58a9fdbe09a7', q_id, 'C', 'Flooded LSA', FALSE, 3), ('2136e567-3f50-4ca8-8bc2-e97658b4a32f', q_id, 'D', 'Sequence number', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 8) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := '62a46098-0601-4772-8fea-41b60f000b97';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'easy', 'What does the `ping` utility use at the network layer to test host reachability?', 'ping sends ICMP Echo Request messages and waits for Echo Reply packets.', 1.00, 0.00, 'original', 'verified', '3f623d270031034ff35898f75cf39b52d4e22c0d69a72ee21b44a8974d36b18c', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('09de42b7-4bfc-4c61-8bcf-b9e483f5a5fd', q_id, 'A', 'TCP SYN packets', FALSE, 1), ('1d773230-d680-4cdf-8f66-8db0b34e5a43', q_id, 'B', 'ICMP Echo Request / Echo Reply', TRUE, 2), ('4c6fd87e-d2fe-4ee7-849b-365966075ad2', q_id, 'C', 'UDP port 53', FALSE, 3), ('c564a6b3-0ccc-4517-86b7-990d494154c1', q_id, 'D', 'ARP probes', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 9) ON CONFLICT (examination_id, question_id) DO NOTHING;
  q_id := 'e9eb1f7c-3b66-41d8-85fe-57cc816c9fbc';
  INSERT INTO public.examhub_questions (id, subject_id, mode, college_domain, difficulty, prompt, explanation, marks, negative_marks, source_type, verification_status, question_hash, is_published)
  VALUES (q_id, s_id, 'college', 'programming', 'medium', 'If a link has bandwidth 10 Mbps and transmits a 1,000-byte frame, what is the transmission delay?', 'Frame size = 1000 * 8 = 8,000 bits. Transmission delay = 8,000 / 10,000,000 = 0.0008 s = 0.8 ms.', 1.00, 0.00, 'original', 'verified', '07cb9aa3dcef28b744a53e03ee2ae42135044db8e5fe1c2cef83ed42f2621e40', TRUE)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_question_options (id, question_id, option_label, option_text, is_correct, sort_order) VALUES ('b784e956-6434-451d-8cf3-09c0c5367051', q_id, 'A', '0.08 ms', FALSE, 1), ('37f594fc-68e0-4760-8984-c03fc2219e13', q_id, 'B', '0.8 ms', TRUE, 2), ('6beb517d-0e0c-4e3d-8e94-d5bd7327f970', q_id, 'C', '8 ms', FALSE, 3), ('480cf837-c296-4130-8dac-ae6b05be35e9', q_id, 'D', '80 ms', FALSE, 4) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.examhub_examination_questions (examination_id, question_id, sort_order) VALUES (ex_id, q_id, 10) ON CONFLICT (examination_id, question_id) DO NOTHING;

END $$;
