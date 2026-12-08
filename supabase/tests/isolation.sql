-- Teste de isolamento: 2 alunos FICTÍCIOS + 1 administrador FICTÍCIO. Tudo roda numa transação e termina em ROLLBACK (nada persiste).
-- Execute inteiro (um único comando). O resultado aparece na mensagem do erro final "ISOLATION_RESULT: ...".
do $$
declare a uuid := gen_random_uuid(); b uuid := gen_random_uuid(); adm uuid := gen_random_uuid();
        res jsonb := '[]'::jsonb; n int; ok boolean; cid uuid;
begin
  insert into auth.users(id, email, email_confirmed_at, aud, role) values
    (a, 'aluno-a@teste.invalid', now(), 'authenticated', 'authenticated'),
    (b, 'aluno-b@teste.invalid', now(), 'authenticated', 'authenticated'),
    (adm, 'admin@teste.invalid', now(), 'authenticated', 'authenticated');
  insert into public.profiles(id, display_name) values (a,'A'),(b,'B'),(adm,'ADM') on conflict do nothing;
  insert into public.instructors(email) values ('admin@teste.invalid');
  insert into public.srs_cards(user_id, word) values (b, 'segredo-b');
  insert into public.skill_progress(user_id, item_id, track_id, done) values (b, 'x-b', 'k-listen', true);

  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated', 'email', 'aluno-a@teste.invalid')::text, true);
  set local role authenticated;

  select count(*) into n from public.srs_cards where user_id = b;                         res := res || jsonb_build_object('t','A não lê cartões de B','ok', n = 0);
  select count(*) into n from public.skill_progress where user_id = b;                    res := res || jsonb_build_object('t','A não lê progresso de B','ok', n = 0);
  select count(*) into n from public.profiles where id = b;                               res := res || jsonb_build_object('t','A não lê perfil de B','ok', n = 0);
  update public.profiles set display_name = 'hack' where id = b;  get diagnostics n = row_count;  res := res || jsonb_build_object('t','A não altera perfil de B','ok', n = 0);
  update public.profiles set premium = 'active', is_test = true where id = a;
  select (premium = 'none' and not is_test) into ok from public.profiles where id = a;     res := res || jsonb_build_object('t','A não se promove a premium nem marca is_test','ok', ok);
  begin perform public.teacher_students(); ok := false; exception when others then ok := true; end;                   res := res || jsonb_build_object('t','A não chama teacher_students','ok', ok);
  begin perform public.teacher_set_premium(a, 'active'); ok := false; exception when others then ok := true; end;     res := res || jsonb_build_object('t','A não chama teacher_set_premium','ok', ok);
  begin perform public.teacher_student_detail(b); ok := false; exception when others then ok := true; end;           res := res || jsonb_build_object('t','A não chama teacher_student_detail','ok', ok);
  begin perform public.teacher_bug_reports(); ok := false; exception when others then ok := true; end;                res := res || jsonb_build_object('t','A não lê relatos de problemas','ok', ok);
  begin perform public.teacher_marketing(); ok := false; exception when others then ok := true; end;                 res := res || jsonb_build_object('t','A não lê lista de marketing','ok', ok);
  begin perform 1 from public.instructors; ok := false; exception when others then ok := true; end;                   res := res || jsonb_build_object('t','A não lê tabela instructors (sem privilégio)','ok', ok);
  begin perform 1 from public.client_events; ok := false; exception when others then ok := true; end;                 res := res || jsonb_build_object('t','A não lê client_events','ok', ok);
  begin insert into public.activity_log(user_id, kind) values (a, 'other'); ok := false; exception when others then ok := true; end; res := res || jsonb_build_object('t','A não escreve direto em activity_log (só via RPC)','ok', ok);
  perform public.recall_add('apple','maçã');
  begin perform public.recall_review((select id from public.recall_cards where user_id = b limit 1), true); ok := false; exception when others then ok := true; end; res := res || jsonb_build_object('t','A não revisa cartão de B','ok', ok);

  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', adm, 'role', 'authenticated', 'email', 'admin@teste.invalid')::text, true);
  set local role authenticated;
  select count(*) into n from public.teacher_students();                                   res := res || jsonb_build_object('t','Admin lista alunos','ok', n >= 3);
  select (public.is_instructor()) into ok;                                                 res := res || jsonb_build_object('t','Admin reconhecido como instrutor','ok', ok);
  select count(*) into n from public.srs_cards where user_id = b;                          res := res || jsonb_build_object('t','Admin NÃO lê tabelas de alunos direto (só via funções)','ok', n = 0);

  reset role;
  set local role anon;
  begin perform 1 from public.profiles; ok := false; exception when others then ok := true; end;                     res := res || jsonb_build_object('t','Anônimo sem acesso a profiles','ok', ok);
  begin perform public.teacher_students(); ok := false; exception when others then ok := true; end;                  res := res || jsonb_build_object('t','Anônimo não chama teacher_students','ok', ok);
  for i in 1..25 loop perform public.log_client_event('js_error','teste','src','abc','sid-iso',null); end loop;
  reset role;
  select count(*) into n from public.client_events where session_id = 'sid-iso';          res := res || jsonb_build_object('t','Limite de 20 eventos/min por sessão','ok', n = 20);
  set local role anon;
  for i in 1..8 loop begin perform public.report_problem('mensagem de teste válida','home',null,'abc','x','sid-iso2'); exception when others then null; end; end loop;
  reset role;
  select count(*) into n from public.bug_reports where session_id = 'sid-iso2';           res := res || jsonb_build_object('t','Limite de 5 relatos/hora por sessão','ok', n = 5);

  raise exception 'ISOLATION_RESULT: %', jsonb_pretty(res);   -- aborta e desfaz tudo
end $$;
