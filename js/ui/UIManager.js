/**
 * UI Manager - Handles all DOM manipulation and UI updates
 * Uses Observer pattern via GameEngine events
 */
export class UIManager {
    constructor() {
        this.elements = {};
        this.animationQueue = [];
        this.isAnimating = false;

        this._cacheElements();
    }

    /**
     * Cache all DOM elements for performance
     */
    _cacheElements() {
        // Screens
        this.elements.lobbyScreen = document.getElementById('lobbyScreen');
        this.elements.gameScreen = document.getElementById('gameScreen');

        // Lobby
        this.elements.variantGrid = document.getElementById('variantGrid');
        this.elements.bankrollSlider = document.getElementById('bankrollSlider');
        this.elements.bankrollValue = document.getElementById('bankrollValue');
        this.elements.minBetSlider = document.getElementById('minBetSlider');
        this.elements.minBetValue = document.getElementById('minBetValue');
        this.elements.soundToggle = document.getElementById('soundToggle');
        this.elements.btnPlay = document.getElementById('btnPlay');

        // Game Info
        this.elements.variantBadge = document.getElementById('variantBadge');
        this.elements.bankrollDisplay = document.getElementById('bankrollDisplay');

        // Top Actions
        this.elements.btnSound = document.getElementById('btnSound');
        this.elements.btnStats = document.getElementById('btnStats');
        this.elements.btnHelp = document.getElementById('btnHelp');
        this.elements.btnMenu = document.getElementById('btnMenu');

        // Table Areas
        this.elements.dealerHand = document.getElementById('dealerHand');
        this.elements.dealerValue = document.getElementById('dealerValue');
        this.elements.playerHandsContainer = document.getElementById('playerHandsContainer');
        this.elements.bettingArea = document.getElementById('bettingArea');
        this.elements.betCircle = document.getElementById('betCircle');
        this.elements.currentBet = document.getElementById('currentBet');
        this.elements.sideBetsArea = document.getElementById('sideBetsArea');

        // Controls
        this.elements.chipTray = document.getElementById('chipTray');
        this.elements.betControls = document.getElementById('betControls');
        this.elements.actionButtons = document.getElementById('actionButtons');
        this.elements.nextRoundControls = document.getElementById('nextRoundControls');

        // Bet Controls
        this.elements.btnClear = document.getElementById('btnClear');
        this.elements.btnRebet = document.getElementById('btnRebet');
        this.elements.btnDeal = document.getElementById('btnDeal');

        // Action Buttons
        this.elements.btnHit = document.getElementById('btnHit');
        this.elements.btnStand = document.getElementById('btnStand');
        this.elements.btnDouble = document.getElementById('btnDouble');
        this.elements.btnSplit = document.getElementById('btnSplit');
        this.elements.btnSurrender = document.getElementById('btnSurrender');
        this.elements.btnNewRound = document.getElementById('btnNewRound');

        // Message Overlay
        this.elements.messageOverlay = document.getElementById('messageOverlay');
        this.elements.messageText = document.getElementById('messageText');

        // Modals
        this.elements.insuranceModal = document.getElementById('insuranceModal');
        this.elements.statsModal = document.getElementById('statsModal');
        this.elements.helpModal = document.getElementById('helpModal');
        this.elements.gameOverModal = document.getElementById('gameOverModal');

        // Insurance Modal Buttons
        this.elements.btnNoInsurance = document.getElementById('btnNoInsurance');
        this.elements.btnTakeInsurance = document.getElementById('btnTakeInsurance');

        // Stats Modal
        this.elements.statsContent = document.getElementById('statsContent');
        this.elements.btnCloseStats = document.getElementById('btnCloseStats');

        // Help Modal
        this.elements.btnCloseHelp = document.getElementById('btnCloseHelp');

        // Game Over Modal
        this.elements.gameOverMessage = document.getElementById('gameOverMessage');
        this.elements.btnPlayAgain = document.getElementById('btnPlayAgain');

        // Chips
        this.elements.chips = document.querySelectorAll('.chip');

        // Side Bets
        this.elements.perfectPairsBet = document.getElementById('perfectPairsBet');
        this.elements.twentyOnePlusBet = document.getElementById('twentyOnePlusBet');
    }

