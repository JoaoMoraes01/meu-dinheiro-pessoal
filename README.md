# Meu dinheiro (V2, uso pessoal)

Aplicativo de finanças pessoais feito para celular, que também funciona no computador.

**Acesso:** https://joaomoraes01.github.io/meu-dinheiro-pessoal/

A versão para empresas é outro projeto: [controle-financeiro-frontend](https://github.com/JoaoMoraes01/controle-financeiro-frontend).

## O que faz

- **Painel:** sobra do mês, recebimentos, gastos, gráfico por categoria e histórico. As caixas podem ser movidas, redimensionadas e ocultadas
- **Cadastro:** gastos e recebimentos
- **Recebimentos mensais:** informe o salário e o dia. O painel pergunta se caiu antes de lançar
- **Recuperar apagados:** lançamentos, contas e metas excluídos podem voltar (precisa de internet)
- **Lançamentos:** busca e filtros por tipo, categoria e mês, com edição e exclusão
- **Contas a pagar:** uma vez, todo mês ou parceladas. Ao pagar, você confirma o valor e a data, e o gasto é lançado
- **Avisos:** notificação diária às 9h quando há conta atrasada ou vencendo em até 3 dias
- **Metas:** guardar e retirar dinheiro, com orçamento por categoria
- **Sem internet:** abre, salva no aparelho e envia quando a conexão volta
- **Conta:** login criado pelo administrador (sem cadastro público) e troca de senha
- **Backup:** baixa um arquivo com os dados
- Instalável no Android e no iPhone, com modo claro e escuro

## Como usar

1. No painel do Supabase, crie o usuário em **Authentication > Users**.
2. Abra o endereço acima no celular e instale:
   - Android (Chrome): menu ⋮ > **Instalar app**
   - iPhone (Safari): Compartilhar > **Adicionar à Tela de Início**
3. Entre com internet. Depois disso o app abre mesmo sem conexão.
4. Para receber avisos: **Mais > Configurações > Ativar notificações**.

## Estrutura

| Caminho | Conteúdo |
|---|---|
| `index.html`, `css/` | Telas e estilos |
| `js/base.js` | Utilidades, modelo de dados e desenho do painel |
| `js/nuvem.js` | Login e sincronização com o Supabase |
| `js/telas.js` | Telas |
| `js/aparelho.js` | Instalação, notificações, backup e senha |
| `js/eventos.js` | Cliques, formulários e início |
| `sw.js`, `manifest.webmanifest` | Uso sem internet, instalação e notificações |
| `supabase/` | Tabelas, regras de acesso, agendamento e função de avisos |
| `tests/` | Testes automáticos |

HTML, CSS e JavaScript sem etapa de build. Os arquivos são publicados como estão.

## Segurança

- Cada usuário lê e grava apenas as próprias linhas (RLS no PostgreSQL). Sem login, não há acesso às tabelas.
- A chave `sb_publishable_…` que aparece no código é pública por definição. As chaves secretas não ficam no repositório.
- Os dados guardados no aparelho não são criptografados. Use bloqueio de tela.

## Testes

```bash
npm install
npx playwright install chromium
npm test
```

Os testes usam um Supabase simulado e não tocam nos dados reais.

## Publicação

O GitHub Pages publica a branch `main` deste repositório, direto da raiz.

O agendamento em `.github/workflows` acessa o banco duas vezes por dia, para o projeto gratuito não pausar.

## Limitações

- O primeiro login em cada aparelho precisa de internet.
- Se o mesmo registro for editado em dois aparelhos sem conexão, vale o que sincronizar por último.
- O recebimento mensal aparece como pergunta no painel, sem notificação.
