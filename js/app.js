/**
 * Blackjack Royal - Main Application
 * Premium Casino-Grade Blackjack Experience
 */

import { GameEngine } from './engine/GameEngine.js';
import { RuleSet } from './engine/RuleSet.js';
import { UIManager } from './ui/UIManager.js';
import { SoundManager } from './features/SoundManager.js';

class BlackjackApp {
    constructor() {
        this.game = null;
        this.ui = new UIManager();
        this.sound = new SoundManager();

        this.selectedVariant = 'classic';
        this.startingBankroll = 1000;
        this.minBet = 5;
        this.currentBet = 0;
        this.lastBet = 0;
        this.sideBets = {
            perfectPairs: 0,
            '21+3': 0
        };

        this._init();
    }

    /**
     * Initialize the application
     */
    _init() {
        // Render variant options
        const variants = RuleSet.getAllVariants();
        this.ui.renderVariants(variants, this.selectedVariant);

        // Set up event listeners
        this._setupLobbyEvents();
        this._setupGameEvents();
        this._setupModalEvents();

        // Initialize settings from sliders
        this._updateSettingsDisplay();
    }

    /**
     * Set up lobby screen event listeners
     */
    _setupLobbyEvents() {
        // Variant selection
        this.ui.elements.variantGrid.addEventListener('click', (e) => {
            const card = e.target.closest('.variant-card');
            if (card) {
                this.selectedVariant = card.dataset.variant;
                document.querySelectorAll('.variant-card').forEach(c => c.classList.remove('selected'));
                card.classList.add('selected');
                this.sound.play('click');
            }
        });

        // Bankroll slider
        this.ui.elements.bankrollSlider.addEventListener('input', (e) => {
            this.startingBankroll = parseInt(e.target.value);
            this._updateSettingsDisplay();
        });

        // Min bet slider
        this.ui.elements.minBetSlider.addEventListener('input', (e) => {
            this.minBet = parseInt(e.target.value);
            this._updateSettingsDisplay();
        });

        // Sound toggle
        this.ui.elements.soundToggle.addEventListener('change', (e) => {
            if (e.target.checked) {
                this.sound.enable();
            } else {
                this.sound.disable();
            }
            this.ui.updateSoundButton(this.sound.isEnabled());
        });

        // Play button
        this.ui.elements.btnPlay.addEventListener('click', () => {
            this.sound.play('click');
            this._startGame();
        });
    }

    /**
     * Set up game screen event listeners
     */
    _setupGameEvents() {
        // Chip tray
        this.ui.elements.chips.forEach(chip => {
            chip.addEventListener('click', (e) => {
                if (chip.classList.contains('disabled')) return;
                const value = parseInt(chip.dataset.value);
                this._addToBet(value);
            });
        });

        // Bet controls
        this.ui.elements.btnClear.addEventListener('click', () => {
            this.sound.play('chipPlace');
            this._clearBet();
        });

        this.ui.elements.btnRebet.addEventListener('click', () => {
            this.sound.play('chipStack');
            this._rebet();
        });

        this.ui.elements.btnDeal.addEventListener('click', () => {
            this.sound.play('click');
            this._deal();
        });

        // Action buttons
        this.ui.elements.btnHit.addEventListener('click', () => {
            this.sound.play('click');
            this.game.playerAction('hit');
        });

        this.ui.elements.btnStand.addEventListener('click', () => {
            this.sound.play('click');
            this.game.playerAction('stand');
        });

        this.ui.elements.btnDouble.addEventListener('click', () => {
            this.sound.play('click');
            this.game.playerAction('double');
        });

        this.ui.elements.btnSplit.addEventListener('click', () => {
            this.sound.play('click');
            this.game.playerAction('split');
        });

        this.ui.elements.btnSurrender.addEventListener('click', () => {
            this.sound.play('click');
            this.game.playerAction('surrender');
        });

        // New round button
        this.ui.elements.btnNewRound.addEventListener('click', () => {
            this.sound.play('click');
            this._newRound();
        });

        // Top bar actions
        this.ui.elements.btnSound.addEventListener('click', () => {
            const enabled = this.sound.toggle();
            this.ui.updateSoundButton(enabled);
        });

        this.ui.elements.btnStats.addEventListener('click', () => {
            if (this.game) {
                this.ui.showStatsModal(this.game.player.getStats());
            }
        });

        this.ui.elements.btnHelp.addEventListener('click', () => {
            this.ui.showHelpModal();
        });

        this.ui.elements.btnMenu.addEventListener('click', () => {
            this._backToMenu();
        });

        // Side bets
        this.ui.elements.perfectPairsBet?.addEventListener('click', () => {
            this._toggleSideBet('perfectPairs');
        });

        this.ui.elements.twentyOnePlusBet?.addEventListener('click', () => {
            this._toggleSideBet('21+3');
        });
    }

