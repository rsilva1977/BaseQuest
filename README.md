# BaseQuest — Aventura nos Sistemas de Numeração

Aplicação web educativa em formato de jogo para os alunos explorarem **sistemas de numeração (Decimal, Binário e Hexadecimal)** e praticarem **conversões entre todas as bases**.

Desenvolvida em **HTML5, CSS3 e JavaScript ES6 modular** (sem dependências externas nem passo de compilação), pronta para publicar diretamente no **GitHub Pages**.

---

## Funcionalidades

- **🎮 Campanha (6 Mundos Progressivos)**
  1. **Mundo 1 — Acender os Bits**: Decimal → Binário (4 bits) com interruptores táteis (`8, 4, 2, 1`).
  2. **Mundo 2 — Leitor de Sinais**: Binário → Decimal (4 a 6 bits).
  3. **Mundo 3 — Segredo dos Nibbles**: Binário ↔ Hexadecimal (4 bits, dígitos `0–9` e `A–F`).
  4. **Mundo 4 — Mestre do Byte**: Decimal ↔ Binário (8 bits, `0–255`).
  5. **Mundo 5 — Forja Hexadecimal**: Hexadecimal ↔ Decimal e Binário ↔ Hexadecimal (8 bits).
  6. **Mundo 6 — Poliglota das Bases**: Desafio final misto com todas as 6 direções de conversão.
  - Inclui sistema de estrelas (1–3⭐), vidas, combos, dicas pedagógicas, explicação passo a passo após cada resposta e **Modo Livre** para professores desbloquearem todos os mundos.

- **🔬 Laboratório Interativo (Tempo Real)**
  - Alternância entre **4 bits (0–15)** e **8 bits (0–255)**.
  - Interruptores binários agrupados visualmente em **nibbles (4 bits)** ligados diretamente aos dígitos hexadecimais.
  - Edição sincronizada em Decimal, Binário e Hexadecimal, decomposição em potências, operações rápidas (`+1`, `-1`, `×2`, `÷2`, `~ Inverter`, `Aleatório`), intensidade de cor RGB e carácter ASCII.

- **⚡ Contra-Relógio (Modo Arcade)**
  - 3 níveis de dificuldade (*Iniciante*, *Intermédio* e *Mestre*) com multiplicador de combo (`×1` a `×4`), bónus de `+3s` a cada 3 acertos seguidos e registo de recordes pessoais.

- **📖 Guia & Conversor Passo a Passo**
  - Introduz qualquer número (até `65535`) e consulta o método manual completo: divisões sucessivas, soma de potências ou agrupamento em nibbles.
  - Cartões-resumo teóricos e tabela interativa `0–15` (clicar numa linha abre esse número no Laboratório).

- **🏆 Conquistas, Som & Acessibilidade**
  - 9 medalhas desbloqueáveis, postos de experiência (XP) e progresso guardado localmente em `localStorage`.
  - Efeitos sonoros leves via Web Audio API (com botão de silenciar), tema escuro/claro, modal rápido da tabela `0–F` e teclado virtual para telemóveis e tablets.

---

## Como Executar Localmente

Como a aplicação usa módulos ES6 (`<script type="module">`), serve a pasta através de um servidor HTTP local (por exemplo, com Python ou Node):

```bash
python3 -m http.server 8000
```

Depois abre [http://localhost:8000](http://localhost:8000) no navegador.

### Executar os Testes Unitários

```bash
node --test tests/conversions.test.js
```

---

## Como Publicar no GitHub Pages

1. Inicializa o repositório Git e faz push para o GitHub:
   ```bash
   git init
   git add .
   git commit -m "Implementar jogo educativo BaseQuest"
   git branch -M main
   git remote add origin https://github.com/<teu-utilizador>/<nome-do-repo>.git
   git push -u origin main
   ```
2. No repositório do GitHub, abre **Settings → Pages**.
3. Em **Build and deployment → Source**:
   - Escolhe **GitHub Actions** (o ficheiro `.github/workflows/pages.yml` já está incluído e faz deploy automático em cada push para `main`); **ou**
   - Escolhe **Deploy from a branch**, seleciona a branch `main` e a pasta `/ (root)` e clica em **Save**.
4. Em poucos instantes o jogo ficará disponível em `https://<teu-utilizador>.github.io/<nome-do-repo>/`.
