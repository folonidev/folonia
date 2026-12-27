# FolonIA 🎙️

**[🇧🇷 Português (Brasil)](#pt-br) · [🇺🇸 English](#english)**

[![Check](https://github.com/folonidev/folonia/actions/workflows/check.yml/badge.svg?branch=main)](https://github.com/folonidev/folonia/actions/workflows/check.yml)
[![CodeQL](https://github.com/folonidev/folonia/actions/workflows/codeql.yml/badge.svg)](https://github.com/folonidev/folonia/actions/workflows/codeql.yml)
[![MIT](https://img.shields.io/badge/license-MIT-6741d9)](LICENSE)
[![Python](https://img.shields.io/badge/Python-3.12%2B-3776AB)](pyproject.toml)
[![Pages](https://img.shields.io/badge/GitHub-Pages-24292f)](https://folonidev.github.io/folonia/)

### [🚀 Abrir a FolonIA](https://folonidev.github.io/folonia/) · [🎬 Ver a demo de 14 segundos](https://raw.githubusercontent.com/folonidev/folonia/main/docs/folonia-demo.mp4)

Criei a FolonIA para democratizar a prática do inglês. Treine uma entrevista, receba dicas em português e revise palavras da aula. Sem assinatura da FolonIA. O Gemini tem cotas e pode gerar cobranças.

**18+ · Experimento para uso profissional.** O vídeo mostra uma aula simulada. Para experimentar sem chave, abra **Ouvir voz**. Antes de conectar uma chave, confira os [termos do Gemini](https://ai.google.dev/gemini-api/terms), a [privacidade](PRIVACY.md) e a [segurança](SECURITY.md).

[Open FolonIA live in your browser](https://folonidev.github.io/folonia/) · [Run locally on your computer](#run-locally)

<a id="pt-br"></a>

## Your AI English teacher

[🚀 Começar no PC](#rodar-no-pc) · [📱 Continuar no celular](docs/pt-BR.md#continuar-no-celular) · [💡 Sugerir melhorias](CONTRIBUTING.md)

Oi! Eu sou o **Gabriel Foloni** 👋

Criei a **FolonIA** pra ajudar a democratizar o ensino de inglês. Quero que mais gente consiga praticar inglês de um jeito simples, gastando o mínimo possível.

Pra mim, o inglês é uma língua que conecta o mundo. Quero entender uma palestra sem depender das legendas, ler sobre um assunto que me interessa e conseguir explicar minhas ideias pra alguém do outro lado do planeta.

Eu queria ter alguém com quem praticar inglês no meu ritmo. Alguém que me ajudasse a perceber onde eu erro, a entender o porquê e a tentar de novo até me sentir à vontade. E queria fazer tudo isso sem precisar assinar mais um aplicativo. 😅

Foi assim que comecei a construir o projeto que eu queria ter pra estudar inglês. E resolvi abrir o código pra você também poder estudar do seu jeito.

E o nome? Meu sobrenome é **Foloni**. Juntei com **IA** e deixei o “i” trabalhar em dois empregos. 😄

### O que preciso pra fazer uma aula?

- **Uma conta Google** para criar sua [chave do Gemini no Google AI Studio](https://aistudio.google.com/apikey). Entrar na FolonIA é opcional. O login sincroniza o progresso da conta.
- **Um navegador com internet e microfone** no computador ou celular. Fones ajudam a evitar eco.
- **Zero instalação!** É só abrir [folonidev.github.io/folonia](https://folonidev.github.io/folonia/) e começar. *(Se preferir rodar no seu PC, [veja aqui](#rodar-no-pc).)*

**Quanto custa?** A FolonIA é de código aberto e não cobra assinatura. O Google oferece uma faixa gratuita para alguns modelos, com limites de uso. Se você usa um projeto com faturamento ativo, as conversas e revisões podem gerar cobranças. Confira os [limites do seu projeto](https://aistudio.google.com/rate-limit) e os [preços do Gemini](https://ai.google.dev/gemini-api/docs/pricing).

### 🔑 Nunca usei uma chave de API. É seguro?

A chave é um código que permite à FolonIA usar o Gemini com a cota do seu projeto. **Você não precisa digitar sua senha do Google na FolonIA.** Quem tiver sua chave pode consumir sua cota, então guarde esse código com cuidado.

1. Entre no [Google AI Studio](https://aistudio.google.com/apikey) e clique em **Criar chave de API**. Se o Google pedir, escolha ou crie um projeto.
2. Copie a chave e cole em **Ajustes → Conectar Gemini**. Clique em **Validar chave**.
3. Se preferir experimentar primeiro, deixe **Salvar chave na minha conta** desmarcado. Você pode até testar as vozes em **Ouvir voz** antes de informar a chave.

Com o login Google, você pode optar por guardar a chave criptografada no Supabase Vault e usá-la em qualquer dispositivo. Dá pra trocar ou remover a chave quando quiser em **Ajustes**. Se ela aparecer em um print ou repositório público, revogue-a no AI Studio e crie outra. [Guia de chaves do Google](https://ai.google.dev/gemini-api/docs/api-key).

> **Privacidade em poucas palavras**  
> O servidor processa sua chave mesmo no modo temporário. Quem administra o Vault com privilégios suficientes pode recuperar chaves salvas. Prefira uma chave exclusiva e restrita à API do Gemini. Se preferir controlar o servidor, rode localmente sem login.
>
> O áudio vai ao Google. A FolonIA guarda as falas em texto e envia a aula ao servidor para revisão. O Gemini pode receber a transcrição inteira. Na faixa gratuita, o Google pode usar conteúdo para melhorar os produtos, inclusive com revisão humana. Use dados fictícios.
>
> Os termos do Google restringem o uso da API a desenvolvedores em contexto profissional ou empresarial e trazem regras de idade e região. No EEE, Reino Unido e Suíça, a disponibilização do aplicativo exige serviços pagos. Confira se seu uso é permitido antes de começar.

### Bora falar inglês?

Imagine que amanhã você tem uma entrevista em inglês. Abra **Estudar → Preparar entrevista**, informe a vaga e escolha **RH**, **Comportamental** ou **Técnica**. A FolonIA faz uma pergunta por vez e usa suas respostas pra conduzir a conversa.

> **FolonIA** — Can you tell me about a problem you solved at work?  
> **Você** — Sure! Last week, I had to…

Travou? Experimente dizer *“Could you ask that in a simpler way?”* Pedir ajuda em inglês também é praticar. 😉

Clique em **Encerrar** pra salvar a conversa e receber sugestões em português. Depois, em **Exercícios**, você pode rever as palavras da aula e escolher entre três significados do mesmo tema.

| Hoje eu quero… | Onde começar |
| --- | --- |
| Descobrir meu nível | **Fazer avaliação** estima seu nível de A1 a C2. |
| Perder a vergonha de falar | **Conversa livre** sobre um assunto que você curte. |
| Me virar numa viagem | **Simulação** de aeroporto, hotel, restaurante e outras situações. |
| Ter um roteiro de estudo | **Aula guiada**, **Gramática** ou **Vocabulário**. |
| Treinar a fala | **Pronúncia** com frases pra ouvir e repetir. |

A IA pode errar. A estimativa de nível e os comentários sobre pronúncia servem pra orientar seus estudos.

![Tela da FolonIA com o avatar, o perfil e a escolha de voz](docs/start.png)

[🌙 Prefere estudar à noite? Veja o tema escuro.](docs/dark.png)

### Comecei no PC. Posso continuar no celular?

Entre com a mesma conta Google nos dois aparelhos. Encerre a aula e aguarde o salvamento antes de trocar de tela. A chave acompanha a conta apenas se você ativou essa opção. Use **Sair** em computadores compartilhados.

| Como você usa | Onde o progresso fica |
| --- | --- |
| Visitante no site | Neste navegador. Exporte antes de limpar os dados. |
| Visitante no F5 | No SQLite do servidor local, vinculado ao cookie. |
| Com login | No Supabase. O progresso de visitante fica separado. |

### Começou sem entrar com o Google? Continue de onde parou. 🎒

1. No navegador em que você estudou, abra **Ajustes → Exportar dados** e guarde o arquivo `folonia.json`.
2. No outro aparelho, abra a FolonIA **como visitante**, clique em **Importar dados** e escolha o arquivo.
3. Confira o nome, o nível e a quantidade de aulas e palavras. Clique em **Restaurar progresso**.

A importação substitui o progresso de visitante neste navegador. Exporte uma cópia antes se quiser guardar o que já está lá. O arquivo contém suas transcrições, então mantenha-o privado. A chave Gemini fica fora do arquivo. Para continuar as aulas de voz em outro aparelho, informe sua chave novamente.

### Por que construí assim?

Queria falar com a IA sem passar o áudio pelo meu servidor. Aprendi a separar o envio de voz da emissão de tokens temporários. Também escolhi salvar a transcrição antes de pedir a revisão. Se a IA falhar nessa etapa, ainda dá para reler a conversa.

**Limites atuais** · A aula em andamento não muda de dispositivo. A voz depende de internet e da disponibilidade do modelo. Históricos extensos podem atingir o limite de armazenamento por envio. O nível é uma estimativa. [Veja o diagrama e as decisões técnicas](docs/architecture.md#what-runs-where).

<a id="rodar-no-pc"></a>

### 💻 Quero rodar no meu computador

Clique no botão verde **Code → Download ZIP** e extraia a pasta. Instale o [uv](https://docs.astral.sh/uv/) e abra a pasta no VS Code com as extensões **Python** e **Python Debugger**. Aperte **F5**. A primeira inicialização baixa as dependências.

Se preferir o terminal, rode estes comandos na pasta do projeto:

```sh
uv sync --locked
uv run uvicorn main:app --host 127.0.0.1 --port 8000 --no-access-log
```

Abra [http://127.0.0.1:8000](http://127.0.0.1:8000), salve seu perfil e conecte o Gemini. Pra estudar localmente, você não precisa configurar o Supabase.

[Guia em português](docs/pt-BR.md) · [Publicar e ativar login Google](docs/supabase.md) · [Licença MIT](LICENSE)

---

<a id="english"></a>

## Your AI English teacher

[🇧🇷 Ler em português](#pt-br) · [🚀 Get started](#run-locally) · [💡 Contribute](CONTRIBUTING.md)

[🎬 Watch a simulated lesson in 14 seconds](https://raw.githubusercontent.com/folonidev/folonia/main/docs/folonia-demo.mp4) · [Privacy](PRIVACY.md#english) · [Security](SECURITY.md#english)

**18+ · Professional experiment.** The [Gemini terms](https://ai.google.dev/gemini-api/terms) restrict use to developers working for professional or business purposes and set age and regional requirements. Only paid services may be used when making this app available in the EEA, UK or Switzerland.

Hi! I’m **Gabriel Foloni** 👋

I built **FolonIA** to make learning English more accessible. I want more people to have a simple, affordable way to practice English.

To me, English is a language that connects the world. I want to follow a talk without relying on subtitles, read about things I’m curious about, and share my ideas with someone on the other side of the planet.

I wanted someone to practice English with at my own pace. Someone who could help me spot my mistakes, understand why I made them, and try again until I felt comfortable. And I wanted to do all that without paying for yet another app subscription. 😅

So I started building the English teacher I wished I had. Then I decided to open-source the project so you could learn your way, too.

The name comes from my last name, **Foloni**, and **IA**, the Portuguese abbreviation for AI. The “i” gets to work two jobs. 😄

[🚀 Open FolonIA live on GitHub Pages](https://folonidev.github.io/folonia/) — practice speaking English straight from your browser on desktop or mobile, with Google sign-in, cloud sync, four voice samples, mock interviews, vocabulary quizzes, and light/dark themes. No installation required.

### What do I need for a lesson?

- **A Google account** to create your [Gemini API key](https://aistudio.google.com/apikey). Signing in to FolonIA is optional and enables cloud sync.
- **A browser, an internet connection and a microphone** on your computer or phone. Headphones help prevent echo.
- **No install needed!** Just open [folonidev.github.io/folonia](https://folonidev.github.io/folonia/) and start speaking. *(Want to self-host or run locally? [See below](#run-locally).)*

The interface and lesson feedback are in Brazilian Portuguese. You’ll practice speaking English. The labels below match what you’ll see on screen.

**What does it cost?** FolonIA is open source and has no subscription fee. Google offers limited free usage for some models. If billing is enabled on your project, conversations and reviews may incur charges. Check your [project limits](https://aistudio.google.com/rate-limit) and [Gemini pricing](https://ai.google.dev/gemini-api/docs/pricing).

### 🔑 My first API key. What should I know?

An API key is a code that lets FolonIA use Gemini through your Google project. **You never need to type your Google password into FolonIA.** Anyone with your key could use your quota, so keep it private.

1. Open [Google AI Studio](https://aistudio.google.com/apikey) and select **Create API key**. Choose or create a project if prompted.
2. Paste the key into **Ajustes → Conectar Gemini** and select **Validar chave**.
3. To try it out first, leave **Salvar chave na minha conta** unchecked. You can even preview the voices with **Ouvir voz** before entering a key.

With Google sign-in, you can opt to save your encrypted key in Supabase Vault for use across devices. Replace or remove it anytime under **Ajustes**. If you accidentally share it in a screenshot or a public repository, revoke it in AI Studio and create a new one. [Google’s API key guide](https://ai.google.dev/gemini-api/docs/api-key).

> **A quick privacy note**  
> The server processes temporary and saved keys. Privileged administrators can recover saved Vault keys. Use a dedicated key restricted to the Gemini API. For greater control, run locally without signing in.
>
> Audio goes directly to Google. FolonIA stores text transcripts and sends the lesson to the server for review. Gemini may receive the entire transcript. Free services can involve product improvement and human review. Use fictional examples.

### Let’s get talking

Imagine you have a job interview in English tomorrow. Open **Estudar → Preparar entrevista**, enter the role and choose **RH** (HR), **Comportamental** (behavioral) or **Técnica** (technical). FolonIA asks one question at a time and follows up on your answers.

> **FolonIA** — Can you tell me about a problem you solved at work?  
> **You** — Sure! Last week, I had to…

Stuck? Try saying *“Could you ask that in a simpler way?”* Asking for help in English counts as practice, too. 😉

Select **Encerrar** to save the conversation and get feedback in Portuguese. Later, visit **Exercícios** to review words from the lesson by picking the right meaning from three related options.

| Today I want to… | Where to start |
| --- | --- |
| Find my level | **Fazer avaliação** gives you an estimate from A1 to C2. |
| Get comfortable speaking | **Conversa livre** lets you chat about something you enjoy. |
| Get ready for a trip | **Simulação** lets you practice at an airport, hotel or restaurant. |
| Follow a study plan | Try **Aula guiada**, **Gramática** or **Vocabulário**. |
| Work on pronunciation | **Pronúncia** gives you phrases to listen to and repeat. |

AI can make mistakes. Use the level estimate and pronunciation feedback as study guidance.

[See the light theme](docs/start.png) · [See the dark theme](docs/dark.png)

### Can I start on my computer and continue on my phone?

Sign in with the same Google account on both devices. Finish and save your lesson before switching. Saved keys follow your account only if you choose that option. Sign out on shared computers. Guest data stays separate in browser storage on Pages or cookie-linked SQLite on a local server.

### Studying without a Google login? Pick up where you left off. 🎒

1. In your original browser, choose **Ajustes → Exportar dados** and keep the `folonia.json` file.
2. Open FolonIA as a **guest** on the other device, choose **Importar dados** and select the file.
3. Check the name, level, lesson count and vocabulary count, then select **Restaurar progresso**.

Restoring replaces guest progress in this browser. Export a copy first to keep your current progress. Keep the file private because it includes transcripts. Your Gemini key stays out of the file, so enter it again on a new device to start voice lessons.

### What I learned

I separated real-time audio from server-side token issuance and saved transcripts before requesting feedback. If a review fails, you can still revisit the conversation. Live sessions need internet and cannot move across devices mid-lesson. Long histories can reach request limits. [Architecture diagram and trade-offs](docs/architecture.md#what-runs-where).

<a id="run-locally"></a>

### 💻 Run it on your computer

Choose **Code → Download ZIP** and extract the folder. Install [uv](https://docs.astral.sh/uv/) and open the folder in VS Code with the **Python** and **Python Debugger** extensions. Press **F5**. The first launch downloads the dependencies.

If you prefer the terminal, run these commands in the project folder:

```sh
uv sync --locked
uv run uvicorn main:app --host 127.0.0.1 --port 8000 --no-access-log
```

Open [http://127.0.0.1:8000](http://127.0.0.1:8000), save your profile and connect Gemini. You can study locally without setting up Supabase.

<details>
<summary>For contributors and self-hosters</summary>

Python 3.12+ is required. See [architecture and deployment](docs/architecture.md), [Google login and GitHub Pages setup in Portuguese](docs/supabase.md) and the [configuration example](.env.example). Keep your own Gemini key out of shared installations. Set ORIGIN to the exact browser origin without a trailing slash.

```sh
uv run ruff check .
uv run ruff format --check .
uv run python -m pytest
uv run python tests/browser.py
uv run python -m tests.cloud_browser
deno test --allow-env --allow-read tests/edge_test.ts tests/migration_test.js
uv run tailwindcss -i theme.css -o static/style.css --minify
```

Playwright is a development dependency for the Chrome tests with virtual audio and mocked services. For a runtime-only installation, use `uv sync --locked --no-dev` and `uv run --no-dev uvicorn main:app`. No real API key is needed. Compiled CSS is tracked. Bump the cache version in static/sw.js after changing frontend assets.

</details>

[MIT License](LICENSE) · [🇧🇷 Voltar ao início](#pt-br)