    /**
     * Set up modal event listeners
     */
    _setupModalEvents() {
        // Insurance modal
        this.ui.elements.btnNoInsurance.addEventListener('click', () => {
            this.ui.hideInsuranceModal();
            this.game.handleInsurance(false);
        });

        this.ui.elements.btnTakeInsurance.addEventListener('click', () => {
            this.ui.hideInsuranceModal();
            this.game.handleInsurance(true);
            this.sound.play('chipPlace');
        });

        // Stats modal
        this.ui.elements.btnCloseStats.addEventListener('click', () => {
            this.ui.hideStatsModal();
        });

        // Help modal
        this.ui.elements.btnCloseHelp.addEventListener('click', () => {
            this.ui.hideHelpModal();
        });

        // Game over modal
        this.ui.elements.btnPlayAgain.addEventListener('click', () => {
            this.ui.hideGameOverModal();
            this._backToMenu();
        });

        // Close modals on backdrop click
        document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
            backdrop.addEventListener('click', (e) => {
                if (e.target === backdrop) {
                    backdrop.classList.remove('visible');
                }
            });
        });
    }

    /**
     * Update settings display
     */
    _updateSettingsDisplay() {
        this.ui.elements.bankrollValue.textContent = `$${this.startingBankroll.toLocaleString()}`;
        this.ui.elements.minBetValue.textContent = `$${this.minBet}`;
    }

    /**
     * Start a new game with selected settings
     */
    _startGame() {
        // Create new game engine
        this.game = new GameEngine(this.selectedVariant, this.startingBankroll);
        this.game.setTableLimits(this.minBet, this.startingBankroll);

        // Subscribe to game events
        this._subscribeToGameEvents();

        // Switch to game screen
        this.ui.showScreen('game');
        this.ui.updateVariantBadge(this.game.rules.variantName);
        this.ui.updateBankroll(this.game.player.bankroll);
        this.ui.updateChipAvailability(this.game.player.bankroll);

        // Start first round
        this.game.startRound();
    }

    /**
     * Subscribe to game engine events
     */
    _subscribeToGameEvents() {
        this.game.on('roundStart', (data) => {
            this.currentBet = 0;
            this.ui.clearTable();
            this.ui.updateBet(0);
            this.ui.showBettingControls(true);
            this.ui.showActionButtons(false);
            this.ui.showNextRoundControls(false);
            this.ui.updateBankroll(data.bankroll);
            this.ui.updateChipAvailability(data.bankroll);
        });

        this.game.on('betPlaced', (data) => {
            this.ui.updateBankroll(data.bankroll);
            this.ui.updateChipAvailability(data.bankroll);
        });

        this.game.on('dealStart', () => {
            this.ui.showBettingControls(false);
            this.sound.play('shuffle');
        });

        this.game.on('cardDealt', (data) => {
            this.sound.play('cardDeal');
            this.ui.addCard(data.target, data.card, this.game.player.currentHandIndex);

            // Update value displays
            if (data.target === 'dealer') {
                const visibleValue = data.hand.cards
                    .filter(c => c.isFaceUp)
                    .reduce((sum, c) => sum + c.value, 0);
                this.ui.updateHandValue('dealer', data.hand.cards.some(c => !c.isFaceUp) ? `${visibleValue}` : data.hand.getValue());
            } else {
                this.ui.updateHandValue('player', data.hand.getValue(), this.game.player.currentHandIndex);
            }
        });

        this.game.on('playerTurn', (data) => {
            this.ui.showActionButtons(true, data.actions);
        });

        this.game.on('insuranceOffered', () => {
            this.ui.showInsuranceModal();
        });

        this.game.on('playerDouble', (data) => {
            this.sound.play('chipPlace');
            this.ui.updateBankroll(data.bankroll);
            this.ui.updateHandBet(this.game.player.currentHandIndex, data.bet);
        });

        this.game.on('playerSplit', (data) => {
            this.sound.play('chipStack');
            this.ui.createSplitHand(1);
            this.ui.updateBankroll(this.game.player.bankroll);
        });

        this.game.on('playerBust', (data) => {
            this.sound.play('bust');
            this.ui.updateHandValue('player', 'BUST', this.game.player.currentHandIndex, 'bust');
        });

        this.game.on('playerStand', (data) => {
            this.ui.showActionButtons(false);
        });

        this.game.on('playerBlackjack', (data) => {
            this.sound.play('blackjack');
            this.ui.updateHandValue('player', 'BLACKJACK!', 0, 'blackjack');
            this.ui.showMessage('BLACKJACK!', 'win', 2000);
        });

        this.game.on('dealerReveal', (data) => {
            this.sound.play('cardFlip');
            this.ui.flipCard('dealer', 1);
            this.ui.updateHandValue('dealer', data.hand.getValue());
        });

        this.game.on('dealerBlackjack', (data) => {
            this.ui.updateHandValue('dealer', 'BLACKJACK!');
            this.ui.showMessage('Dealer Blackjack!', 'lose', 2000);
        });

        this.game.on('dealerBust', (data) => {
            this.ui.updateHandValue('dealer', 'BUST');
            this.ui.showMessage('Dealer Busts!', 'win', 2000);
        });

        this.game.on('nextHand', (data) => {
            this.ui.setActiveHand(data.handIndex);
        });

        this.game.on('handResult', (data) => {
            const messages = {
                'win': 'You Win!',
                'lose': 'You Lose',
                'push': 'Push',
                'blackjack': 'Blackjack!',
                'bust': 'Bust!',
                'surrender': 'Surrendered'
            };

            if (data.result === 'win' || data.result === 'blackjack') {
                this.sound.play('win');
            } else if (data.result === 'lose' || data.result === 'bust') {
                this.sound.play('lose');
            } else if (data.result === 'push') {
                this.sound.play('push');
            }
        });

        this.game.on('roundEnd', (data) => {
            this.ui.showActionButtons(false);
            this.ui.updateBankroll(data.bankroll, true);

            // Determine overall result message
            if (data.results && data.results.length > 0) {
                const profit = data.results.reduce((sum, r) => sum + (r.profit || 0), 0);
                let message = '';
                let type = '';

                if (data.results[0].outcome === 'blackjack') {
                    message = 'BLACKJACK!';
                    type = 'blackjack';
                } else if (profit > 0) {
                    message = `+$${profit}`;
                    type = 'win';
                } else if (profit < 0) {
                    message = `-$${Math.abs(profit)}`;
                    type = 'lose';
                } else {
                    message = 'PUSH';
                    type = 'push';
                }

                this.ui.showMessage(message, type, 2500);
            }

            // Show next round button after delay
            setTimeout(() => {
                this.ui.showNextRoundControls(true);
            }, 2500);
        });

        this.game.on('sideBetWin', (data) => {
            this.sound.play('win');
            this.ui.highlightSideBet(data.type, true);
            this.ui.showMessage(`${data.type}: +$${data.payout}!`, 'win', 2000);
        });

        this.game.on('sideBetLose', (data) => {
            this.ui.highlightSideBet(data.type, false);
        });

        this.game.on('gameOver', (data) => {
            this.ui.showGameOverModal("You've run out of chips! Better luck next time.");
        });

        this.game.on('shuffle', () => {
            this.sound.play('shuffle');
        });

        this.game.on('error', (data) => {
            console.warn('Game error:', data.message);
        });
    }

    /**
     * Add to current bet
     * @param {number} amount
     */
    _addToBet(amount) {
        if (this.currentBet + amount > this.game.player.bankroll + this.currentBet) {
            return; // Can't afford
        }

        this.sound.play('chipPlace');
        this.currentBet += amount;
        this.ui.updateBet(this.currentBet);
        this.ui.updateChipAvailability(this.game.player.bankroll - this.currentBet);

        // Enable deal button if bet meets minimum
        this.ui.elements.btnDeal.disabled = this.currentBet < this.minBet;
    }

    /**
     * Clear current bet
     */
    _clearBet() {
        this.currentBet = 0;
        this.ui.updateBet(0);
        this.ui.updateChipAvailability(this.game.player.bankroll);
        this.ui.elements.btnDeal.disabled = true;
    }

    /**
     * Rebet last bet amount
     */
    _rebet() {
        if (this.lastBet > 0 && this.lastBet <= this.game.player.bankroll) {
            this.currentBet = this.lastBet;
            this.ui.updateBet(this.currentBet);
            this.ui.updateChipAvailability(this.game.player.bankroll - this.currentBet);
            this.ui.elements.btnDeal.disabled = this.currentBet < this.minBet;
        }
    }

    /**
     * Toggle a side bet
     * @param {string} type
     */
    _toggleSideBet(type) {
        // Simple toggle: add 5 or clear
        const el = type === 'perfectPairs'
            ? this.ui.elements.perfectPairsBet
            : this.ui.elements.twentyOnePlusBet;

        if (this.sideBets[type] > 0) {
            this.sideBets[type] = 0;
            el?.classList.remove('active');
        } else if (this.game.player.bankroll - this.currentBet >= 5) {
            this.sideBets[type] = 5;
            el?.classList.add('active');
            this.sound.play('chipPlace');
        }
    }

    /**
     * Deal cards
     */
    _deal() {
        this.lastBet = this.currentBet;

        // Place main bet
        this.game.placeBet(this.currentBet);
        this.ui.updateHandBet(0, this.currentBet);

        // Place side bets
        if (this.sideBets.perfectPairs > 0) {
            this.game.placeSideBet('perfectPairs', this.sideBets.perfectPairs);
        }
        if (this.sideBets['21+3'] > 0) {
            this.game.placeSideBet('21+3', this.sideBets['21+3']);
        }

        // Deal
        this.game.deal();
    }

    /**
     * Start a new round
     */
    _newRound() {
        // Reset side bets
        this.sideBets = { perfectPairs: 0, '21+3': 0 };
        this.ui.elements.perfectPairsBet?.classList.remove('active');
        this.ui.elements.twentyOnePlusBet?.classList.remove('active');

        this.game.startRound();
    }

    /**
     * Go back to lobby menu
     */
    _backToMenu() {
        this.game = null;
        this.currentBet = 0;
        this.ui.showScreen('lobby');
    }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.blackjackApp = new BlackjackApp();
});
