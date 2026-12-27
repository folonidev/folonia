# Guia rápido da FolonIA

Experimento profissional para adultos (18+). Use dados fictícios e confira a [privacidade](../PRIVACY.md) e os [termos do Gemini](https://ai.google.dev/gemini-api/terms) antes de conectar a chave.

Instale o uv e abra a pasta raiz no VS Code com Python e Python Debugger. Pressione F5 e selecione **FolonIA • Iniciar localmente**. A primeira execução requer internet para baixar as dependências. Se o navegador não abrir, acesse http://127.0.0.1:8000. Use exatamente esse endereço, pois a aplicação verifica a origem.

1. Salve o perfil com um nível inicial. Se tiver dúvida, comece em A1.
2. Crie uma chave no [Google AI Studio](https://aistudio.google.com/apikey) e valide em Ajustes. Você pode trocá-la pelo mesmo campo ou removê-la. Para uso pessoal, também pode copiar .env.example para .env e preencher GEMINI_API_KEY. Reinicie após alterar o arquivo.
3. Faça a avaliação com fones e microfone. Responda em inglês. Encerre pelo botão e aguarde o histórico. Uma amostra curta pode ser insuficiente para estimar seu nível. Confira a estimativa em Evolução.
4. Em Estudar, escolha um tema e uma modalidade. Em Exercícios, escolha o significado de uma palavra na frase entre três opções do mesmo tema. A FolonIA corrige e agenda a próxima revisão automaticamente.
5. Em Ajustes, exporte os dados antes de apagar os cookies. A exclusão remove o perfil e o histórico do banco da aplicação. Ela não controla os dados processados pelo Google nem cópias de segurança externas.

A conexão com o Google exige internet. Confira as cotas de voz e revisão na sua conta. Se a revisão falhar, consulte a transcrição no histórico. Se uma aula ficar aberta após uma queda, aguarde o limite configurado mais um minuto ou reinicie o servidor local e informe a chave novamente.

Para instalar, use a opção de instalação do navegador ou Compartilhar → Adicionar à Tela de Início no iPhone. Em outro aparelho, use uma instalação HTTPS com ORIGIN correspondente. A interface em cache avisa quando estiver offline. Para hospedar, consulte o [guia de arquitetura](architecture.md).

## Continuar no celular

Em uma instalação com Supabase, entre com a mesma conta Google nos dois aparelhos e todos os dados vêm direto da nuvem. A opção **Salvar chave na minha conta** é voluntária. No GitHub Pages, o visitante usa IndexedDB local. Veja o [guia de ativação](supabase.md).

### Quer continuar sem entrar com o Google?

Em **Ajustes → Exportar dados**, baixe o arquivo `folonia.json`. Abra a FolonIA como visitante no aparelho de destino, clique em **Importar dados**, escolha o JSON e confira o resumo. **Restaurar progresso** substitui o perfil, as aulas e o vocabulário de visitante. Você pode cancelar antes de confirmar. Exporte antes se quiser preservar o progresso anterior. A conta Google fica intacta.

O arquivo contém transcrições e deve ficar em local privado. A chave Gemini não é exportada. Para usar novamente em outro aparelho, conecte sua chave. Cada transferência é uma cópia pontual. Exporte outra vez depois de estudar para levar o progresso mais recente.

## Onde ficam meus dados como visitante no F5?

O SQLite usa o arquivo local `folonia.db` por padrão. Se sua instalação usava outro nome, pare o servidor e renomeie o banco anterior para `folonia.db` antes de iniciar, sem sobrescrever um banco existente. A tabela `students` contém perfil e cartões de revisão. A tabela `lessons` contém aulas, transcrições, duração e revisões. Esses textos ficam sem criptografia no arquivo. Com a aplicação parada, copie o banco para fazer backup.

O cookie HttpOnly `folonia` identifica o perfil por meio de um hash. Sua validade de um ano se renova nas chamadas à API. Reiniciar o servidor preserva o histórico. Apagar o cookie, trocar de navegador ou mudar de 127.0.0.1 para localhost pode deixar o perfil inacessível. Não há login nem recuperação automática.

A chave digitada fica em memória até uma hora de inatividade ou até reiniciar o servidor. A aula em andamento também é temporária. Use **Encerrar** para salvar as falas antes da revisão. Uma interrupção abrupta pode perder a aula em curso. A aplicação não grava áudio no banco.

## Entrevista de emprego

Em **Estudar → Preparar entrevista**, indique a vaga e escolha RH (motivação e trajetória), Comportamental (exemplos de experiências) ou Técnica (problemas da função). Você pode incluir até 1.500 caracteres de contexto sem dados sigilosos. Responda em inglês e use **Encerrar** para receber a análise em português no histórico. A entrevista preserva seu nível CEFR.

## Amostras de voz

O botão **Ouvir voz** reproduz MP3 públicos de Kore, Puck, Aoede e Charon gerados com Gemini Live. Os arquivos estão em `static/voices/` e ficam no cache da PWA depois da primeira instalação. A reprodução dispensa chave, microfone e chamadas ao Gemini.

Para gerar apenas os arquivos ausentes, configure GEMINI_API_KEY e execute `uv run --with websockets --with lameenc python -m scripts.generate_voices`. Essa manutenção usa a cota do modelo configurado em LIVE_MODEL. Atualize a versão do cache em static/sw.js ao trocar os arquivos.

As questões usam uma frase em inglês e três significados em português do mesmo tema. As alternativas são geradas durante a revisão da aula. Para cartões antigos, **Preparar questão** usa o Gemini uma vez e mantém o progresso. Quando não há revisões pendentes, a pergunta de exemplo não altera seus dados.
