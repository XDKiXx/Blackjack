
# 🃏 Blackjack Royal

![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)
![Status](https://img.shields.io/badge/status-stable-success.svg)

> A premium, casino-grade Blackjack web application featuring a "Dark Luxury" aesthetic, multiple game variants, and a robust object-oriented game engine.

---

## 📖 Table of Contents
- [Features](#-features)
- [Game Variants](#-game-variants)
- [Installation](#-installation)
- [Usage](#-usage)
- [Project Architecture](#-project-architecture)
- [Contributing](#-contributing)
- [License](#-license)

---

## ✨ Features

- **Premium UI/UX**: Emerald felt gradients, glassmorphic controls, and 3D CSS card flip animations.
- **Advanced Gameplay**: 
  - **Side Bets**: Perfect Pairs (up to 30:1) and 21+3 poker hands.
  - **Strategic Options**: Split up to 4 hands, Double Down, Insurance, and Surrender.
- **Responsive Design**: Fully playable on desktop, tablet, and mobile devices.
- **Audio Experience**: Immersive sound effects for dealing, chips, and wins using the Web Audio API.

## 🎲 Game Variants

Blackjack Royal includes **7 unique game modes**, each with specific rule sets:

| Variant | Deck Config | Dealer Rules | Special Rules |
|---------|-------------|--------------|---------------|
| **Classic** | 6 Decks | Stands on Soft 17 | Standard rules |
| **Spanish 21** | 48 Cards (No 10s) | Hits Soft 17 | Player 21 always wins, Bonus payouts |
| **Pontoon** | 6 Decks | Hides both cards | "Pontoon" (BJ) pays 2:1, 5-Card Trick wins |
| **European** | 2 Decks | No hole card | Dealer checks for BJ after player turn |
| **Atlantic City** | 8 Decks | Stands on Soft 17 | Late Surrender allowed |
| **Vegas Strip** | 4 Decks | Stands on Soft 17 | Double on any 2 cards |
| **Double Exposure** | 6 Decks | Shows both cards | Dealer wins ties, BJ pays 1:1 |

---

## 🚀 Installation

This project is built with **Vanilla JavaScript (ES6 Modules)** and requires no build step.

### Prerequisites
- A modern web browser (Chrome, Firefox, Safari, Edge)
- [Node.js](https://nodejs.org/) (optional, for local server)

### Quick Start

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/blackjack-royal.git
   cd blackjack-royal
   ```

2. **Run a local server**
   You can use `npx` (comes with Node.js) to serve the files instantly:
   ```bash
   npx serve .
   ```
   *Alternatively, use Python:*
   ```bash
   python -m http.server 3000
   ```

3. **Play**
   Open your browser and navigate to:
   `http://localhost:3000`

---

## 🎮 Usage

### Controls
- **Click Chips**: Select bet amount ($1 - $500).
- **Deal**: Start the round.
- **Hit**: Request another card.
- **Stand**: End your turn.
- **Double**: Double wager, take exactly one card.
- **Split**: Split a pair into two separate hands.

### Side Bets
- **Perfect Pairs**: Pays on mixed pair (5:1), colored pair (10:1), or perfect pair (30:1).
- **21+3**: Pays based on poker hand formed by your first two cards + dealer's up card (Flush, Straight, Three of a Kind, etc.).

---

## 🏗️ Project Architecture

The codebase follows a strict **Object-Oriented** design pattern with a **Finite State Machine** controlling the game flow.

```
c:\VibeCode\Blackjack\
├── index.html              # Entry point
├── css/
│   ├── main.css            # Core theme & layout
│   ├── cards.css           # 3D transforms & animations
│   └── assets.css          # Procedural CSS card generation
└── js/
    ├── app.js              # Application bootstrapper
    ├── engine/             # Core Logic
    │   ├── GameEngine.js   # State Machine (Betting -> Dealing -> PlayerTurn...)
    │   ├── RuleSet.js      # Configuration factory for variants
    │   ├── Deck.js         # Deck management & Fisher-Yates shuffle
    │   ├── Hand.js         # Evaluation logic
    │   └── Player.js       # Bankroll & stats
    └── ui/
        └── UIManager.js    # DOM manipulation & Event handling
```

---

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the project
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## � License

Distributed under the MIT License. See `LICENSE` for more information.

---

<p align="center">
  Please issue a pull request to contribute to this project.
</p>
