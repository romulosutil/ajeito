# 🧱 Stacks, Fronteiras do DOM e Tema Escuro

> **Quando consultar:** o projeto não usa Tailwind puro, o elemento está dentro de `<iframe>`/Shadow DOM, ou o payload traz `colorScheme` / `boundaryContext`.
> **Regra geral:** o canvas só sabe o que o DOM mostra. Em qualquer stack abaixo, **confirme lendo o projeto** (config, imports, arquivo do componente) antes de gravar, e siga a convenção que já existe. Nunca migre o projeto para outra tecnologia de estilo para "encaixar" o `tailwindIntent`.

---

## 1. Como ler o `tailwindIntent` fora do Tailwind

O `tailwindIntent` é só uma **descrição da intenção** (propriedade + valor). Em projetos sem Tailwind, use `computedContext`, `originalClasses`, `geometryDiff`/`styleDiff` para obter propriedade e valor e grave **na sintaxe nativa da stack**.

## 2. CSS-in-JS (styled-components, Emotion)

* Edite o **template literal** (`` styled.button`...` ``) ou o **objeto de estilo** (`css({...})`, prop `sx`/`css`) do componente. **Nunca converta para Tailwind** nem adicione `className` utilitário.
* Classes geradas (`sc-abc123`, `css-1x2y3z`) não existem no código: use `componentStack[0].fileName`/`lineNumber` ou `Grep` pelo nome do componente (`const Button = styled`).
* `instance-only` (Esta tela): use a prop do componente, um wrapper `styled(Button)` local da página ou o `css` prop em **todos** os call-sites iguais da página. `component-definition`: edite a definição `styled` e remova o override do call-site atual que a anule.
* Preserve interpolações (`${props => props.$primary && ...}`, `${theme.colors.x}`): altere só o literal ao redor. Se o valor mapeia para um token do `theme`, use o token.

## 3. SCSS / Sass

* Edite a **regra ou a variável** no `.scss` (`$brand`, `--brand`, `@include`), respeitando **aninhamento** (`&:hover`, `&--primary`) e **mixins/funções** existentes.
* Se o valor vem de uma variável Sass (`$space-4`), trate-a como token. Use a regra local ou do componente nos dois primeiros escopos. Em Design system, confirme o papel e os consumidores da variável antes de mudar sua definição, conforme [`editing-guardrails.md` §2](editing-guardrails.md).
* Não achate seletores aninhados nem duplique a regra no final do arquivo. Para estado (`stateTarget: "hover"`), edite o bloco `&:hover` existente.

## 4. CSS Modules

* A classe no DOM vem com hash (`Button_primary__x7Yz`): mapeie para o nome original em `styles.primary` e edite `Component.module.css`.
* `instance-only`: crie/ajuste uma classe local no módulo do **pai** (composição com `composes:` quando já usado no projeto) aplicada a todas as instâncias da página, em vez de alterar a regra compartilhada.
* O JSX continua com `className={styles.x}`: não troque por strings.

## 5. vanilla-extract, UnoCSS, Panda CSS, Bootstrap (orientação curta)

* **vanilla-extract:** estilos em `*.css.ts` (`style({...})`, `recipe`). Edite o objeto no arquivo `.css.ts`, mantendo `vars`/`recipe` do projeto.
* **UnoCSS:** atributos utilitários parecidos com Tailwind (inclusive `attributify`); confirme o preset em `uno.config.*` antes de usar o `tailwindIntent` como está.
* **Panda CSS:** estilos via `css({...})`/`recipes`/`styled-system`; edite as props de estilo no call-site ou a recipe, não classes geradas.
* **Bootstrap:** prefira utilitários/variáveis do Bootstrap (`p-3`, `$primary` em Sass) a CSS novo; sobrescrever o tema = variáveis Sass/CSS, não `!important`.
* Para qualquer um deles, confirme a convenção no projeto e escolha o menor ponto de edição que cumpra o escopo pedido.

## 6. Vue, Svelte, Angular, Astro