    /**
     * Switch between screens
     * @param {string} screen - 'lobby' or 'game'
     */
    showScreen(screen) {
        this.elements.lobbyScreen.classList.remove('active');
        this.elements.gameScreen.classList.remove('active');

        if (screen === 'lobby') {
            this.elements.lobbyScreen.classList.add('active');
        } else {
            this.elements.gameScreen.classList.add('active');
        }
    }

    /**
     * Render variant selection cards in lobby
     * @param {Object[]} variants
     * @param {string} selected
     */
    renderVariants(variants, selected = 'classic') {
        this.elements.variantGrid.innerHTML = '';

        for (const variant of variants) {
            const card = document.createElement('div');
            card.className = `variant-card ${variant.variant === selected ? 'selected' : ''}`;
            card.dataset.variant = variant.variant;

            const rulesHtml = variant.specialRules.map(r =>
                `<span class="variant-rule">${r}</span>`
            ).join('');

            card.innerHTML = `
                <h3 class="variant-name">${variant.name}</h3>
                <p class="variant-description">${variant.description}</p>
                <div class="variant-rules">${rulesHtml}</div>
            `;

            this.elements.variantGrid.appendChild(card);
        }
    }

    /**
     * Update variant badge in game
     * @param {string} name
     */
    updateVariantBadge(name) {
        this.elements.variantBadge.textContent = name;
    }

    /**
     * Update bankroll display
     * @param {number} amount
     * @param {boolean} animate
     */
    updateBankroll(amount, animate = true) {
        const display = this.elements.bankrollDisplay;
        const formatted = `$${amount.toLocaleString()}`;

        if (animate) {
            display.style.transform = 'scale(1.2)';
            display.style.color = amount > 0 ? 'var(--color-gold)' : 'var(--color-danger)';

            setTimeout(() => {
                display.style.transform = 'scale(1)';
            }, 200);
        }

        display.textContent = formatted;
    }

    /**
     * Update current bet display
     * @param {number} amount
     */
    updateBet(amount) {
        this.elements.currentBet.textContent = amount > 0 ? `$${amount}` : '$0';
        this.elements.betCircle.classList.toggle('has-bet', amount > 0);
        this.elements.btnDeal.disabled = amount === 0;
    }

    /**
     * Create a card element
     * @param {Object} card
     * @param {boolean} animate
     * @returns {HTMLElement}
     */
    createCardElement(card, animate = true) {
        const cardDiv = document.createElement('div');
        cardDiv.className = `card card-${card.suit}`;
        if (animate) cardDiv.classList.add('dealing');
        if (card.isFaceUp) cardDiv.classList.add('face-up');

        const suitSymbol = {
            hearts: '♥',
            diamonds: '♦',
            clubs: '♣',
            spades: '♠'
        }[card.suit];

        cardDiv.innerHTML = `
            <div class="card-inner">
                <div class="card-face card-front">
                    <div class="card-corner top-left">
                        <span class="card-rank">${card.rank}</span>
                        <span class="card-suit">${suitSymbol}</span>
                    </div>
                    <div class="card-center">${suitSymbol}</div>
                    <div class="card-corner bottom-right">
                        <span class="card-rank">${card.rank}</span>
                        <span class="card-suit">${suitSymbol}</span>
                    </div>
                </div>
                <div class="card-face card-back"></div>
            </div>
        `;

        return cardDiv;
    }

    /**
     * Add a card to a hand
     * @param {string} target - 'dealer' or 'player'
     * @param {Object} card
     * @param {number} handIndex
     */
    addCard(target, card, handIndex = 0) {
        const container = target === 'dealer'
            ? this.elements.dealerHand
            : document.getElementById(`playerHand${handIndex}`);

        if (!container) return;

        const cardEl = this.createCardElement(card, true);
        container.appendChild(cardEl);

        // Remove animation class after animation completes
        setTimeout(() => {
            cardEl.classList.remove('dealing');
        }, 500);
    }

    /**
     * Flip a card (reveal face-down card)
     * @param {string} target
     * @param {number} cardIndex
     */
    flipCard(target, cardIndex = 1) {
        const container = target === 'dealer'
            ? this.elements.dealerHand
            : document.getElementById('playerHand0');

        const card = container.children[cardIndex];
        if (card) {
            card.classList.add('face-up');
        }
    }

