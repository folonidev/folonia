# FolonIA 🎙️

**[🇧🇷 Português (Brasil)](#pt-br) · [🇺🇸 English](#english)**

### [🚀 Acessar a FolonIA agora](https://folonidev.github.io/folonia/)

**Já está tudo no ar!** Pratique inglês por voz direto do navegador no computador ou no celular — **sem instalar nada e sem assinatura**. Entre com sua conta Google pra salvar seu progresso na nuvem ou teste como visitante.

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

- **Uma conta Google** pra entrar na FolonIA (salvando tudo na nuvem) e criar sua [chave do Gemini no Google AI Studio](https://aistudio.google.com/apikey).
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
> Use uma instalação em que você confia. O servidor processa a chave para conectar você ao Gemini. O áudio vai diretamente ao Google e a FolonIA não guarda gravações. Ela salva a transcrição no histórico e envia trechos ao Gemini para a revisão. Evite contar informações confidenciais, principalmente ao simular entrevistas.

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

**Sim, tudo automático!** É só clicar em **Continuar com Google** com a mesma conta nos dois aparelhos. Seu perfil, histórico de aulas, vocabulário e exercícios vêm 100% da nuvem — e, se você marcou **Salvar chave na minha conta**, até a sua chave do Gemini acompanha você. Só encerre a aula em um aparelho antes de abrir no outro. Em computadores compartilhados, use **Sair**.

### Começou sem entrar com o Google? Continue de onde parou. 🎒

1. No navegador em que você estudou, abra **Ajustes → Exportar dados** e guarde o arquivo `folonia.json`.
2. No outro aparelho, abra a FolonIA **como visitante**, clique em **Importar dados** e escolha o arquivo.
3. Confira o nome, o nível e a quantidade de aulas e palavras. Clique em **Restaurar progresso**.

A importação substitui o progresso de visitante neste navegador. Exporte uma cópia antes se quiser guardar o que já está lá. O arquivo contém suas transcrições, então mantenha-o privado. A chave Gemini fica fora do arquivo. Para continuar as aulas de voz em outro aparelho, informe sua chave novamente.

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

Hi! I’m **Gabriel Foloni** 👋

I built **FolonIA** to make learning English more accessible. I want more people to have a simple, affordable way to practice English.

To me, English is a language that connects the world. I want to follow a talk without relying on subtitles, read about things I’m curious about, and share my ideas with someone on the other side of the planet.

I wanted someone to practice English with at my own pace. Someone who could help me spot my mistakes, understand why I made them, and try again until I felt comfortable. And I wanted to do all that without paying for yet another app subscription. 😅

So I started building the English teacher I wished I had. Then I decided to open-source the project so you could learn your way, too.

The name comes from my last name, **Foloni**, and **IA**, the Portuguese abbreviation for AI. The “i” gets to work two jobs. 😄

[🚀 Open FolonIA live on GitHub Pages](https://folonidev.github.io/folonia/) — practice speaking English straight from your browser on desktop or mobile, with Google sign-in, cloud sync, four voice samples, mock interviews, vocabulary quizzes, and light/dark themes. No installation required.

### What do I need for a lesson?

- **A Google account** to sign in (keeping your progress in the cloud) and create your [Gemini API key in Google AI Studio](https://aistudio.google.com/apikey).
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
> Use an installation you trust. Its server processes your key to connect you to Gemini. Audio goes directly to Google. FolonIA keeps no audio recordings. It saves the transcript in your history and sends excerpts to Gemini for review. Leave out confidential details, especially during mock interviews.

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

**Yes, automatically!** Just select **Continuar com Google** with the same account on both devices. Your profile, lesson history, vocabulary and exercises load 100% from the cloud — and if you checked **Salvar chave na minha conta**, your Gemini key comes with you too. Just end your lesson on one device before switching to the other. Use **Sair** on shared computers.

### Studying without a Google login? Pick up where you left off. 🎒

1. In your original browser, choose **Ajustes → Exportar dados** and keep the `folonia.json` file.
2. Open FolonIA as a **guest** on the other device, choose **Importar dados** and select the file.
3. Check the name, level, lesson count and vocabulary count, then select **Restaurar progresso**.

Restoring replaces guest progress in this browser. Export a copy first to keep your current progress. Keep the file private because it includes transcripts. Your Gemini key stays out of the file, so enter it again on a new device to start voice lessons.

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
