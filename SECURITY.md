# Segurança · Security

## Português

Encontrou uma falha na FolonIA? Use [Report a vulnerability](https://github.com/folonidev/folonia/security/advisories/new) se a opção estiver ativa. Se ela não aparecer, abra uma [issue](https://github.com/folonidev/folonia/issues/new) só com “Preciso de um canal privado”. Aguarde o mantenedor combinar o contato. Não inclua dados de contato privados, detalhes técnicos ou anexos nessa issue.

Em privado, informe a versão, o efeito observado e como reproduzi-lo com dados fictícios. Não envie chaves, cookies, tokens, gravações ou transcrições pessoais. Use apenas contas e ambientes próprios. A manutenção de segurança acompanha a versão atual da main.

Se expôs uma chave, revogue-a no [AI Studio](https://aistudio.google.com/apikey), confira o uso e remova-a em Ajustes. Apagar o print ou remover a chave da FolonIA não a revoga no Google.

O cliente recebe a chave pública do Supabase. As credenciais administrativas pertencem ao servidor. A função identifica o titular via Supabase Auth antes de operar a conta. O Vault protege os segredos em repouso e permite que o backend autorizado os leia. Consulte a [privacidade](PRIVACY.md) e o [guia de implantação](docs/supabase.md).

## English

Use [private vulnerability reporting](https://github.com/folonidev/folonia/security/advisories/new) when available. Otherwise [open an issue](https://github.com/folonidev/folonia/issues/new) saying only “I need a private channel” and wait for contact instructions. Keep details, screenshots and personal contact information out of public issues.

Privately describe the version, impact and steps using synthetic data. Never send credentials or private conversations. Only test systems and accounts you control. Security maintenance targets the current main branch.

Revoke exposed keys in [AI Studio](https://aistudio.google.com/apikey), check usage and remove the key in Settings. Removing it from FolonIA alone does not revoke it. See [privacy](PRIVACY.md#english).