    /**
     * Update hand value display
     * @param {string} target - 'dealer' or 'player'
     * @param {number|string} value
     * @param {number} handIndex
     * @param {string} status
     */
    updateHandValue(target, value, handIndex = 0, status = '') {
        let display;

        if (target === 'dealer') {
            display = this.elements.dealerValue;
        } else {
            display = document.getElementById(`playerValue${handIndex}`);
        }

        if (!display) return;

        display.textContent = value;
        display.className = 'hand-value';

        if (status === 'blackjack') {
            display.classList.add('blackjack');
            display.textContent = 'BLACKJACK!';
        } else if (status === 'bust') {
            display.classList.add('bust');
            display.textContent = 'BUST';
        }
    }

    /**
     * Update player hand bet display
     * @param {number} handIndex
     * @param {number} bet
     */
    updateHandBet(handIndex, bet) {
        const betDisplay = document.getElementById(`playerBet${handIndex}`);
        if (betDisplay) {
            betDisplay.textContent = bet > 0 ? `$${bet}` : '';
        }
    }

    /**
     * Create a new split hand container
     * @param {number} handIndex
     * @returns {HTMLElement}
     */
    createSplitHand(handIndex) {
        const wrapper = document.createElement('div');
        wrapper.className = 'player-hand-wrapper';
        wrapper.id = `playerHandWrapper${handIndex}`;

        wrapper.innerHTML = `
            <div class="player-hand" id="playerHand${handIndex}"></div>
            <div class="hand-info">
                <span class="hand-value" id="playerValue${handIndex}">-</span>
                <span class="hand-bet" id="playerBet${handIndex}"></span>
            </div>
        `;

        this.elements.playerHandsContainer.appendChild(wrapper);
        return wrapper;
    }

    /**
     * Set active hand (for splits)
     * @param {number} handIndex
     */
    setActiveHand(handIndex) {
        document.querySelectorAll('.player-hand-wrapper').forEach((el, i) => {
            el.classList.toggle('active', i === handIndex);
        });
    }

    /**
     * Show/hide betting controls
     * @param {boolean} show
     */
    showBettingControls(show) {
        this.elements.chipTray.style.display = show ? 'flex' : 'none';
        this.elements.betControls.style.display = show ? 'flex' : 'none';
        this.elements.sideBetsArea.style.display = show ? 'flex' : 'none';
    }

    /**
     * Show/hide action buttons
     * @param {boolean} show
     * @param {string[]} availableActions
     */
    showActionButtons(show, availableActions = []) {
        this.elements.actionButtons.style.display = show ? 'flex' : 'none';

        if (show) {
            this.elements.btnHit.disabled = !availableActions.includes('hit');
            this.elements.btnStand.disabled = !availableActions.includes('stand');
            this.elements.btnDouble.disabled = !availableActions.includes('double');
            this.elements.btnSplit.disabled = !availableActions.includes('split');
            this.elements.btnSurrender.disabled = !availableActions.includes('surrender');
        }
    }

    /**
     * Show/hide next round controls
     * @param {boolean} show
     */
    showNextRoundControls(show) {
        this.elements.nextRoundControls.style.display = show ? 'flex' : 'none';
    }

    /**
     * Update chip availability based on bankroll
     * @param {number} bankroll
     */
    updateChipAvailability(bankroll) {
        this.elements.chips.forEach(chip => {
            const value = parseInt(chip.dataset.value);
            chip.classList.toggle('disabled', value > bankroll);
        });
    }

    /**
     * Clear the table (cards and values)
     */
    clearTable() {
        this.elements.dealerHand.innerHTML = '';
        this.elements.dealerValue.textContent = '-';
        this.elements.dealerValue.className = 'dealer-value';

        // Reset player hands
        this.elements.playerHandsContainer.innerHTML = `
            <div class="player-hand-wrapper active" id="playerHandWrapper0">
                <div class="player-hand" id="playerHand0"></div>
                <div class="hand-info">
                    <span class="hand-value" id="playerValue0">-</span>
                    <span class="hand-bet" id="playerBet0"></span>
                </div>
            </div>
        `;
    }

