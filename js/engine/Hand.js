/**
 * Hand Class - Represents a player's or dealer's hand
 * Handles dynamic Ace valuation and status tracking
 */
export class Hand {
    static STATUS = {
        ACTIVE: 'active',
        STAND: 'stand',
        BUST: 'bust',
        BLACKJACK: 'blackjack',
        SURRENDERED: 'surrendered',
        DOUBLED: 'doubled',
        SPLIT: 'split'
    };

    constructor() {
        this.cards = [];
        this.bet = 0;
        this.sideBets = {};
        this.status = Hand.STATUS.ACTIVE;
        this.isDoubled = false;
        this.isSplit = false;
        this.insuranceBet = 0;
    }

    /**
     * Add a card to the hand
     * @param {Card} card
     * @returns {Hand} this for chaining
     */
    addCard(card) {
        this.cards.push(card);
        return this;
    }

    /**
     * Calculate the total value of the hand
     * Dynamically handles Aces (11 or 1)
     * @returns {number}
     */
    getValue() {
        let total = 0;
        let aceCount = 0;

        // First pass: sum all values, counting Aces as 11
        for (const card of this.cards) {
            if (card.isFaceUp || this._countFaceDown) {
                if (card.isAce) {
                    aceCount++;
                    total += 11;
                } else {
                    total += card.value;
                }
            }
        }

        // Second pass: convert Aces from 11 to 1 if busting
        while (total > 21 && aceCount > 0) {
            total -= 10;
            aceCount--;
        }

        return total;
    }

    /**
     * Get the value including face-down cards (for dealer evaluation)
     * @returns {number}
     */
    getTrueValue() {
        this._countFaceDown = true;
        let total = 0;
        let aceCount = 0;

        for (const card of this.cards) {
            if (card.isAce) {
                aceCount++;
                total += 11;
            } else {
                total += card.value;
            }
        }

        while (total > 21 && aceCount > 0) {
            total -= 10;
            aceCount--;
        }

        this._countFaceDown = false;
        return total;
    }

    /**
     * Check if the hand is soft (contains Ace counted as 11)
     * @returns {boolean}
     */
    isSoft() {
        let total = 0;
        let hasAce = false;

        for (const card of this.cards) {
            if (card.isAce) {
                hasAce = true;
                total += 11;
            } else {
                total += card.value;
            }
        }

        // Soft if we have an Ace and it's being used as 11 (total <= 21)
        return hasAce && total <= 21;
    }

    /**
     * Check if the hand is a natural Blackjack (first two cards = 21)
     * @returns {boolean}
     */
    isBlackjack() {
        return this.cards.length === 2 && this.getTrueValue() === 21;
    }

    /**
     * Check if the hand is busted (over 21)
     * @returns {boolean}
     */
    isBust() {
        return this.getValue() > 21;
    }

    /**
     * Check if the first two cards form a pair
     * @returns {boolean}
     */
    isPair() {
        return this.cards.length === 2 &&
            this.cards[0].rank === this.cards[1].rank;
    }

    /**
     * Check if this is a pair of Aces
     * @returns {boolean}
     */
    isAcePair() {
        return this.isPair() && this.cards[0].isAce;
    }

    /**
     * Check if the cards are suited (for side bets)
     * @returns {boolean}
     */
    isSuited() {
        if (this.cards.length < 2) return false;
        const suit = this.cards[0].suit;
        return this.cards.every(c => c.suit === suit);
    }

    /**
     * Check if all cards are same color
     * @returns {boolean}
     */
    isSameColor() {
        if (this.cards.length < 2) return false;
        const color = this.cards[0].color;
        return this.cards.every(c => c.color === color);
    }

    /**
     * Get the number of cards
     * @returns {number}
     */
    get cardCount() {
        return this.cards.length;
    }

    /**
     * Check for Pontoon 5-Card Trick (5 cards without busting)
     * @returns {boolean}
     */
    isFiveCardTrick() {
        return this.cards.length >= 5 && this.getValue() <= 21;
    }

    /**
     * Check for Pontoon (Ace + 10-value card)
     * @returns {boolean}
     */
    isPontoon() {
        return this.isBlackjack();
    }

