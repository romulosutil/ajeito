# Variantes, coleções e modos de variáveis

## Expor as opções de um componente no HUD

Na raiz de cada instância, declare em `data-ajeito-props` as opções que o componente já oferece. Cada chave é o nome da prop ou a opção equivalente no código. Em JSX e templates, serialize o mesmo objeto como JSON. Use as definições de variantes que o componente já mantém para gerar as opções.

```html
<button
  data-size="md"
  data-variant="solid"
  data-state="idle"
  data-ajeito-props='{
    "size": {"label":"Tamanho", "type":"choice", "attribute":"data-size", "options":{"md":"Médio", "lg":"Grande"}},
    "variant": {"label":"Variante", "type":"choice", "attribute":"data-variant", "options":{"solid":"Sólido", "outline":"Contorno"}},
    "status": {"label":"Estado", "type":"choice", "attribute":"data-state", "options":{"idle":"Disponível", "pending":"Pendente"}},
    "disabled": {"label":"Desativado", "type":"boolean", "attribute":"disabled"},
    "label": {"label":"Rótulo", "type":"text", "slot":"label"},
    "showIcon": {"label":"Mostrar ícone", "type":"visibility", "slot":"icon"}
  }'>
  <span data-ajeito-slot="icon" aria-hidden="true">★</span>
  <span data-ajeito-slot="label">Salvar</span>
</button>
```

- `choice` escreve uma opção declarada em um atributo `data-*`. A opção **Padrão do componente** retira o atributo.
- `boolean` alterna a presença de um atributo `data-*` ou `disabled` nos elementos nativos que o aceitam.
- `text` edita o texto literal de um slot sem elementos filhos. `visibility` alterna o atributo `hidden` de um slot já renderizado. Se o CSS do slot define `display`, faça a regra de visibilidade respeitar `[hidden]`.

Em **Design → Variantes do componente**, selecione a instância e altere os controles. A prévia aplica os atributos e slots no DOM existente. Componentes que só materializam uma opção após renderizar novamente no framework precisam expor um atributo ou slot que produza a prévia. O rascunho pode ser desfeito, refeito, recarregado e enviado pela revisão.

## Vincular tokens e visualizar modos

Em **Design → Variáveis**, escolha a propriedade e uma variável CSS efetiva na seleção. A lista considera o valor resolvido no modo atual e a sintaxe que o navegador aceita para a propriedade. Selecione **Vincular** para usar `var(--nome)` na cascata do estado selecionado. **Remover vínculo** restaura o valor anterior à edição no canvas. Em seleção múltipla, a variável precisa estar disponível e ser compatível em todos os alvos.

O prefixo agrupa as variáveis em coleções. Para personalizar a organização, escolha uma variável, digite o destino e use **Mover variável**. Um destino vazio restaura a coleção padrão. A organização fica no navegador, por origem, e o nome CSS da variável continua o mesmo.

**Modo da página** aparece quando a página expõe modos pelos seletores simples `.light`, `.dark`, `:root`, `html` ou `body` com classe ou atributo de tema, ou por `@media (prefers-color-scheme: …)` em folhas acessíveis ao navegador. Os atributos aceitos são `data-theme`, `data-mode`, `data-color-scheme` e `data-bs-theme`. Um seletor como `:root[data-theme="alto-contraste"]` também disponibiliza esse modo. **Modo do projeto** devolve a página ao tema da aplicação. A troca é uma prévia da aba e usa as definições CSS que o projeto já possui.

```css
:root {
  --color-azul-600: #1d4ed8;
  --color-azul-300: #93c5fd;
  --color-acento: var(--color-azul-600);
}

:root[data-theme="dark"] {
  --color-acento: var(--color-azul-300);
}
```

## Aplicar no código

`componentPropsDiff` identifica a prop ou opção (`prop`), o tipo, os valores literais `before`/`after` e o atributo ou slot de prévia. Confirme a API e a origem dos valores no código. Em **Esta tela**, aplique a prop nos call-sites ou dados do escopo selecionado. Em **Componente**, ajuste a configuração ou o valor padrão da definição, mantendo overrides explícitos fora do escopo. Em **Design system**, aplique pela API do componente e atualize a documentação existente da opção. Para `choice`, `after: null` restaura o padrão. Para `text`, preserve os elementos irmãos e trate o valor como texto literal. Para `visibility` ou `boolean`, confirme a semântica da prop antes de aplicar o booleano.

Um `styleDiff` com `after: "var(--nome)"` e `tokenName: "--nome"` pede a referência à variável do projeto. Confira sua disponibilidade nos modos e na cascata do consumidor. Use a sintaxe da stack, seja uma declaração CSS, um alias existente ou uma utilitária Tailwind que preserve a referência. O modo de prévia não amplia o escopo do vínculo. Para um vínculo no estado padrão, mantenha o mesmo token resolvendo nos modos suportados. Valide o estado selecionado quando houver `stateTarget` e siga o escopo escolhido para a edição.