| Stack | Onde está a classe/estilo |
| :--- | :--- |
| **Vue (SFC)** | `<template>` (`class`, `:class`) e `<style scoped>` no mesmo `.vue`. Em `scoped`, o seletor ganha `data-v-*`: edite a regra no bloco, não no atributo gerado. |
| **Svelte** | Marcação com `class="..."`/`class:nome={cond}` e `<style>` no mesmo `.svelte` (escopo automático; classes `svelte-xyz` são geradas). |
| **Angular** | `*.component.html` (`class`, `[class.x]`, `[ngClass]`) e `styleUrls`/`styles` do componente (encapsulamento emulado: `_ngcontent-*` é gerado). |
| **Astro** | Marcação no `.astro` (`class`, `class:list`) e `<style>` do componente (escopado por padrão; `is:global` para global). |

* Preserve diretivas e bindings dinâmicos (`:class`, `class:list`, `[ngClass]`): altere só o literal estático.
* O `selectorPath` e `originalClasses` servem para `Grep`; `fileName` costuma vir `null` nessas stacks.

## 7. Iframes e Shadow DOM (`boundaryContext`)

O campo opcional `boundaryContext` do `ElementModificationRecord` traz `kind: 'iframe' | 'shadow-dom'`, `contentEditable`, `warning` e, conforme o caso, `sameOrigin`, `iframeSrc`, `shadowHostSelectors`.

* **`iframe`:** o frame é uma **caixa opaca**. Só o próprio `<iframe>` (tamanho, borda, raio, margem) é editável. O conteúdo interno **não** é editável pelo Ajeito: não tente gravar estilos internos no pai. Avise o usuário e, se ele quiser, edite a página do `iframeSrc` separadamente (e só se ela estiver no projeto).
* **`shadow-dom`:** o `selectorPath` é **relativo à shadow root**; a cadeia de hosts vem em `shadowHostSelectors`. Classes Tailwind globais podem **não alcançar** estilos encapsulados: edite o CSS/template do componente (`:host`, `::part`, `<style>` interno, `static styles` do Lit) em vez de adicionar utilitários.
* **Shadow root fechado:** o canvas seleciona o **host**; não há acesso ao interior.
* Sempre repasse o `warning` do payload no resumo final.

## 8. Tema escuro (`colorScheme`, `dark:`)

`colorScheme?: 'light' | 'dark'` aparece no payload e em `StyleValueDiff` **apenas quando a edição foi feita no tema escuro**.

* Com Tailwind, o `tailwindIntent` já vem prefixado (`dark:bg-slate-900`, `dark:hover:bg-blue-700`): grave **exatamente na variante `dark:`**, nunca na classe base. Preserve a base e os outros `dark:*` existentes.
* Tema só com **variáveis CSS** (ex.: shadcn): o payload pode marcar `colorScheme: 'dark'` com intent sem prefixo. Restrinja a regra ou o override da variável ao bloco de tema que contém o alvo. Em **Esta tela**, use a fronteira da rota. Em **Componente**, use a regra do componente. Em **Design system**, siga [`editing-guardrails.md` §2](editing-guardrails.md) para escolher o token semântico e persista o valor na ramificação escura. Preserve o tema claro.
* Em CSS puro, grave dentro de `@media (prefers-color-scheme: dark)` ou do seletor de tema escuro que o projeto usa.
* Revalide o contraste WCAG com os valores do tema escuro (o `accessibilityCheck` já foi calculado nele).

## 9. Limites conhecidos

* **Iframes:** conteúdo interno não é editável; cross-origin não é inspecionável.
* **Shadow DOM:** só shadow roots abertos; fechado seleciona o host; utilitários globais podem não alcançar o interior.
* **Estilos gerados** (CSS-in-JS, CSS Modules, scoped) não têm nome-fonte estável: a localização depende de `fileName`/`componentStack` ou de `Grep` e deve ser confirmada.
* **Props e `children` do Fiber** são higienizados (valores de runtime, não código-fonte).
* **Server Components** costumam vir sem `fileName`; **builds de produção** perdem Fiber/source maps (o payload fica mais pobre).
* **Guard de produção:** o canvas só monta em hosts de desenvolvimento (`localhost`, `127/8`, `::1`, `*.localhost`, `*.local`, IPs privados, `file:`) ou com `data-ajeito-allow-host` na tag; fora disso fica inerte com um `console.warn`.
* **Estado dinâmico** (modais abertos, hover forçado, dados vindos de API) reflete o momento da captura: não grave como estado inicial.
* O canvas não vê código que não gera DOM (media queries não ativas, `@container`, estados não forçados): confirme no arquivo.
