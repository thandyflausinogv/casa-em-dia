-- Opcional: atendimento histórico fictício para demonstrar a avaliação.
-- Precisa do catálogo inicial e de uma conta comum cadastrada para o ensaio.
INSERT INTO agendamentos
  (id_profissional, id_servico, user_id, data_agendamento, horario, duracao_minutos, status)
SELECT 1, 1, @demo_user, CURRENT_DATE - INTERVAL 2 DAY, '08:00:00', 60, 'concluido'
WHERE NOT EXISTS (
  SELECT 1 FROM agendamentos WHERE user_id = @demo_user AND status = 'concluido'
);
