# Segue o Fluxo

Jogo de cartas online em tempo real (party game) onde o objetivo não é dar a resposta "certa" — é **pensar igual à maioria** para não acumular peixes!

---

## Como jogar

1. **Crie ou entre em uma sala**: o anfitrião gera um código curto de 4 caracteres e compartilha com os amigos.
2. **Responda à carta da rodada**: todos os jogadores respondem simultaneamente à pergunta ou dilema exibido na mesa (com ou sem cronômetro).
3. **Agrupamento de respostas**: o sistema normaliza e agrupa respostas iguais automaticamente (ignorando acentos, pontuação e artigos), e o anfitrião pode mesclar respostas equivalentes ou separar jogadores manualmente antes de fechar a rodada.
4. **Pontuação (Peixes)**:
   - Quem respondeu igual à **maioria** (maior grupo com 2 ou mais jogadores) **segue o fluxo** e **não recebe peixes**.
   - Em caso de empate na liderança (com 2 ou mais pessoas por grupo), todos os grupos empatados se salvam.
   - Quem ficou fora da maioria — ou se todas as respostas forem únicas — **leva +1 peixe**.
5. **Vitória**: vence quem terminar a partida com **menos peixes**, seja ao atingir o limite de rodadas (`8`, `10` ou `15`) ou quando alguém alcançar o limite de peixes configurado.

---

## Baralhos disponíveis

O jogo conta com **600 cartas** divididas em 3 baralhos combináveis no lobby:

| Baralho | Cartas | Descrição |
| :--- | :---: | :--- |
| **Segue o Fluxo** | 200 | Cartas clássicas sobre cotidiano, relações, vergonhas e situações do dia a dia. |
| **Isso ou Aquilo?** | 200 | Dilemas binários rápidos que dividem a mesa. |
| **Segue o Fluxo 2 (+18)** | 200 | Cartas ousadas, caóticas e sem filtro para adultos. |

---

## Funcionalidades

- **Multiplayer online em tempo real** via Firebase (Cloud Firestore + Autenticação Anônima).
- **Modo Demo Local com bots**: funciona imediatamente sem precisar configurar o Firebase, ideal para testar ou jogar solo.
- **Agrupamento inteligente de respostas** com normalização de texto e controles manuais de mesclar/separar grupos.
- **Configuração flexível de sala**: escolha dos baralhos, condição de vitória (por rodadas ou limite de peixes) e cronômetro (`sem timer`, `30s`, `45s` ou `60s`).
- **Interface animada** com tema oceânico, tokens de peixe e celebração com confetes ao final da partida.

---

## Tecnologias utilizadas

- **Frontend**: [React 19](https://react.dev/), [TypeScript](https://www.typescriptlang.org/), [Vite 8](https://vite.dev/)
- **Estilização & Animações**: [Tailwind CSS v4](https://tailwindcss.com/), [Motion](https://motion.dev/), [Hugeicons](https://hugeicons.com/), [canvas-confetti](https://github.com/catdad/canvas-confetti)
- **Backend & Hospedagem**: [Firebase](https://firebase.google.com/) (Authentication anônima, Cloud Firestore com regras de segurança em `firestore.rules` e Firebase Hosting)
- **Linting**: [Oxlint](https://oxc.rs/)

---

## Como executar localmente

### Pré-requisitos

- [Node.js](https://nodejs.org/) (recomendado v20+)
- `npm`

### 1. Instale as dependências

```bash
npm install
```

### 2. Configure o ambiente (opcional)

- **Modo Demo Local (com bots)**: não precisa configurar nada — basta rodar o servidor de desenvolvimento.
- **Modo Multiplayer Online (Firebase)**:
  1. Crie um projeto no [Firebase Console](https://console.firebase.google.com/).
  2. Ative **Authentication → Login anônimo** e crie um banco **Cloud Firestore**.
  3. Copie `.env.example` para `.env.local` e preencha com as credenciais do seu Web App:

```bash
cp .env.example .env.local
```

```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

### 3. Inicie o servidor de desenvolvimento

```bash
npm run dev
```

---

## Scripts disponíveis

| Comando | Descrição |
| :--- | :--- |
| `npm run dev` | Inicia o servidor de desenvolvimento com Vite. |
| `npm run build` | Verifica os tipos com TypeScript (`tsc -b`) e gera o build de produção em `dist/`. |
| `npm run preview` | Pré-visualiza localmente o build de produção. |
| `npm run lint` | Executa a análise estática de código com Oxlint. |

---

## Deploy no Firebase

Com o [Firebase CLI](https://firebase.google.com/docs/cli) instalado e autenticado:

```bash
npm run build
firebase deploy
```

Isso publica o build da pasta `dist/` no **Firebase Hosting** e aplica as regras de segurança definidas em `firestore.rules`.

---

## Estrutura do projeto

```text
segue-fluxo/
├── public/                 # Arquivos estáticos públicos
├── src/
│   ├── components/         # Telas e componentes de UI (Home, Lobby, Mesa, FishToken, etc.)
│   ├── data/               # Baralhos e metadados das 600 cartas (decks.ts)
│   ├── hooks/              # Gerenciamento de estado da sala e sincronização (useGameRoom.ts)
│   ├── lib/                # Configuração do Firebase e motor de regras (gameEngine.ts)
│   ├── types/              # Tipos TypeScript do jogo e da sala
│   ├── App.tsx             # Componente raiz
│   └── main.tsx            # Ponto de entrada da aplicação
├── .env.example            # Modelo de variáveis de ambiente do Firebase
├── firebase.json           # Configuração de Firestore e Hosting
├── firestore.rules         # Regras de segurança do Cloud Firestore
└── package.json            # Dependências e scripts
```
