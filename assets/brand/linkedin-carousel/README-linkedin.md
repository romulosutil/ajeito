# Guia de Publicação no LinkedIn — Ajeito (Carrossel + Vídeo)

## 1. Como publicar o Carrossel no LinkedIn (PDF)

O LinkedIn cria carrosséis nativos a partir do upload de **um arquivo PDF multipágina** (não de PNGs soltos). O arquivo já está pronto na proporção vertical ideal **4:5 (`1080×1350`)** para ocupar mais espaço no feed mobile e desktop sem cortes:

- **Arquivo pronto para subir:** `assets/brand/linkedin-carousel/ajeito-carrossel-linkedin.pdf` (7 lâminas)
- **Slides individuais (para revisão ou uso alternativo):** `01-capa.png` até `07-cta-instalacao.png`

### Passo a passo no LinkedIn
1. Clique em **Iniciar publicação** no seu feed do LinkedIn.
2. Na barra inferior do editor de post, clique no ícone **`+` (Mais)** → **Adicionar um documento**.
3. Selecione **`ajeito-carrossel-linkedin.pdf`**.
4. No campo **Título do documento** (aparece acima do carrossel no feed), coloque:  
   `Ajeito — Figma no Localhost (Como Funciona)`
5. Cole a legenda pronta abaixo e clique em **Publicar**.

---

## 2. Legenda pronta para o Post do Carrossel

> **Dica:** Os 2 primeiros parágrafos foram pensados para ficar acima da dobra (`...ver mais`) e gerar cliques no carrossel.

```text
Ajustar 8px de padding no navegador ainda faz você abrir o DevTools, adivinhar classe Tailwind e colar um prompt gigante no chat?

Criei o Ajeito — "Figma no Localhost."

Você literalmente diz "bora ajeitar" para o seu agente (Claude Code, Antigravity, Gemini CLI, Cursor ou Windsurf) e ele injeta um canvas visual direto no seu app em localhost:

→ Selecione e redimensione com 8 alças em Grid 8pt e réguas Figma (Alt)
→ Escolha o escopo em cascata: Só na Tela, Comp. Base ou DS + Docs
→ Corrija contraste WCAG 2.1 em 1 clique direto no Floating HUD
→ Clique em "Ajeitar Código" e o agente aplica o diff validado por AST no seu .tsx, .vue ou .html

Zero dependências de runtime. Sem extensão do Chrome. E com "fechar o ajeito" ele remove qualquer vestígio antes do commit.

Deslize o carrossel para ver o fluxo passo a passo →

Instale em 1 comando: npx ajeito install
Repositório: https://github.com/romulosutil/ajeito

#Frontend #DesignSystem #TailwindCSS #React #WebDev #UXEngineering #BuildInPublic
```

---

## 3. Como publicar o Vídeo Quadrado (`1:1`) no LinkedIn

Para publicação em vídeo nativo (formato quadrado `1080×1080` ideal para feed mobile e desktop):

- **Vídeo:** `brag-output-linkedin/brag.mp4` (`1080×1080`, `30fps`, `20s`, com capa já gravada no frame 0)
- **Capa personalizada (Thumbnail):** `brag-output-linkedin/brag.jpg`
- **Legenda sugerida:** `brag-output-linkedin/share-copy.txt`

### Passo a passo no LinkedIn
1. Clique em **Iniciar publicação** → ícone de **Vídeo**.
2. Selecione `brag-output-linkedin/brag.mp4`.
3. Em **Editar → Selecionar miniatura**, envie `brag-output-linkedin/brag.jpg` (ou mantenha o frame 0, que já contém a mesma capa).
4. Cole o texto de `brag-output-linkedin/share-copy.txt` e publique.
