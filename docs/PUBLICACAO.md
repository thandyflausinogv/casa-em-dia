# GitHub e publicação

Esta etapa fica para depois da validação local. O professor aceita uma aplicação publicada e recomenda Vercel para React. Este projeto também pode ser hospedado em um único serviço Node.js, que entrega o React compilado e responde à API em `/api`. O MySQL roda em um serviço de banco separado, sem precisar expor a porta do banco ao público.

## GitHub

1. Crie sua conta em [github.com](https://github.com/), confirme o e-mail e instale o [Git](https://git-scm.com/downloads) se ele ainda não estiver instalado.
2. Dentro da pasta do projeto, rode `git status` e `git log --oneline`. Se recebeu o histórico em um arquivo `casa-em-dia-historico-atualizado.bundle`, recupere os commits em outra pasta usando:

   ```powershell
   git clone -b main .\casa-em-dia-historico-atualizado.bundle .\casa-em-dia-git
   cd .\casa-em-dia-git
   git remote remove origin
   ```

3. No GitHub, crie um repositório vazio chamado `casa-em-dia`. Se ele for privado, garanta acesso ao professor. No terminal dessa pasta, aponte o histórico para seu repositório e envie:

   ```powershell
   git remote add origin https://github.com/SEU-USUARIO/casa-em-dia.git
   git push -u origin main
   ```

4. Autorize o GitHub pela janela aberta pelo Git Credential Manager ou entre no GitHub CLI com `gh auth login`, caso já o tenha instalado. Abra o repositório no navegador e confira os arquivos e commits. O `.env` deve ficar fora do Git.

## Deploy do Express com MySQL

Uma opção é criar dois serviços no mesmo projeto da Railway, um MySQL e um Node conectado ao GitHub. Confira o custo da hospedagem e a política de acesso antes de ativar o serviço.

1. Provisione o MySQL e conecte o serviço Node ao repositório. No serviço Node, configure o comando de build como `npm ci && npm run build` e o comando de inicialização como `npm start`.
2. Nas variáveis do serviço Node, referencie as variáveis do serviço MySQL. Se ele se chamar `MySQL`, use:

   | Variável no Node | Valor |
   |---|---|
   | `DB_HOST` | `${{MySQL.MYSQLHOST}}` |
   | `DB_PORT` | `${{MySQL.MYSQLPORT}}` |
   | `DB_USER` | `${{MySQL.MYSQLUSER}}` |
   | `DB_PASSWORD` | `${{MySQL.MYSQLPASSWORD}}` |
   | `DB_NAME` | `${{MySQL.MYSQLDATABASE}}` |
   | `JWT_SECRET` | Chave nova gerada com o comando do README |
   | `TRUST_PROXY` | `1` se houver um único proxy confiável antes do Express |

3. Configure `npm run db:schema` como comando de pré-deploy para criar as tabelas no banco antes da publicação. Use uma sessão de terminal do serviço Node, com as variáveis da hospedagem, para executar `npm run db:seed` uma vez na base nova. Cadastre as contas de teste pelo site e use o comando `npm run admin -- email-da-conta` no mesmo ambiente para promover uma delas. Se preferir usar seu Workbench, utilize as credenciais e o endpoint disponibilizados pelo provedor enquanto realiza a configuração.
4. Gere o domínio HTTPS do serviço Node. Teste a URL principal, `/api/saude` e uma rota interna após atualizar a página. Valide os fluxos com os dois perfis.
5. Grave seu vídeo e selecione **Não listado** no YouTube. Abra o vídeo numa janela anônima para conferir que o link funciona. Preencha `ENTREGA.txt` com os três links e gere o ZIP final.

- [MySQL na Railway](https://docs.railway.com/databases/mysql)
- [Variáveis na Railway](https://docs.railway.com/variables)
