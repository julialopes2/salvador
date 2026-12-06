# Salvador Connect

Você é um engenheiro de software full-stack responsável pelo desenvolvimento do Salvador Connect, uma plataforma digital de turismo e segurança em Salvador.

Analise integralmente o arquivo ZIP anexado, exportado do Google Stitch, incluindo todos os arquivos HTML, imagens e o arquivo DESIGN.md.

**1. Preservação do projeto original**

- Utilize as telas anexadas como referência principal.
- Preserve a identidade visual, as cores, a tipografia, as imagens, os ícones e os componentes existentes.
- Siga integralmente o design system definido no arquivo DESIGN.md.
- Não substitua a identidade visual por um template genérico.
- Transforme os arquivos HTML em componentes React reutilizáveis.
- Adapte todas as telas para computadores, tablets e celulares.
- Utilize português do Brasil em toda a interface.

**2. Modelo de negócio**

O Salvador Connect possui funcionalidades gratuitas e uma funcionalidade paga.

Funcionalidades gratuitas:
- Mapa interativo de riscos.
- Alertas e orientações de segurança.
- Consulta a estabelecimentos e pontos turísticos.
- Orientações de prevenção a golpes.
- Consulta a pontos de apoio.

Funcionalidade paga:
- Geração e desbloqueio de roteiro turístico personalizado com inteligência artificial por R$ 1,00, em pagamento único, sem assinatura recorrente.

Não exija cadastro para acessar as informações gratuitas de segurança.

**3. Telas e navegação**

Implemente e conecte as seguintes telas, aproveitando os arquivos originais:

- Boas-vindas.
- Página inicial (Dashboard).
- Cadastro.
- Login.
- Recuperação de senha.
- Personalização do roteiro.
- Prévia do roteiro.
- Checkout de R$ 1,00.
- Confirmação de pagamento.
- Roteiro completo.
- Meus roteiros salvos.
- Mapa interativo de riscos.
- Explorar estabelecimentos.
- Detalhes dos estabelecimentos.
- Perfil do usuário.

Crie as telas complementares que não estiverem presentes no ZIP, respeitando rigorosamente o design system original.

**4. Fluxo principal do roteiro personalizado**

Página inicial → Criar roteiro → Preencher preferências → Gerar prévia → Cadastro ou login → Pagamento de R$ 1,00 → Confirmação real do pagamento → Desbloqueio do roteiro completo → Salvar roteiro.

O formulário de personalização deve considerar:

- Data e duração da viagem.
- Quantidade de viajantes.
- Orçamento.
- Perfil do turista.
- Interesses turísticos.
- Preferências gastronômicas.
- Horários disponíveis.
- Meios de transporte.
- Preferências relacionadas à segurança.

**5. Arquitetura técnica**

Utilize:

- React.
- TypeScript.
- Tailwind CSS.
- Componentes reutilizáveis.
- Rotas organizadas.
- Arquitetura preparada para integração com Supabase.
- Arquitetura preparada para integração com inteligência artificial.
- Arquitetura preparada para integração com mapas.
- Arquitetura preparada para integração com gateway de pagamento.

**6. Requisitos obrigatórios**

- Todos os botões e menus principais devem possuir navegação funcional.
- Os formulários devem possuir validação.
- Inclua estados de carregamento e tratamento de erros.
- Não exponha chaves de API no front-end.
- Não apresente dados fictícios de criminalidade como informações reais.
- Não apresente estabelecimentos como credenciados sem comprovação.
- Não simule pagamentos aprovados.
- Não permita desbloquear o roteiro completo sem confirmação real do pagamento.
- Identifique claramente funcionalidades que ainda aguardam integração.
- Não prometa segurança absoluta aos turistas.

**7. Melhorias de usabilidade identificadas no teste cruzado**

- Facilite a localização do botão de criação de roteiro.
- Destaque a funcionalidade de roteiro personalizado na página inicial.
- Torne intuitiva a seleção de horários no mapa de risco.
- Apresente legendas claras no mapa.
- Facilite a localização dos estabelecimentos na seção Explorar.
- Mantenha uma navegação consistente entre todas as páginas.

**8. Escopo desta execução**

Nesta primeira execução, implemente toda a estrutura visual, os componentes, os formulários e a navegação do site.

Prepare a arquitetura para as integrações posteriores, sem criar confirmações falsas de pagamento, autenticação ou geração de roteiros por IA.

Ao finalizar, apresente um relatório contendo:
- Telas implementadas.
- Rotas criadas.
- Componentes desenvolvidos.
- Funcionalidades disponíveis.
- Integrações pendentes.
- Erros identificados.

O objetivo é transformar o protótipo original do Google Stitch em uma aplicação web profissional e navegável, preservando a identidade visual do Salvador Connect.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/3a435d8c-e04f-4548-b5ac-73c629129f8c).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