    /**
     * Show a message overlay
     * @param {string} text
     * @param {string} type - 'win', 'lose', 'push', 'blackjack'
     * @param {number} duration
     */
    showMessage(text, type = '', duration = 2000) {
        this.elements.messageText.textContent = text;
        this.elements.messageText.className = `message-text ${type}`;
        this.elements.messageOverlay.classList.add('visible');

        setTimeout(() => {
            this.elements.messageOverlay.classList.remove('visible');
        }, duration);
    }

    /**
     * Show insurance modal
     */
    showInsuranceModal() {
        this.elements.insuranceModal.classList.add('visible');
    }

    /**
     * Hide insurance modal
     */
    hideInsuranceModal() {
        this.elements.insuranceModal.classList.remove('visible');
    }

    /**
     * Show stats modal
     * @param {Object} stats
     */
    showStatsModal(stats) {
        this.elements.statsContent.innerHTML = `
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; text-align: left;">
                <div>
                    <div style="color: var(--color-gray-400); font-size: 0.75rem;">Hands Played</div>
                    <div style="font-size: 1.5rem; color: var(--color-gold);">${stats.handsPlayed}</div>
                </div>
                <div>
                    <div style="color: var(--color-gray-400); font-size: 0.75rem;">Win Rate</div>
                    <div style="font-size: 1.5rem; color: var(--color-gold);">${stats.winRate}%</div>
                </div>
                <div>
                    <div style="color: var(--color-gray-400); font-size: 0.75rem;">Blackjacks</div>
                    <div style="font-size: 1.5rem; color: var(--color-gold);">${stats.blackjacks}</div>
                </div>
                <div>
                    <div style="color: var(--color-gray-400); font-size: 0.75rem;">Profit/Loss</div>
                    <div style="font-size: 1.5rem; color: ${stats.profit >= 0 ? 'var(--color-success)' : 'var(--color-danger)'};">
                        ${stats.profit >= 0 ? '+' : ''}$${stats.profit.toLocaleString()}
                    </div>
                </div>
                <div>
                    <div style="color: var(--color-gray-400); font-size: 0.75rem;">Biggest Win</div>
                    <div style="font-size: 1.5rem; color: var(--color-success);">+$${stats.biggestWin}</div>
                </div>
                <div>
                    <div style="color: var(--color-gray-400); font-size: 0.75rem;">Total Wagered</div>
                    <div style="font-size: 1.5rem; color: var(--color-gray-300);">$${stats.totalWagered.toLocaleString()}</div>
                </div>
            </div>
        `;
        this.elements.statsModal.classList.add('visible');
    }

    /**
     * Hide stats modal
     */
    hideStatsModal() {
        this.elements.statsModal.classList.remove('visible');
    }

    /**
     * Show help modal
     */
    showHelpModal() {
        this.elements.helpModal.classList.add('visible');
    }

    /**
     * Hide help modal
     */
    hideHelpModal() {
        this.elements.helpModal.classList.remove('visible');
    }

    /**
     * Show game over modal
     * @param {string} message
     */
    showGameOverModal(message) {
        this.elements.gameOverMessage.textContent = message;
        this.elements.gameOverModal.classList.add('visible');
    }

    /**
     * Hide game over modal
     */
    hideGameOverModal() {
        this.elements.gameOverModal.classList.remove('visible');
    }

    /**
     * Update sound button state
     * @param {boolean} enabled
     */
    updateSoundButton(enabled) {
        this.elements.btnSound.textContent = enabled ? '🔊' : '🔇';
    }

    /**
     * Highlight side bet result
     * @param {string} type - 'perfectPairs' or '21+3'
     * @param {boolean} win
     */
    highlightSideBet(type, win) {
        const el = type === 'perfectPairs'
            ? this.elements.perfectPairsBet
            : this.elements.twentyOnePlusBet;

        if (el) {
            el.style.borderColor = win ? 'var(--color-success)' : 'var(--color-danger)';
            el.style.background = win
                ? 'rgba(16, 185, 129, 0.2)'
                : 'rgba(239, 68, 68, 0.2)';

            setTimeout(() => {
                el.style.borderColor = '';
                el.style.background = '';
            }, 2000);
        }
    }
}