    /**
     * Check for Spanish 21 bonus: 6-7-8 combination
     * @returns {string|null} 'mixed', 'suited', 'spades', or null
     */
    is678() {
        if (this.cards.length < 3) return null;

        const ranks = this.cards.map(c => c.rank).sort();
        const has678 = ranks.includes('6') && ranks.includes('7') && ranks.includes('8');

        if (!has678) return null;

        const relevantCards = this.cards.filter(c => ['6', '7', '8'].includes(c.rank));
        if (relevantCards.length < 3) return null;

        const allSpades = relevantCards.every(c => c.suit === 'spades');
        const allSuited = relevantCards.every(c => c.suit === relevantCards[0].suit);

        if (allSpades) return 'spades';
        if (allSuited) return 'suited';
        return 'mixed';
    }

    /**
     * Check for Spanish 21 bonus: 7-7-7 combination
     * @returns {string|null} 'mixed', 'suited', 'spades', or null
     */
    is777() {
        const sevens = this.cards.filter(c => c.rank === '7');
        if (sevens.length < 3) return null;

        const allSpades = sevens.every(c => c.suit === 'spades');
        const allSuited = sevens.every(c => c.suit === sevens[0].suit);

        if (allSpades) return 'spades';
        if (allSuited) return 'suited';
        return 'mixed';
    }

    /**
     * Set the main bet
     * @param {number} amount
     * @returns {Hand}
     */
    setBet(amount) {
        this.bet = amount;
        return this;
    }

    /**
     * Double the bet
     * @returns {Hand}
     */
    doubleBet() {
        this.bet *= 2;
        this.isDoubled = true;
        this.status = Hand.STATUS.DOUBLED;
        return this;
    }

    /**
     * Set insurance bet
     * @param {number} amount
     */
    setInsurance(amount) {
        this.insuranceBet = amount;
    }

    /**
     * Add a side bet
     * @param {string} type - 'perfectPairs', '21+3', etc.
     * @param {number} amount
     */
    addSideBet(type, amount) {
        this.sideBets[type] = amount;
    }

    /**
     * Stand - player is done with this hand
     */
    stand() {
        if (this.status === Hand.STATUS.ACTIVE ||
            this.status === Hand.STATUS.DOUBLED) {
            this.status = Hand.STATUS.STAND;
        }
    }

    /**
     * Mark as surrendered
     */
    surrender() {
        this.status = Hand.STATUS.SURRENDERED;
    }

    /**
     * Mark as bust
     */
    bust() {
        this.status = Hand.STATUS.BUST;
    }

    /**
     * Mark as blackjack
     */
    markBlackjack() {
        this.status = Hand.STATUS.BLACKJACK;
    }

    /**
     * Check if the hand can still be acted upon
     * @returns {boolean}
     */
    isActive() {
        return this.status === Hand.STATUS.ACTIVE;
    }

    /**
     * Check if hand is complete (no more actions possible)
     * @returns {boolean}
     */
    isComplete() {
        return this.status !== Hand.STATUS.ACTIVE;
    }

    /**
     * Get visible cards only (for UI)
     * @returns {Card[]}
     */
    getVisibleCards() {
        return this.cards.filter(c => c.isFaceUp);
    }

    /**
     * Show all cards (flip face-down cards)
     */
    revealAll() {
        for (const card of this.cards) {
            card.isFaceUp = true;
        }
    }

    /**
     * Clear the hand
     */
    clear() {
        this.cards = [];
        this.bet = 0;
        this.sideBets = {};
        this.status = Hand.STATUS.ACTIVE;
        this.isDoubled = false;
        this.isSplit = false;
        this.insuranceBet = 0;
    }

    /**
     * Split the hand into two hands
     * @returns {Hand} The new split hand
     */
    split() {
        if (!this.isPair()) {
            throw new Error('Cannot split: hand is not a pair');
        }

        const newHand = new Hand();
        const card = this.cards.pop();
        newHand.addCard(card);
        newHand.setBet(this.bet);
        newHand.isSplit = true;
        this.isSplit = true;

        return newHand;
    }

    /**
     * String representation
     * @returns {string}
     */
    toString() {
        const cardsStr = this.cards.map(c => c.isFaceUp ? c.toString() : '??').join(' ');
        return `[${cardsStr}] = ${this.getValue()} (${this.status})`;
    }
}
