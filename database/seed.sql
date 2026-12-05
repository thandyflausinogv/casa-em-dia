INSERT INTO servicos (id_servico, nome, descricao, preco_base, duracao_estimada) VALUES
  (1, 'Manutenção elétrica', 'Diagnóstico de tomadas, interruptores e pontos de iluminação.', 120, 60),
  (2, 'Reparo hidráulico', 'Troca de torneiras e reparo de pequenos vazamentos em pias e banheiros.', 140, 90),
  (3, 'Limpeza residencial', 'Limpeza interna para a manutenção da casa no dia a dia.', 180, 180),
  (4, 'Montagem de móveis', 'Montagem e ajuste de estantes, mesas e pequenos armários.', 110, 90),
  (5, 'Pintura e retoques', 'Retoques em paredes internas e correção de pequenas imperfeições.', 190, 120),
  (6, 'Manutenção de jardim', 'Poda leve, retirada de folhas e cuidados básicos com áreas verdes.', 100, 60);

INSERT INTO profissionais (id_profissional, nome, telefone, especialidade) VALUES
  (1, 'Rafael Dias', '(33) 0000-0001', 'Elétrica e montagem'),
  (2, 'Camila Rocha', '(33) 0000-0002', 'Hidráulica'),
  (3, 'Juliana Matos', '(33) 0000-0003', 'Limpeza e jardim'),
  (4, 'André Lima', '(33) 0000-0004', 'Pintura e montagem');

INSERT INTO profissional_servicos (id_profissional, id_servico)
VALUES (1,1), (1,4), (2,2), (3,3), (3,6), (4,4), (4,5);
