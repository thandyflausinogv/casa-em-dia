# Casa em Dia

**Sistema de Agendamento de Serviços Residenciais**
Thandessa Elina Batista Flausino · Desenvolvimento Front-end — Etapa 2

O Casa em Dia organiza pedidos de manutenção residencial. A pessoa escolhe o serviço, o profissional, a data e o horário. Depois, acompanha a solicitação e avalia o atendimento concluído.

| Ação | Usuário comum | Administrador |
|---|---|---|
| Consultar catálogo | Serviços ativos | Catálogo completo |
| Gerenciar serviços e profissionais | — | Cadastrar, consultar, editar, desativar e excluir se não houver agendamentos vinculados |
| Solicitar e acompanhar atendimentos | Próprios agendamentos | Consulta todos os agendamentos |
| Alterar status | Cancela os próprios pedidos antes do início | Confirma, cancela e conclui após o horário previsto |
| Avaliar serviço | Inclui, edita ou exclui a própria avaliação de um atendimento concluído | Consulta avaliações na agenda |

## Começar no Windows (VS Code)

Você precisa do **Node.js 22.12 ou superior** e de um **servidor MySQL 8.0.16 ou superior** ligado. Use o usuário e a senha com que você já se conecta ao MySQL Workbench.

1. Extraia o ZIP, abra a pasta `casa-em-dia` no VS Code e escolha **Terminal → Novo Terminal**.
2. Execute os comandos abaixo, um de cada vez.

   ```powershell
   npm ci
   npm run configurar
   npm run local
   ```

   Ao executar `npm run configurar`, pressione **Enter** se o seu usuário do MySQL for `root`. Depois digite a senha dessa conexão. Os caracteres ficam ocultos enquanto você digita. O script cria o banco, prepara as tabelas, carrega o catálogo inicial e gera a chave da aplicação. Se a pasta já tem um arquivo `.env`, o script usa essa configuração.
3. Quando o terminal mostrar **Casa em Dia disponível na porta 3001**, acesse [http://localhost:3001](http://localhost:3001), clique em **Criar conta** e faça seu cadastro. O catálogo com os serviços de exemplo deve abrir após o login.

O comando `npm run local` compila o React e sobe o frontend e a API juntos. Para desenvolver com atualização automática, você também pode usar `npm run api` em um terminal e `npm run dev` em outro. Se seu MySQL usa uma porta diferente de 3306, copie `.env.example` para `.env` e preencha as configurações antes de rodar `npm run configurar`.

## Criar os dois perfis para testar

1. Na tela de cadastro, crie duas contas suas de teste com e-mails diferentes. Todo cadastro começa como usuário comum.
2. No terminal, promova a conta que fará o papel de administrador. Use o e-mail cadastrado por você.

   ```powershell
   npm run admin -- administracao@exemplo.com
   ```

3. Use uma janela normal para o administrador e outra anônima para o usuário comum. A sessão fica na aba atual. Ao promover a conta, saia e entre de novo para a interface consultar o perfil atualizado.
4. Para demonstrar avaliação sem esperar uma visita, carregue um atendimento fictício já concluído para a conta comum, em uma base de teste que tenha a carga inicial:

   ```powershell
   npm run db:demo -- cliente@exemplo.com
   ```

## Organização do projeto

| Pasta ou arquivo | Função |
|---|---|
| `src/main.jsx` | Configura o TanStack Query, monta o React e declara as rotas |
| `src/pages/` | Login, cadastro, catálogo, formulário de solicitação, agenda e administração |
| `src/components/` | Layout, proteção de rota, mensagens, estados de consulta e cabeçalho |
| `src/lib/` | Cliente HTTP, sessão, consultas reutilizáveis e formatação |
| `server/routes/` | Endpoints de autenticação, catálogo e agendamentos |
| `server/auth.js` | Valida o JWT, carrega o perfil no banco e autoriza ações por papel |
| `server/db.js` | Pool MySQL, consultas e transações |
| `database/` | Estrutura SQL, catálogo inicial e dados opcionais de ensaio |
| `docs/` | Defesa do projeto e publicação |

**Como acontece um agendamento**
O formulário React guarda a seleção em state. No envio, o cliente HTTP chama `POST /api/agendamentos` com um token Bearer. A API valida o token, usa o ID da sessão, confere o perfil e as regras de data, serviço e profissional e salva no MySQL. Uma transação bloqueia a agenda do profissional durante a conferência de sobreposição. O frontend invalida a lista de agendamentos, que o TanStack Query busca novamente.

Considere o período de cada reserva, inclusive a duração do serviço. O horário de Brasília é a referência. Os atendimentos começam entre 8h e 17h30, em intervalos de meia hora, e terminam até 18h. O administrador confirma ou cancela pedidos e pode concluir um confirmado após o fim previsto. Uma vez concluído, o solicitante pode fazer uma única avaliação, com nota de 1 a 5. A duração usada na reserva é registrada para que futuras alterações no catálogo não mudem reservas antigas.

## Rodar os testes

`npm test` verifica as validações de data e horário. Para incluir os testes da API, crie um banco MySQL descartável, informe seu nome em `DB_NAME`, execute `npm run db:schema` e `npm run db:seed` nele e rode:

```powershell
$env:TEST_INTEGRACAO = "1"
npm test
Remove-Item Env:TEST_INTEGRACAO
```

Os testes criam contas e agendamentos fictícios. Use uma base separada da aplicação que será entregue.

## Antes da entrega

Consulte [a publicação](docs/PUBLICACAO.md) e [o roteiro da defesa](docs/ROTEIRO-VIDEO.md). O arquivo `ENTREGA.txt` precisa dos três links finais. Gere o ZIP do AVA com o código, o arquivo de entrega e o modelo `.env.example`. Exclua `node_modules`, `dist`, o arquivo `.env` com seus dados e qualquer credencial particular.
