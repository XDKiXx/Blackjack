import { Card } from './Card.js';

/**
 * Deck Class - Represents a shoe of one or more decks
 * Supports standard 52-card and Spanish 48-card (no 10s) decks
 */
export class Deck {
    static DECK_TYPES = {
        STANDARD: 'standard',  // 52 cards
        SPANISH: 'spanish'     // 48 cards (no 10s)
    };

    /**
     * @param {number} numDecks - Number of decks in the shoe (1-8)
     * @param {string} deckType - 'standard' or 'spanish'
     * @param {number} penetration - Percentage of deck to deal before reshuffling (0.5-0.9)
     */
    constructor(numDecks = 6, deckType = Deck.DECK_TYPES.STANDARD, penetration = 0.75) {
        this.numDecks = Math.max(1, Math.min(8, numDecks));
        this.deckType = deckType;
        this.penetration = Math.max(0.5, Math.min(0.9, penetration));

        this.cards = [];
        this.dealtCards = [];
        this.cutCardPosition = 0;
        this.needsReshuffle = false;

        this.reset();
    }

    /**
     * Get the total number of cards in a fresh shoe
     * @returns {number}
     */
    get totalCards() {
        const cardsPerDeck = this.deckType === Deck.DECK_TYPES.SPANISH ? 48 : 52;
        return cardsPerDeck * this.numDecks;
    }

    /**
     * Get remaining cards in the shoe
     * @returns {number}
     */
    get remainingCards() {
        return this.cards.length;
    }

    /**
     * Get dealt cards count
     * @returns {number}
     */
    get dealtCount() {
        return this.dealtCards.length;
    }

    /**
     * Reset and rebuild the shoe with fresh cards
     */
    reset() {
        this.cards = [];
        this.dealtCards = [];
        this.needsReshuffle = false;

        // Build the shoe
        for (let d = 0; d < this.numDecks; d++) {
            for (const suit of Card.SUITS) {
                for (const rank of Card.RANKS) {
                    // Skip 10s for Spanish deck
                    if (this.deckType === Deck.DECK_TYPES.SPANISH && rank === '10') {
                        continue;
                    }
                    this.cards.push(new Card(suit, rank));
                }
            }
        }

        this.shuffle();
    }

    /**
     * Fisher-Yates (Knuth) Shuffle Algorithm
     * Cryptographically secure randomization
     */
    shuffle() {
        const array = this.cards;

        // Use crypto.getRandomValues for better randomness if available
        const getRandomInt = (max) => {
            if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
                const randomArray = new Uint32Array(1);
                crypto.getRandomValues(randomArray);
                return randomArray[0] % max;
            }
            return Math.floor(Math.random() * max);
        };

        // Fisher-Yates shuffle
        for (let i = array.length - 1; i > 0; i--) {
            const j = getRandomInt(i + 1);
            [array[i], array[j]] = [array[j], array[i]];
        }

        // Set the cut card position
        this.cutCardPosition = Math.floor(this.totalCards * this.penetration);
        this.needsReshuffle = false;

        // Return dealt cards to the deck and reshuffle
        this.dealtCards = [];
    }

    /**
     * Deal a card from the top of the shoe
     * @param {boolean} faceUp - Whether to deal the card face up
     * @returns {Card|null}
     */
    deal(faceUp = true) {
        if (this.cards.length === 0) {
            console.warn('Deck is empty, reshuffling...');
            this.reset();
        }

        const card = this.cards.pop();
        if (card) {
            card.isFaceUp = faceUp;
            this.dealtCards.push(card);

            // Check if we've passed the cut card
            if (this.dealtCards.length >= this.cutCardPosition) {
                this.needsReshuffle = true;
            }
        }

        return card;
    }

    /**
     * Deal multiple cards
     * @param {number} count - Number of cards to deal
     * @param {boolean} faceUp - Whether to deal cards face up
     * @returns {Card[]}
     */
    dealMultiple(count, faceUp = true) {
        const cards = [];
        for (let i = 0; i < count; i++) {
            const card = this.deal(faceUp);
            if (card) cards.push(card);
        }
        return cards;
    }

    /**
     * Peek at the top card without removing it
     * @returns {Card|null}
     */
    peek() {
        return this.cards.length > 0 ? this.cards[this.cards.length - 1] : null;
    }

    /**
     * Check if a reshuffle is needed (cut card reached)
     * @returns {boolean}
     */
    shouldReshuffle() {
        return this.needsReshuffle;
    }

    /**
     * Burn a card (deal to discard without using)
     * @returns {Card|null}
     */
    burn() {
        return this.deal(false);
    }

    /**
     * Get count of remaining cards by value (for card counting simulation)
     * @returns {Object}
     */
    getCardCount() {
        const count = {};
        for (const card of this.cards) {
            const val = card.value;
            count[val] = (count[val] || 0) + 1;
        }
        return count;
    }

    /**
     * Get the true count (running count / decks remaining)
     * Hi-Lo counting system
     * @returns {number}
     */
    getTrueCount() {
        let runningCount = 0;

        for (const card of this.dealtCards) {
            const val = card.value;
            if (val >= 2 && val <= 6) {
                runningCount += 1;  // Low cards
            } else if (val >= 10 || card.isAce) {
                runningCount -= 1;  // High cards
            }
            // 7, 8, 9 are neutral
        }

        const decksRemaining = this.remainingCards / 52;
        return decksRemaining > 0 ? runningCount / decksRemaining : 0;
    }

    /**
     * Get statistics about the shoe
     * @returns {Object}
     */
    getStats() {
        return {
            totalCards: this.totalCards,
            remainingCards: this.remainingCards,
            dealtCards: this.dealtCount,
            penetration: this.penetration,
            cutCardPosition: this.cutCardPosition,
            needsReshuffle: this.needsReshuffle,
            deckType: this.deckType,
            numDecks: this.numDecks
        };
    }

    /**
     * String representation
     * @returns {string}
     */
    toString() {
        return `Deck: ${this.remainingCards}/${this.totalCards} cards (${this.numDecks}x ${this.deckType})`;
    }
}
