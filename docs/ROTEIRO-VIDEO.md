# Casa em Dia · Roteiro para o vídeo

**Meta de gravação: 1min55s. Limite: 2 minutos.** Use as falas como apoio e acompanhe o mesmo agendamento nas duas contas.

## Antes de gravar

- Abra o catálogo com uma conta de usuário comum e deixe a **Agenda** aberta em outra janela com a conta administradora.
- Use um serviço da carga inicial, como **Reparo hidráulico**, e escolha um horário livre em uma data futura. Na base de teste com o catálogo inicial, rode `npm run db:demo -- cliente@exemplo.com`, usando o e-mail da sua conta comum, para ter um atendimento concluído e mostrar **Avaliar atendimento**.
- No VS Code, deixe o explorador aberto com `src`, `server` e `database` visíveis. Ensaie os cliques com cronômetro e confira o status antes de começar a gravar.

## Durante a gravação

| Tempo | O que mostrar | O que falar |
|---|---|---|
| 0:00–0:16 | Catálogo na conta comum. Aponte para um cartão e clique em **Agendar**. | “O Casa em Dia organiza pedidos de manutenção residencial. O morador escolhe um serviço e acompanha o pedido. Cada cartão é um componente React que recebe os dados do serviço por props.” |
| 0:16–0:46 | Escolha profissional, data e horário. Clique em **Solicitar atendimento** e mostre o pedido na lista. | “O formulário guarda minhas escolhas no state. Ao enviar, a tela chama a API em Node.js com Express. Ela salva o pedido no MySQL, ligando o agendamento ao usuário, ao serviço e ao profissional. A tela mostra o envio e depois confirma que deu certo. Se houver erro, exibe uma mensagem.” |
| 0:46–1:14 | Na outra janela, mostre **Serviços** e **Profissionais** no menu. Atualize a **Agenda** e confirme o pedido que acabou de criar. | “O administrador pode cadastrar, consultar, editar e excluir itens do catálogo, conforme os vínculos. Na agenda ele confirma os pedidos. No login, a API gera um token e usa esse token nas próximas chamadas para identificar a conta e conferir o perfil. O usuário comum vê só os próprios pedidos.” |
| 1:14–1:33 | Volte a **Meus agendamentos**, atualize a página e mostre o pedido **Confirmado**. Aponte para **Avaliar atendimento** no pedido concluído. | “Com o TanStack Query, a tela pode buscar a lista de novo. Aqui já aparece o status confirmado. Depois que um atendimento é concluído, o morador pode avaliá-lo.” |
| 1:33–1:55 | Mostre as pastas no VS Code e volte para o pedido confirmado. | “A interface usa React com Vite. Em src ficam as páginas e os componentes. O React Router organiza a navegação e protege as páginas por perfil. Em server estão as rotas da API, e em database fica o SQL que cria as tabelas do MySQL.” |

## Para entender o código antes de ensaiar

| Se perguntarem… | Como explicar no seu projeto |
|---|---|
| Onde estão as props? | Em `src/pages/Catalog.jsx`, o catálogo passa `service` para o componente `ServiceCard`. O cartão usa esse objeto para mostrar nome, preço e duração. |
| Onde estão o state e os eventos? | No mesmo arquivo, `useState` guarda as escolhas de `BookingForm`. O `onChange` chama `changeBookingField` para atualizar o campo. Se a data muda, o formulário limpa o horário para a pessoa escolher de novo. O `onSubmit` chama `submitBooking`, que mantém a página aberta e inicia o envio. |
| Qual é a diferença entre autenticação e permissão? | A autenticação identifica quem está usando o sistema. A permissão define o que essa conta pode fazer. Em `src/main.jsx`, o React Router protege a navegação. Em `server/auth.js`, a API valida o token e consulta o perfil no banco para autorizar as operações. |
| O que o TanStack Query faz aqui? | Ele gerencia consultas à API. Por exemplo, quando o administrador confirma o pedido, a agenda dele busca os dados atualizados. Na gravação, atualize a página da outra conta para buscar o novo status naquela janela. |
| Onde o agendamento é salvo? | A tela envia um `POST /api/agendamentos`. A rota em `server/routes/bookings.js` confere os dados e grava no MySQL. As tabelas e seus vínculos estão em `database/schema.sql`. |

Se perguntarem sobre dois pedidos no mesmo horário, explique que a API compara os períodos do mesmo profissional antes de gravar. Se já existir um atendimento que ocupa aquele período, o sistema mostra uma mensagem para você escolher outro horário.
