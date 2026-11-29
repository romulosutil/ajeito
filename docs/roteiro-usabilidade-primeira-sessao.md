# Primeira sessão no Ajeito

Use o mesmo fixture de `e2e/fixtures/index.html` nas duas versões. Compare a versão 1.22.5 com a 1.23.0. Abra cada sessão em um perfil limpo, no mesmo navegador, com a mesma resolução. Use um servidor Ajeito por sessão e simule a mesma falha depois de o agente receber o lote. Para participantes que avaliarem as duas versões, alterne a ordem e registre a ordem usada. Faça rodadas com ponteiro e rodadas só com teclado.

O moderador deixa a CLI em `wait` durante a tarefa de envio. Depois de receber o payload, roda `status --fail "Falha simulada"` na 1.22.5 e usa também `--attempt <attemptId>` na 1.23.0. Mantenha a mesma permissão de clipboard nas duas versões. O participante fica com acesso apenas ao navegador durante as tarefas.

## Instrução ao participante

Leia uma tarefa de cada vez. Dê a próxima quando a pessoa disser que terminou ou desistiu. Registre qualquer intervenção do moderador e o momento em que ocorreu.

1. Mude a cor de fundo do botão principal.
2. Mude o texto desse botão para “Começar agora”.
3. Mude a cor de fundo do segundo cartão e faça com que esse ajuste valha só para ele.
4. Confira o que será enviado e envie os ajustes para aplicação.
5. A aplicação falhou. Recupere seus ajustes de modo que possa tentar novamente.

Ao final, pergunte “De 1 a 7, quão difícil foi fazer isso?”, com 1 para muito fácil e 7 para muito difícil.

## Medições por sessão

| Métrica | Como registrar | Meta proposta |
| --- | --- | --- |
| Primeiro passo correto | Anotar a primeira ação e marcar se ela abre uma rota para selecionar o botão | Pelo menos 80% |
| Tempo até a primeira edição | Segundos desde a primeira tarefa até a cor mudar na prévia | Mediana de até 60 s |
| Conclusão sem ajuda | Marcar tarefa por tarefa. Na recuperação, verificar se a pessoa conseguiu voltar ao rascunho ou obter o lote para reenviar | Pelo menos 80% com as cinco tarefas concluídas |
| Erros de escopo | Contar escolhas incompatíveis com aplicar a mudança apenas no segundo cartão e verificar o escopo no payload recebido | Zero no envio |
| Dificuldade percebida | Registrar a nota de 1 a 7 após as tarefas | Mediana de até 3 |

Use o mesmo limite de tempo para cada tarefa nas duas versões. Compare taxas e medianas por dispositivo de entrada. Os testes automatizados verificam o comportamento do produto. As metas acima dependem de sessões com participantes e ainda não foram medidas.

## Ficha de registro

| Participante | Versão e ordem | Entrada e resolução | Primeira ação e acerto | Primeira edição (s) | Tarefas concluídas sem ajuda | Erros de escopo | Dificuldade (1–7) |
| --- | --- | --- | --- | --- | --- | --- | --- |
|  |  |  |  |  |  |  |  |

Anote o tempo de cada tarefa, as ações tentadas na recuperação e o momento de cada intervenção do moderador.
