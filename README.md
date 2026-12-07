<div align="center">

<img src="./public/favicon.svg" alt="Segue o Fluxo" width="96" />

# Segue o Fluxo

**O party game online em tempo real onde o objetivo não é dar a resposta "certa" — é pensar igual à maioria.**

Responda dilemas, entre na mente dos seus amigos, siga o fluxo da mesa e faça de tudo para não acumular peixes!

<br />

[![React](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite_8-646CFF?style=for-the-badge&logo=vite&logoColor=FFD62E)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_v4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Firebase](https://img.shields.io/badge/Firebase-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)](https://firebase.google.com/)
[![PWA](https://img.shields.io/badge/PWA-5A0FC8?style=for-the-badge&logo=pwa&logoColor=white)](https://web.dev/progressive-web-apps/)

</div>

<br />

---

## ✨ Por que o Segue o Fluxo?

O **Segue o Fluxo** transforma qualquer encontro presencial ou chamada de vídeo em uma disputa rápida e caótica de sintonia. Sem cadastros demorados ou configurações complexas: crie uma sala, compartilhe o código de 4 caracteres e comece a jogar em segundos.

### 🚀 Destaques da Experiência

- **⚡ Entrada Sem Burocracia**: Crie ou entre em uma sala com código curto de 4 caracteres via autenticação anônima.
- **🃏 600 Cartas em 3 Baralhos**: Combine baralhos clássicos, dilemas binários e cartas `+18` diretamente no lobby.
- **🧠 Agrupamento Inteligente de Respostas**: Normalização automática (ignorando acentos, pontuação e artigos) com controles manuais para o anfitrião mesclar ou separar respostas equivalentes.
- **🐟 Pontuação por Peixes**: Quem segue a maioria se salva; quem foge do fluxo (ou quando todas as respostas são únicas) recebe `+1` peixe.
- **⏱️ Ritmo Sob Medida**: Configure a condição de vitória (por número de rodadas ou limite de peixes) e escolha o cronômetro (`sem timer`, `30s`, `45s` ou `60s`).
- **🤖 Modo Demo Local com Bots**: Jogue ou teste imediatamente sem precisar configurar o Firebase.
- **🌊 Visual Oceânico & PWA**: Interface animada com Motion, tokens de peixe, celebração com confetes e suporte a instalação como aplicativo (PWA).

---

## 🎯 Principais Recursos

<table>
  <tr>
    <td width="50%">
      <h3>🃏 Mecânica &amp; Baralhos</h3>
      <ul>
        <li><strong>Respostas Simultâneas</strong>: Todos respondem à carta da rodada ao mesmo tempo, sem spoilers.</li>
        <li><strong>Empate na Liderança</strong>: Quando dois ou mais grupos empatam na maioria (com 2+ jogadores), todos se salvam.</li>
        <li><strong>Curadoria do Anfitrião</strong>: Mescle sinônimos ou separe respostas antes de fechar a pontuação da rodada.</li>
        <li><strong>3 Baralhos Combináveis</strong>: Misture <em>Segue o Fluxo</em>, <em>Isso ou Aquilo?</em> e <em>Segue o Fluxo 2 (+18)</em>.</li>
      </ul>
    </td>
    <td width="50%">
      <h3>🤝 Multiplayer &amp; Experiência</h3>
      <ul>
        <li><strong>Tempo Real com Firestore</strong>: Estado da sala, votos e placar sincronizados instantaneamente.</li>
        <li><strong>Regras de Segurança Dedicadas</strong>: Proteção no Cloud Firestore via <code>firestore.rules</code>.</li>
        <li><strong>Modo Demo Instantâneo</strong>: Simule partidas completas com bots direto no navegador.</li>
        <li><strong>Instalável (PWA)</strong>: Banner de instalação e experiência fluida em dispositivos móveis e desktop.</li>
      </ul>
    </td>
  </tr>
</table>

---

## 🃏 Baralhos Disponíveis

O jogo conta com **600 cartas** divididas em 3 baralhos combináveis no lobby:

| Baralho | Cartas | Descrição |
| :--- | :---: | :--- |
| **Segue o Fluxo** | 200 | Cartas clássicas sobre cotidiano, relações, vergonhas e situações do dia a dia. |
| **Isso ou Aquilo?** | 200 | Dilemas binários rápidos que dividem a mesa. |
| **Segue o Fluxo 2 (+18)** | 200 | Cartas ousadas, caóticas e sem filtro para adultos. |

---

## 🎮 Como Jogar

1. **Crie ou entre em uma sala**: o anfitrião gera um código curto de 4 caracteres e compartilha com os amigos.
2. **Responda à carta da rodada**: todos os jogadores respondem simultaneamente à pergunta ou dilema exibido na mesa.
3. **Agrupamento de respostas**: o sistema agrupa respostas iguais automaticamente, e o anfitrião pode mesclar respostas equivalentes ou separar jogadores antes de encerrar a rodada.
4. **Pontuação (Peixes)**:
   - Quem respondeu igual à **maioria** (maior grupo com 2 ou mais jogadores) **segue o fluxo** e **não recebe peixes**.
   - Em caso de empate na liderança (2+ pessoas por grupo), todos os grupos empatados se salvam.
   - Quem ficou fora da maioria — ou se todas as respostas forem únicas — **leva +1 peixe**.
5. **Vitória**: vence quem terminar a partida com **menos peixes**, seja ao atingir o limite de rodadas (`8`, `10` ou `15`) ou quando alguém alcançar o limite de peixes configurado.

---

## 🚀 Como Executar

### Pré-requisitos
- [Node.js](https://nodejs.org/) (versão 20 ou superior)
- Gerenciador de pacotes `npm`

### Instalação

1. **Clone o repositório:**
   ```bash
   git clone https://github.com/ialexanderbrito/segue-fluxo.git
   cd segue-fluxo
   ```

2. **Instale as dependências:**
   ```bash
   npm install
   ```

3. **Inicie o ambiente de desenvolvimento:**
   ```bash
   npm run dev
   ```

Acesse [http://localhost:5173](http://localhost:5173) no seu navegador.

> ℹ️ *Por padrão, o projeto funciona em **Modo Demo Local com bots** sem nenhuma configuração. Para habilitar o **Multiplayer Online**, ative **Authentication (Login anônimo)** e **Cloud Firestore** no [Firebase Console](https://console.firebase.google.com/), copie `.env.example` para `.env.local` e preencha suas credenciais:*
>
> ```bash
> cp .env.example .env.local
> ```

### 📜 Scripts Disponíveis

| Comando | Descrição |
| :--- | :--- |
| `npm run dev` | Inicia o servidor de desenvolvimento com Vite. |
| `npm run build` | Verifica os tipos com TypeScript (`tsc -b`) e gera o build de produção em `dist/`. |
| `npm run preview` | Pré-visualiza localmente o build de produção. |
| `npm run lint` | Executa a análise estática de código com Oxlint. |

### ☁️ Deploy no Firebase

Com o [Firebase CLI](https://firebase.google.com/docs/cli) instalado e autenticado:

```bash
npm run build
firebase deploy
```

Isso publica o build da pasta `dist/` no **Firebase Hosting** e aplica as regras de segurança definidas em `firestore.rules`.

---

## 🛠️ Tecnologias Utilizadas

- **Interface & Componentes**: [React 19](https://react.dev/), [TypeScript](https://www.typescriptlang.org/), [Tailwind CSS v4](https://tailwindcss.com/)
- **Animações & Ícones**: [Motion](https://motion.dev/), [Hugeicons](https://hugeicons.com/), [canvas-confetti](https://github.com/catdad/canvas-confetti)
- **Tempo Real & Hospedagem**: [Firebase](https://firebase.google.com/) (Authentication anônima, Cloud Firestore e Firebase Hosting)
- **Build, PWA & Qualidade**: [Vite 8](https://vite.dev/), [vite-plugin-pwa](https://vite-pwa-org.netlify.app/) e [Oxlint](https://oxc.rs/)

---

<br />

<div align="center">
  <sub>Criado com dedicação para partidas rápidas, caóticas e divertidas em tempo real. 🐟</sub>
</div>
