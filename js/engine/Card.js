/**
 * Card Class - Represents a single playing card
 * Supports both standard 52-card and Spanish 48-card decks
 */
export class Card {
    static SUITS = ['hearts', 'diamonds', 'clubs', 'spades'];
    static RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
    static SUIT_SYMBOLS = {
        hearts: '♥',
        diamonds: '♦',
        clubs: '♣',
        spades: '♠'
    };
    static SUIT_COLORS = {
        hearts: 'red',
        diamonds: 'red',
        clubs: 'black',
        spades: 'black'
    };

    /**
     * @param {string} suit - hearts, diamonds, clubs, spades
     * @param {string} rank - A, 2-10, J, Q, K
     */
    constructor(suit, rank) {
        if (!Card.SUITS.includes(suit)) {
            throw new Error(`Invalid suit: ${suit}`);
        }
        if (!Card.RANKS.includes(rank)) {
            throw new Error(`Invalid rank: ${rank}`);
        }
        
        this.suit = suit;
        this.rank = rank;
        this.isFaceUp = false;
        this._id = `${rank}_${suit}`;
    }

    /**
     * Get the numeric value of the card for Blackjack
     * Aces return 11 by default (handled dynamically in Hand class)
     * @returns {number}
     */
    get value() {
        if (this.rank === 'A') return 11;
        if (['J', 'Q', 'K'].includes(this.rank)) return 10;
        return parseInt(this.rank);
    }

    /**
     * Check if this is a face card (J, Q, K)
     * @returns {boolean}
     */
    get isFaceCard() {
        return ['J', 'Q', 'K'].includes(this.rank);
    }

    /**
     * Check if this is an Ace
     * @returns {boolean}
     */
    get isAce() {
        return this.rank === 'A';
    }

    /**
     * Check if this is a Ten-value card (10, J, Q, K)
     * @returns {boolean}
     */
    get isTenValue() {
        return this.value === 10;
    }

    /**
     * Get the color of the card (red or black)
     * @returns {string}
     */
    get color() {
        return Card.SUIT_COLORS[this.suit];
    }

    /**
     * Get the suit symbol (♥, ♦, ♣, ♠)
     * @returns {string}
     */
    get suitSymbol() {
        return Card.SUIT_SYMBOLS[this.suit];
    }

    /**
     * Flip the card (toggle face up/down)
     * @returns {Card} this for chaining
     */
    flip() {
        this.isFaceUp = !this.isFaceUp;
        return this;
    }

    /**
     * Get the asset path for the card image
     * @returns {string}
     */
    getAssetPath() {
        if (!this.isFaceUp) {
            return 'assets/cards/back.png';
        }
        return `assets/cards/${this.rank.toLowerCase()}_${this.suit}.png`;
    }

    /**
     * Get CSS class for the card
     * @returns {string}
     */
    getCSSClass() {
        return `card card-${this.suit} ${this.isFaceUp ? 'face-up' : 'face-down'}`;
    }

    /**
     * String representation of the card
     * @returns {string}
     */
    toString() {
        return `${this.rank}${this.suitSymbol}`;
    }

    /**
     * Check if two cards are equal
     * @param {Card} other
     * @returns {boolean}
     */
    equals(other) {
        return other instanceof Card && 
               this.suit === other.suit && 
               this.rank === other.rank;
    }

    /**
     * Check if two cards form a pair (same rank)
     * @param {Card} other
     * @returns {boolean}
     */
    isPairWith(other) {
        return other instanceof Card && this.rank === other.rank;
    }

    /**
     * Check if two cards are suited (same suit)
     * @param {Card} other
     * @returns {boolean}
     */
    isSuitedWith(other) {
        return other instanceof Card && this.suit === other.suit;
    }

    /**
     * Check if two cards are same color
     * @param {Card} other
     * @returns {boolean}
     */
    isSameColorAs(other) {
        return other instanceof Card && this.color === other.color;
    }

    /**
     * Get numeric rank for comparison (Ace = 14 for poker, 1 or 11 for BJ)
     * Used for straight detection in 21+3 side bet
     * @returns {number}
     */
    getPokerRank() {
        const rankMap = {
            'A': 14, '2': 2, '3': 3, '4': 4, '5': 5,
            '6': 6, '7': 7, '8': 8, '9': 9, '10': 10,
            'J': 11, 'Q': 12, 'K': 13
        };
        return rankMap[this.rank];
    }

    /**
     * Clone this card
     * @returns {Card}
     */
    clone() {
        const card = new Card(this.suit, this.rank);
        card.isFaceUp = this.isFaceUp;
        return card;
    }
}
