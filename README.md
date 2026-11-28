# ZenTask

Single-Page Application (SPA) mobile-first em **Material 3 Expressive (M3E)** combinando um temporizador Pomodoro expressivo e uma lista de tarefas modular estilo Notion em fluxo vertical único, sem frameworks, sem build e pronta para GitHub Pages.

## Destaques

- **Design System Material 3 Expressive**: tema padrão **Roxo Escuro Expressivo** (`#13071D` / `#D5A6FF` / `#FF9EC7`) com alternância instantânea para o **Tema Claro Lavanda**, tipografia `Outfit` + `Inter` + `Material Symbols Rounded`, cards `24px`, bottom sheets `28px`, pílulas `9999px` e forma SVG ondulada (*scalloped*) que gira suavemente durante o foco.
- **Fluxo Vertical Único (sem abas inferiores)**:
  - **Top Bar minimalista**: leitura de pendências em voz alta, painel de resumo/configurações e alternância de tema.
  - **Hero Timer**: modos `Foco 25m`, `Pausa 5m`, `Longa 15m` e `Demo 10s`, anel de progresso, vínculo com tarefa ativa, badge de Wake Lock e **Modo Zen em tela cheia** com checklist interativo das subtarefas.
  - **Lista de Tarefas estilo Notion**: busca expansível, filter chips horizontais (`Todas`, `Pendentes`, `Estudos`, `Trabalho`, `Pessoal`, `Urgente`, `Concluídas`), contador de subtarefas e Pomodoros (`🍅`), botão Play rápido e Bottom Sheet de detalhes/edição com desfazer via Snackbar.
- **Persistência automática**: dados salvos em `localStorage` com 3 tarefas iniciais realistas carregadas apenas no primeiro acesso.

## 8 APIs Nativas do HTML5 Integradas (`js/apis.js`)

| API | Uso no ZenTask | Fallback / Tratamento |
| --- | --- | --- |
| **Screen Wake Lock API** | Mantém a tela ligada durante o Pomodoro e reativa no `visibilitychange` | Ignora graciosamente quando indisponível ou negado |
| **Fullscreen API** | Ativa o **Modo Zen** com timer gigante e checklist interativo | Exibe feedback via Snackbar M3 quando bloqueado |
| **Web Audio API** | Sintetiza 3 sons suaves (`AudioContext` + `OscillatorNode` + `GainNode`) sem estalos | Respeita preferência do usuário e verifica suporte |
| **SpeechSynthesis API** | Lê tarefas pendentes em `pt-BR` e anuncia fim de ciclos cancelando falas anteriores | Snackbar informativo se indisponível |
| **Vibration API** | Pulso `50ms` ao concluir tarefas/subtarefas e `[200, 100, 200]` ao fim do ciclo | Ativa somente se habilitada e suportada |
| **Web Share API** | Compartilha o relatório diário em Markdown | Ignora `AbortError` e faz fallback automático para Clipboard |
| **Clipboard API** | Copia tarefa formatada ou relatório diário com confirmação em Snackbar | Fallback clássico via `<textarea>` |
| **File API** | Importa backups `.json` (com validação de estrutura) e listas `.txt` via `file.text()` | Valida formato e informa erros via Snackbar |

## Estrutura de Arquivos

```text
.
├── index.html
├── README.md
├── css/
│   ├── tokens.css
│   └── styles.css
└── js/
    ├── store.js
    ├── apis.js
    ├── pomodoro.js
    ├── ui.js
    └── app.js
```
