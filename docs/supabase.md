# FolonIA com Google, Supabase e GitHub Pages

Este guia é para quem hospeda a aplicação. Alunos usam **Continuar com Google** e uma chave própria do Gemini. A chave do Google OAuth do administrador serve apenas para login. Não distribua sua chave Gemini.

## 1. Preparar um projeto Supabase

Crie um projeto dedicado e guarde a referência do projeto, a URL e a chave **Publishable**. No painel, veja **Connect** ou **Settings → API Keys**. Para o F5, acrescente ao arquivo `.env` na raiz, preservando as demais configurações:

```dotenv
SUPABASE_URL=https://SEU_PROJETO.supabase.co
SUPABASE_PUBLISHABLE_KEY=sb_publishable_SUBSTITUA
```

Use a referência real em minúsculas e sem barra final. O cliente recebe apenas esses dois valores públicos. Sem eles, F5 continua no modo local. Nunca coloque a chave de serviço, segredo do Google OAuth, senha do banco ou SESSION_KEY nessas variáveis.

## 2. Ativar o Google

1. No Supabase, em **Authentication → Providers → Google**, copie a URL de callback. Ela geralmente termina em `/auth/v1/callback`.
2. No Google Cloud, configure a tela de consentimento, crie um cliente OAuth do tipo aplicativo da Web e cadastre o callback do Supabase como URI de redirecionamento autorizado. Em modo de teste, inclua os usuários de teste necessários.
3. Insira o client ID e o client secret do Google no provedor Google do Supabase, ative e salve. Desative provedores não usados.
4. Em **Authentication → URL Configuration**, adicione as URLs de retorno exatas com barra final, por exemplo `http://127.0.0.1:8000/` e `https://USUARIO.github.io/REPOSITORIO/`. Use a URL publicada como Site URL quando estiver disponível.

