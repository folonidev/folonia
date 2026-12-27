# Privacidade na FolonIA

[Português](#português) · [English](#english)

## Português

Eu sou Gabriel Foloni e mantenho a [instalação pública](https://folonidev.github.io/folonia/). Se você usar uma cópia hospedada por outra pessoa, confira quem a administra.

**Antes de começar** use um apelido e exemplos fictícios. Não envie dados pessoais, informações de clientes ou documentos. Este experimento é para adultos (18+) em contexto profissional, sujeito aos [termos do Gemini](https://ai.google.dev/gemini-api/terms). O Google pode usar conteúdo de serviços gratuitos para melhorar produtos, inclusive com revisão humana. Confira as restrições da sua região. Na União Europeia e demais países do EEE, Reino Unido e Suíça, a disponibilização do aplicativo exige serviços pagos do Gemini.

| O que você faz | O que acontece |
| --- | --- |
| Abre o site | O GitHub Pages recebe a solicitação. A interface e amostras de voz ficam no cache do navegador. Ouvir a amostra dispensa uma chamada ao Gemini. |
| Estuda como visitante | O progresso fica no IndexedDB deste navegador no Pages ou no SQLite do servidor local no F5, associado a um cookie. Limpar dados do navegador pode impedir o acesso. |
| Entra com Google | O Supabase Auth gerencia a identidade, incluindo identificador e e-mail, e mantém uma sessão no navegador. O progresso da conta fica no Supabase. O perfil de visitante permanece separado. |
| Conecta o Gemini | O servidor recebe a chave para validá-la e solicitar serviços do Google. No Pages, a aba mantém uma credencial temporária criptografada por até uma hora. No F5 sem login, a chave informada fica em memória por até uma hora de inatividade. Uma chave configurada em .env continua disponível ao servidor local. |
| Marca “Salvar chave na minha conta” | O Vault guarda a chave criptografada. A aplicação mantém uma referência e os quatro últimos caracteres. O backend e administradores com privilégios suficientes podem recuperar o valor. Não há criptografia de ponta a ponta. |
| Faz uma aula | O áudio vai do navegador ao Google com um token temporário. A FolonIA não arquiva gravações de aulas. Dados do perfil, tema, descrição da vaga, resumos recentes, dificuldades e palavras podem compor o contexto. |
| Encerra e revisa | A FolonIA guarda falas, duração, correções, vocabulário e revisões. A aula com as falas passa pelo servidor. A função na nuvem envia até 30 mil caracteres do JSON da aula ao Gemini, o que pode incluir toda a conversa. Exercícios podem enviar a palavra e a tradução. Isso também se aplica ao processamento como visitante. |

O operador pode acessar o conteúdo armazenado no servidor. GitHub, Supabase e Google podem processar metadados técnicos como IP e horário e manter registros ou backups próprios. Confira as políticas do [GitHub](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement), [Supabase](https://supabase.com/privacy) e [Google](https://policies.google.com/privacy).

**Seus controles em Ajustes**

- O progresso fica disponível até a exclusão ou perda do armazenamento. Exporte o JSON antes de mudar de navegador. Ele inclui transcrições e exclui o campo da chave. Guarde-o em privado e apague as cópias que não precisa mais.
- Remova a chave da sessão ou da conta. Uma chave temporária pode ocultar outra salva. Revogue a chave no [AI Studio](https://aistudio.google.com/apikey) para impedir novos usos. Tokens já emitidos podem durar até expirar.
- **Excluir meus dados** remove o progresso ativo e a chave salva do perfil selecionado. O login do Supabase, arquivos exportados, backups dos provedores e dados já processados pelo Google são separados. **Sair** encerra a sessão neste dispositivo. Em computadores compartilhados, evite o modo visitante.
- Para solicitar exclusão da identidade de login ou tirar dúvidas, [peça um canal privado](https://github.com/folonidev/folonia/issues/new) sem publicar e-mail, documentos ou detalhes. Aguarde a combinação do contato antes de fornecer informações. Relate falhas seguindo [SECURITY.md](SECURITY.md).

## English

I’m Gabriel Foloni, maintainer of the public site. Other deployments have their own operators. This experiment is for adults (18+) in a professional context. Check the [Gemini terms](https://ai.google.dev/gemini-api/terms) and applicable regions. Only paid Gemini services may be used when making the app available in the EEA, UK or Switzerland. Free services may involve product improvement and human review. Use fictional examples and a nickname. Keep personal and confidential data out of prompts and speech.

- GitHub Pages serves the site. Browser caches include static assets and voice samples. Guest progress lives in IndexedDB on Pages or SQLite linked to a cookie locally. Google login uses Supabase Auth, including ID and email, a persistent browser session and separate cloud progress.
- The server processes your Gemini key. A temporary encrypted credential lives in tab memory for up to one hour on Pages. Locally, guest keys stay in server memory for up to one idle hour. Environment keys persist separately. Optional account storage uses Vault encryption, a reference and a four-character suffix. Privileged administrators and the backend can recover saved keys and access server data.
- Audio goes directly to Google. FolonIA does not archive lesson recordings. Profile context, interview details, summaries, mistakes and vocabulary can go to Gemini. Lessons, transcripts, duration, corrections and reviews are saved. The backend receives lesson turns and the cloud function forwards up to 30,000 characters of lesson JSON, potentially the whole transcript. Quiz generation can send the term and translation. Guest sessions also involve server processing.
- Progress remains until deletion or storage loss. In **Ajustes**, export a private JSON with transcripts and no key field, remove temporary or saved keys, or delete the selected profile’s progress and saved key. Sign out on shared devices. Revoke keys separately in AI Studio. Issued tokens can remain valid until expiry.
- Deletion leaves the Auth identity, downloads and provider backups separate. [GitHub](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement), [Supabase](https://supabase.com/privacy) and [Google](https://policies.google.com/privacy) may process network metadata and keep logs. For identity removal or questions, [request a private channel](https://github.com/folonidev/folonia/issues/new) without posting any details. See [security reporting](SECURITY.md#english).
