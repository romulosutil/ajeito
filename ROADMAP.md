# Roadmap do Ajeito

O canvas permite experimentar mudanças na aplicação em execução. As edições destinadas ao código passam pela revisão e pelos escopos de tela, componente e design system.

## 1. Layout e edição no canvas

- [x] **Dimensionamento por eixo (Hug, Fill e Fixed).** Escolher tamanho fixo, ajustar ao conteúdo ou preencher o espaço disponível, com largura e altura mínimas e máximas.
- [x] **Preenchimento em Flexbox.** Compartilhar apenas o espaço restante no eixo principal com `flex-grow` quando vários itens devem preencher o mesmo container.
- [x] **Flexbox.** Controlar quebra de linha ou coluna, distribuição do espaço no eixo principal e alinhamento dos itens no eixo transversal.
- [x] **Controles de Grid.** Editar linhas e colunas do container e definir a posição dos itens pelo HUD. O resize de itens por extensão de linha e coluna já existe.
- [x] **Edição direta de Grid.** Arrastar as divisões das faixas e mover itens entre células pelo canvas.
- [x] **Guias de régua.** Criar guias horizontais e verticais ajustáveis pelo mouse ou teclado e salvá-las por rota.
- [x] **Guias por container.** Adicionar grades de referência por container.
- [x] **Smart Selection.** Alinhar elementos da seleção e equalizar o espaço entre eles.
- [x] **Edição estrutural.** Inserir, duplicar e remover elementos, envolver uma seleção em um container e mover elementos entre containers. A reordenação entre irmãos já existe.
- [x] **Presets de tela.** Alternar a largura da aplicação entre presets de celular, tablet e desktop, com a indicação do breakpoint ativo.

## 2. Componentes e design system

- [x] **Variantes de componentes.** Selecionar visualmente opções como tamanho, variante e estado de uma instância e expor opções de conteúdo ou visibilidade suportadas pelo componente.
- [x] **Coleções e modos de variáveis.** Vincular propriedades a tokens do projeto, organizar suas coleções e alternar entre modos como claro e escuro.

Veja a [configuração das variantes e variáveis no projeto](reference/component-variants-and-variables.md).