Consulte a [configuração do Google no Supabase](https://supabase.com/docs/guides/auth/social-sign-in/auth-google) e [URLs de retorno](https://supabase.com/docs/guides/auth/redirect-urls).

## 3. Banco e Edge Function

Use a [CLI Supabase](https://supabase.com/docs/guides/local-development/cli/getting-started) na raiz do repositório. Confira a referência antes de aplicar a migração em um projeto novo. Faça backup antes de alterar um projeto existente.

```sh
supabase login
supabase link --project-ref SEU_PROJETO
supabase db push --dry-run
supabase db push
```

A migração em `supabase/migrations/` usa o Vault e cria a tabela privada de progresso com controle de versão. Não execute manualmente a mesma migração se já a aplicou pela CLI.

Em **Edge Functions → Secrets**, defina os valores a seguir. Eles ficam somente no servidor.

- `ALLOWED_ORIGINS` recebe origens separadas por vírgula, sem caminhos e sem barra final. Exemplo `http://127.0.0.1:8000,https://USUARIO.github.io`. Para produção, prefira um domínio dedicado sem outras páginas de terceiros na mesma origem.
- `SESSION_KEY` recebe 32 bytes aleatórios em Base64. Gere localmente com `openssl rand -base64 32`. Não envie o valor pelo chat. A rotação invalida as chaves temporárias nas abas, preservando o Vault.
- Opcionalmente configure `LIVE_MODEL`, `REVIEW_MODEL` e `MINUTES`. A função usa as credenciais de serviço internas do ambiente Supabase. A chave pessoal de Gemini do seu F5 não é usada pela função.

Publique a função:

```sh
supabase functions deploy folonia
```

O arquivo `supabase/config.toml` define `verify_jwt = false` para atender visitantes com chave própria. A função verifica os tokens de conta em Auth antes de acessar dados privados. O bloqueio por origem é complementar. Em um serviço público, configure limites de tráfego e monitore uso e custos da função. Não habilite logs de corpos de requisições ou de cabeçalhos de autenticação.

Referências de operação disponíveis em [Vault](https://supabase.com/docs/guides/database/vault), [segredos](https://supabase.com/docs/guides/functions/secrets) e [autenticação de funções](https://supabase.com/docs/guides/functions/auth).

## 4. Testar com F5

Reinicie o F5 e entre em **Ajustes → Continuar com Google**. Ao entrar, a aplicação passa a usar apenas os dados da sua conta na nuvem.

Em **Conectar Gemini**, marque **Salvar chave na minha conta** para usar a mesma credencial em outros dispositivos. Para trocar, informe outra chave e marque novamente. Uma chave inválida não substitui a atual. Com a opção desmarcada, a chave temporária tem prioridade na aba por até uma hora. Remova a temporária para voltar à salva. **Remover da conta** exclui o segredo do Vault, mas não revoga a chave no Google nem encerra imediatamente tokens de aulas em andamento.

Teste em uma janela privada com a mesma conta e depois com outra conta. Confira isolamento, troca de chave, remoção e exportação. Verifique que **Excluir meus dados** apaga o progresso e a chave salva, preservando o login Google. Use **Sair** em computadores compartilhados.

## 5. Publicar no GitHub Pages

A [FolonIA](https://folonidev.github.io/folonia/) usa o aplicativo completo. Para publicar sua própria instalação, conclua as etapas anteriores e siga estes passos.

1. Envie o código para seu repositório sem incluir `.env`, banco ou cópias de segurança. Use um domínio dedicado se outros repositórios na mesma origem não forem confiáveis.
2. Em **Settings → Pages**, escolha **GitHub Actions**. Em **Settings → Secrets and variables → Actions → Variables**, crie `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY` iguais às usadas no F5.
3. Em **Actions**, execute manualmente **Publish FolonIA**. O workflow renderiza o Jinja durante o build, copia apenas arquivos públicos e publica o diretório `dist`. No repositório folonidev/folonia, cada push na main também publica após a aprovação dos testes do Check. O workflow exige as duas variáveis para evitar substituir o aplicativo pela prévia. A pasta `docs` contém a documentação.
4. Aceite a atualização da PWA quando solicitado. Teste o login no celular e confirme que a conta mostra o mesmo histórico.

## Persistência e limites

- Visitante no F5 usa SQLite e cookie. Visitante no Pages usa IndexedDB por navegador. Limpar os dados do site pode apagar o progresso do visitante.
- A conta usa um documento JSONB por aluno no PostgreSQL. O progresso é sincronizado ao acessar, salvar, encerrar uma aula e revisar. Não há transmissão de uma conversa em andamento entre dispositivos. Encerre a aula antes de trocar de dispositivo.
- A sessão do Supabase Auth é mantida pelo SDK no navegador. A chave permanente do Gemini é enviada por HTTPS para validação. Quando autorizado, somente o Vault guarda o segredo permanente. A função tem permissão para recuperá-lo. O banco mantém o sufixo de quatro caracteres e a referência ao segredo. No modo temporário, um envelope criptografado fica apenas na memória da aba. A chave em texto puro não é gravada em IndexedDB, localStorage, cache da PWA ou exportação.
- O histórico e as transcrições são dados privados acessíveis ao operador do banco. Não há criptografia de ponta a ponta. A função limita cada corpo JSON a seis milhões de bytes, e o provedor pode impor limites menores. Para históricos extensos, planeje separar aulas em linhas paginadas. Exporte cópias periódicas.

## Atualização de segurança e diagnóstico

O deploy do Pages publica somente a interface. No projeto Supabase existente, confira o histórico de migrations e aplique primeiro `202612270001_limits.sql` pelo fluxo de migrações acima. Se a primeira migração foi manual, confirme que a estrutura já existe e aplique apenas a nova no SQL Editor. A nova versão da função depende de `folonia_allow`. Publicar a função antes da migração interrompe as chamadas.

1. Execute [verify_supabase.sql](../scripts/verify_supabase.sql) no SQL Editor. Todos os campos devem ser verdadeiros. O teste inspeciona permissões e objetos. Ele não confirma os valores injetados no runtime.
2. Em Settings → API Keys, confira se há uma chave publicável e uma secreta ativas com o nome `default`. O Supabase injeta `SUPABASE_PUBLISHABLE_KEYS` e `SUPABASE_SECRET_KEYS` como dicionários JSON no runtime. A função usa a chave publicável com o token do usuário no Auth. Para as RPCs, envia somente a chave secreta no cabeçalho `apikey`. Essa chave tem privilégios de serviço e ignora RLS. A função não recorre às chaves legadas. Mantenha `SUPABASE_URL`, `ALLOWED_ORIGINS` e `SESSION_KEY`. Não copie a chave secreta para o Pages, código ou prints. Consulte a [documentação do Supabase](https://supabase.com/docs/guides/functions/secrets).
3. Publique a função com `supabase functions deploy folonia` no projeto correto. Entre com uma conta de teste, salve um perfil fictício, recarregue e confirme que uma segunda conta própria não o vê. Valide o fluxo de visitante separadamente. Se falhar, verifique as permissões e a versão implantada sem registrar cabeçalhos ou corpos.
4. Em Edge Functions, acompanhe invocações, latência, 429 e 5xx, além dos eventos `folonia.rate_limited` e `folonia.backend_error`. Compare o consumo com o painel de Usage e configure alertas disponíveis no seu plano. A contagem inclui falhas de provedores. Os limites internos não impedem que a invocação da função e a chamada ao banco consumam recursos. Para tráfego público, use também controles de entrada do provedor.

Por minuto fixo, o backend atualizado aceita até 6 tentativas de chave, 20 ações de IA e 90 operações de dados por conta. Para visitantes há 180 chamadas compartilhadas, 6 validações por chave e 20 ações de IA por credencial temporária. O contador usa um identificador derivado por HMAC, total e minuto. A limpeza oportunista de contadores com mais de uma hora roda ao iniciar novos intervalos. Requisições JSON são limitadas a 6 MB para salvar progresso, 500 kB para revisão e 64 kB para as demais ações. Não há garantia de disponibilidade em caso de abuso. No F5 os limites são em memória por sessão.

## GitHub e domínio

- Em Settings → Rules → Rulesets, importe [main.ruleset.json](main.ruleset.json) após confirmar que o Check tem um job chamado `test`. A regra bloqueia exclusão e force push e exige o teste antes de atualizar main. Passe a trabalhar em branches com pull requests.
- Em Settings → Code security, confira secret scanning, push protection, Dependabot alerts e private vulnerability reporting. Verifique se há conflito entre a configuração padrão do CodeQL e o workflow avançado antes de ativá-los. Veja [relatos privados](https://docs.github.com/en/code-security/security-advisories/guidance-on-reporting-and-writing-information-about-vulnerabilities/privately-reporting-a-security-vulnerability) e [secret scanning](https://docs.github.com/en/code-security/secret-scanning/introduction/about-secret-scanning).
- Use um domínio exclusivo sob seu controle para isolar o armazenamento do navegador. Verifique a propriedade antes de apontar DNS. Atualize Pages, HTTPS, URLs de retorno, Site URL, ALLOWED_ORIGINS e links. Antes da mudança peça aos visitantes que exportem o JSON. O armazenamento do navegador não migra entre origens.
