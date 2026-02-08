import { Hand } from './Hand.js';

/**
 * Player Class - Represents a player with bankroll and hands
 */
export class Player {
    /**
     * @param {string} name
     * @param {number} bankroll - Starting chips
     */
    constructor(name = 'Player', bankroll = 1000) {
        this.name = name;
        this.bankroll = bankroll;
        this.initialBankroll = bankroll;
        this.hands = [new Hand()];
        this.currentHandIndex = 0;

        // Statistics
        this.stats = {
            handsPlayed: 0,
            handsWon: 0,
            handsLost: 0,
            handsPushed: 0,
            blackjacks: 0,
            busts: 0,
            biggestWin: 0,
            biggestLoss: 0,
            totalWagered: 0
        };

        // Session tracking
        this.sessionHistory = [];
    }

    /**
     * Get the current active hand
     * @returns {Hand}
     */
    get currentHand() {
        return this.hands[this.currentHandIndex];
    }

    /**
     * Get all hands
     * @returns {Hand[]}
     */
    get allHands() {
        return this.hands;
    }

    /**
     * Check if player has multiple hands (from splitting)
     * @returns {boolean}
     */
    get hasSplitHands() {
        return this.hands.length > 1;
    }

    /**
     * Place a bet on the current hand
     * @param {number} amount
     * @returns {boolean} Success
     */
    placeBet(amount) {
        if (amount > this.bankroll) {
            return false;
        }
        if (amount <= 0) {
            return false;
        }

        this.bankroll -= amount;
        this.currentHand.setBet(amount);
        this.stats.totalWagered += amount;
        return true;
    }

    /**
     * Place a side bet
     * @param {string} type - 'perfectPairs', '21+3', etc.
     * @param {number} amount
     * @returns {boolean}
     */
    placeSideBet(type, amount) {
        if (amount > this.bankroll) {
            return false;
        }

        this.bankroll -= amount;
        this.currentHand.addSideBet(type, amount);
        return true;
    }

    /**
     * Place insurance bet (half of original bet)
     * @returns {boolean}
     */
    placeInsurance() {
        const insuranceAmount = Math.floor(this.currentHand.bet / 2);
        if (insuranceAmount > this.bankroll) {
            return false;
        }

        this.bankroll -= insuranceAmount;
        this.currentHand.setInsurance(insuranceAmount);
        return true;
    }

    /**
     * Double down - double the bet and receive one card
     * @returns {boolean}
     */
    doubleDown() {
        const additionalBet = this.currentHand.bet;
        if (additionalBet > this.bankroll) {
            return false;
        }

        this.bankroll -= additionalBet;
        this.currentHand.doubleBet();
        this.stats.totalWagered += additionalBet;
        return true;
    }

    /**
     * Split the current hand
     * @returns {Hand|null} The new hand, or null if cannot split
     */
    splitHand() {
        if (!this.currentHand.isPair()) {
            return null;
        }

        const additionalBet = this.currentHand.bet;
        if (additionalBet > this.bankroll) {
            return null;
        }

        this.bankroll -= additionalBet;
        this.stats.totalWagered += additionalBet;

        const newHand = this.currentHand.split();
        this.hands.splice(this.currentHandIndex + 1, 0, newHand);

        return newHand;
    }

    /**
     * Move to the next hand (after split)
     * @returns {boolean} True if there was a next hand
     */
    nextHand() {
        if (this.currentHandIndex < this.hands.length - 1) {
            this.currentHandIndex++;
            return true;
        }
        return false;
    }

    /**
     * Win chips
     * @param {number} amount
     * @param {string} type - 'normal', 'blackjack', 'sidebet', etc.
     */
    win(amount, type = 'normal') {
        this.bankroll += amount;
        this.stats.handsWon++;

        const profit = amount - this.currentHand.bet;
        if (profit > this.stats.biggestWin) {
            this.stats.biggestWin = profit;
        }

        if (type === 'blackjack') {
            this.stats.blackjacks++;
        }

        this._recordSession('win', amount);
    }

    /**
     * Lose bet
     * @param {number} amount
     */
    lose(amount = 0) {
        this.stats.handsLost++;

        const loss = this.currentHand.bet;
        if (loss > this.stats.biggestLoss) {
            this.stats.biggestLoss = loss;
        }

        this._recordSession('lose', -this.currentHand.bet);
    }

    /**
     * Push (tie)
     * @param {number} amount - Bet amount returned
     */
    push(amount) {
        this.bankroll += amount;
        this.stats.handsPushed++;
        this._recordSession('push', 0);
    }

    /**
     * Surrender - get half the bet back
     */
    surrender() {
        const halfBet = Math.floor(this.currentHand.bet / 2);
        this.bankroll += halfBet;
        this.currentHand.surrender();
        this.stats.handsLost++;
        this._recordSession('surrender', -halfBet);
    }

    /**
     * Win insurance bet (2:1 payout)
     */
    winInsurance() {
        const payout = this.currentHand.insuranceBet * 3; // Original + 2:1
        this.bankroll += payout;
    }

    /**
     * Bust the current hand
     */
    bust() {
        this.currentHand.bust();
        this.stats.busts++;
        this.stats.handsLost++;
        this._recordSession('bust', -this.currentHand.bet);
    }

    /**
     * Record session history for graphing
     * @param {string} result
     * @param {number} amount
     */
    _recordSession(result, amount) {
        this.stats.handsPlayed++;
        this.sessionHistory.push({
            hand: this.stats.handsPlayed,
            result: result,
            amount: amount,
            bankroll: this.bankroll,
            timestamp: Date.now()
        });
    }

    /**
     * Start a new round
     */
    newRound() {
        this.hands = [new Hand()];
        this.currentHandIndex = 0;
    }

    /**
     * Reset to initial state
     */
    reset() {
        this.bankroll = this.initialBankroll;
        this.hands = [new Hand()];
        this.currentHandIndex = 0;
        this.stats = {
            handsPlayed: 0,
            handsWon: 0,
            handsLost: 0,
            handsPushed: 0,
            blackjacks: 0,
            busts: 0,
            biggestWin: 0,
            biggestLoss: 0,
            totalWagered: 0
        };
        this.sessionHistory = [];
    }

    /**
     * Check if player is broke
     * @returns {boolean}
     */
    isBroke() {
        return this.bankroll <= 0;
    }

    /**
     * Get win rate
     * @returns {number}
     */
    getWinRate() {
        if (this.stats.handsPlayed === 0) return 0;
        return (this.stats.handsWon / this.stats.handsPlayed * 100).toFixed(1);
    }

    /**
     * Get profit/loss
     * @returns {number}
     */
    getProfit() {
        return this.bankroll - this.initialBankroll;
    }

    /**
     * Set bankroll
     * @param {number} amount
     */
    setBankroll(amount) {
        this.bankroll = amount;
        this.initialBankroll = amount;
    }

    /**
     * Export stats for display
     * @returns {Object}
     */
    getStats() {
        return {
            ...this.stats,
            bankroll: this.bankroll,
            profit: this.getProfit(),
            winRate: this.getWinRate(),
            sessionHistory: this.sessionHistory
        };
    }

    /**
     * String representation
     * @returns {string}
     */
    toString() {
        return `${this.name}: $${this.bankroll} | Hands: ${this.hands.length}`;
    }
}
