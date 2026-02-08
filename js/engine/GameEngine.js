import { Deck } from './Deck.js';
import { Hand } from './Hand.js';
import { Player } from './Player.js';
import { RuleSet } from './RuleSet.js';

/**
 * EventEmitter - Simple event system for Observer pattern
 */
class EventEmitter {
    constructor() {
        this.listeners = {};
    }

    on(event, callback) {
        if (!this.listeners[event]) {
            this.listeners[event] = [];
        }
        this.listeners[event].push(callback);
        return () => this.off(event, callback);
    }

    off(event, callback) {
        if (!this.listeners[event]) return;
        this.listeners[event] = this.listeners[event].filter(cb => cb !== callback);
    }

    emit(event, data) {
        if (!this.listeners[event]) return;
        this.listeners[event].forEach(callback => callback(data));
    }
}

/**
 * GameEngine - Main game controller with Finite State Machine
 * Manages game flow, dealer AI, and win resolution
 */
export class GameEngine extends EventEmitter {
    static STATES = {
        LOBBY: 'lobby',
        BETTING: 'betting',
        DEALING: 'dealing',
        PLAYER_TURN: 'playerTurn',
        INSURANCE_OFFER: 'insuranceOffer',
        DEALER_TURN: 'dealerTurn',
        RESOLVING: 'resolving',
        CLEANUP: 'cleanup',
        GAME_OVER: 'gameOver'
    };

    static ACTIONS = {
        HIT: 'hit',
        STAND: 'stand',
        DOUBLE: 'double',
        SPLIT: 'split',
        SURRENDER: 'surrender',
        INSURANCE: 'insurance',
        NO_INSURANCE: 'noInsurance'
    };

    /**
     * @param {string} variant - Game variant
     * @param {number} startingBankroll - Player's starting chips
     */
    constructor(variant = RuleSet.VARIANTS.CLASSIC, startingBankroll = 1000) {
        super();

        this.rules = new RuleSet(variant);
        this.deck = null;
        this.player = new Player('Player', startingBankroll);
        this.dealerHand = new Hand();

        this.state = GameEngine.STATES.LOBBY;
        this.lastAction = null;
        this.roundNumber = 0;

        this._init();
    }

    /**
     * Initialize the game
     */
    _init() {
        const deckType = this.rules.deckType === 'spanish' ?
            Deck.DECK_TYPES.SPANISH : Deck.DECK_TYPES.STANDARD;

        this.deck = new Deck(
            this.rules.numDecks,
            deckType,
            this.rules.penetration
        );

        this.emit('initialized', { rules: this.rules.getInfo() });
    }

    /**
     * Change the game variant
     * @param {string} variant
     */
    setVariant(variant) {
        this.rules = new RuleSet(variant);
        this._init();
        this.player.reset();
        this.state = GameEngine.STATES.LOBBY;
        this.emit('variantChanged', { rules: this.rules.getInfo() });
    }

    /**
     * Set table limits
     * @param {number} min
     * @param {number} max
     */
    setTableLimits(min, max) {
        this.rules.minBet = min;
        this.rules.maxBet = max;
    }

    /**
     * Start a new round - move to betting phase
     */
    startRound() {
        if (this.state !== GameEngine.STATES.LOBBY &&
            this.state !== GameEngine.STATES.CLEANUP) {
            return false;
        }

        if (this.player.isBroke()) {
            this.state = GameEngine.STATES.GAME_OVER;
            this.emit('gameOver', { reason: 'broke' });
            return false;
        }

        // Check for reshuffle
        if (this.deck.shouldReshuffle()) {
            this.deck.reset();
            this.emit('shuffle', {});
        }

        this.roundNumber++;
        this.player.newRound();
        this.dealerHand.clear();
        this.lastAction = null;

        this.state = GameEngine.STATES.BETTING;
        this.emit('roundStart', {
            round: this.roundNumber,
            bankroll: this.player.bankroll
        });

        return true;
    }

    /**
     * Place a bet
     * @param {number} amount
     * @returns {boolean}
     */
    placeBet(amount) {
        if (this.state !== GameEngine.STATES.BETTING) return false;
        if (amount < this.rules.minBet || amount > this.rules.maxBet) {
            this.emit('error', { message: `Bet must be between $${this.rules.minBet} and $${this.rules.maxBet}` });
            return false;
        }

        const success = this.player.placeBet(amount);
        if (!success) {
            this.emit('error', { message: 'Insufficient funds' });
            return false;
        }

        this.emit('betPlaced', {
            amount,
            bankroll: this.player.bankroll
        });

        return true;
    }

    /**
     * Place a side bet
     * @param {string} type - 'perfectPairs', '21+3'
     * @param {number} amount
     * @returns {boolean}
     */
    placeSideBet(type, amount) {
        if (this.state !== GameEngine.STATES.BETTING) return false;

        const success = this.player.placeSideBet(type, amount);
        if (!success) {
            this.emit('error', { message: 'Insufficient funds for side bet' });
            return false;
        }

        this.emit('sideBetPlaced', { type, amount });
        return true;
    }

    /**
     * Deal the initial cards
     * @returns {Promise}
     */
    async deal() {
        if (this.state !== GameEngine.STATES.BETTING) return false;
        if (this.player.currentHand.bet === 0) {
            this.emit('error', { message: 'Must place a bet first' });
            return false;
        }

        this.state = GameEngine.STATES.DEALING;
        this.emit('dealStart', {});

        // Deal alternating: player, dealer, player, dealer
        const dealSequence = [
            { target: 'player', faceUp: true },
            { target: 'dealer', faceUp: true },
            { target: 'player', faceUp: true },
            { target: 'dealer', faceUp: this.rules.useHoleCard ? false : true }
        ];

        // For Double Exposure, both dealer cards are face up
        if (this.rules.variant === RuleSet.VARIANTS.DOUBLE_EXPOSURE) {
            dealSequence[3].faceUp = true;
        }

        for (const deal of dealSequence) {
            const card = this.deck.deal(deal.faceUp);
            if (deal.target === 'player') {
                this.player.currentHand.addCard(card);
            } else {
                this.dealerHand.addCard(card);
            }

            this.emit('cardDealt', {
                target: deal.target,
                card: card,
                hand: deal.target === 'player' ?
                    this.player.currentHand : this.dealerHand
            });

            // Delay for animation
            await this._delay(300);
        }

        // Evaluate side bets immediately
        this._evaluateSideBets();

        // Check for dealer Blackjack (if peek rule applies)
        if (this.rules.dealerPeeks) {
            const dealerUpCard = this.dealerHand.cards[0];

            // Offer insurance if dealer shows Ace
            if (dealerUpCard.isAce) {
                this.state = GameEngine.STATES.INSURANCE_OFFER;
                this.emit('insuranceOffered', {});
                return true;
            }

            // Check for dealer Blackjack with 10
            if (dealerUpCard.isTenValue && this.dealerHand.isBlackjack()) {
                return this._handleDealerBlackjack();
            }
        }

        // Check for player Blackjack
        if (this.player.currentHand.isBlackjack()) {
            this.player.currentHand.markBlackjack();
            return this._handlePlayerBlackjack();
        }

        this.state = GameEngine.STATES.PLAYER_TURN;
        this.emit('playerTurn', {
            actions: this._getAvailableActions()
        });

        return true;
    }

    /**
     * Handle insurance decision
     * @param {boolean} takeInsurance
     */
    handleInsurance(takeInsurance) {
        if (this.state !== GameEngine.STATES.INSURANCE_OFFER) return false;

        if (takeInsurance) {
            const success = this.player.placeInsurance();
            if (!success) {
                this.emit('error', { message: 'Insufficient funds for insurance' });
            } else {
                this.emit('insuranceTaken', {
                    amount: this.player.currentHand.insuranceBet
                });
            }
        } else {
            this.emit('insuranceDeclined', {});
        }

        // Now check for dealer Blackjack
        if (this.dealerHand.isBlackjack()) {
            return this._handleDealerBlackjack();
        }

        // Check for player Blackjack
        if (this.player.currentHand.isBlackjack()) {
            return this._handlePlayerBlackjack();
        }

        this.state = GameEngine.STATES.PLAYER_TURN;
        this.emit('playerTurn', {
            actions: this._getAvailableActions()
        });

        return true;
    }

    /**
     * Perform a player action
     * @param {string} action
     * @returns {boolean}
     */
    async playerAction(action) {
        if (this.state !== GameEngine.STATES.PLAYER_TURN) return false;

        const hand = this.player.currentHand;
        this.lastAction = action;

        switch (action) {
            case GameEngine.ACTIONS.HIT:
                return this._hit();

            case GameEngine.ACTIONS.STAND:
                return this._stand();

            case GameEngine.ACTIONS.DOUBLE:
                return this._double();

            case GameEngine.ACTIONS.SPLIT:
                return this._split();

            case GameEngine.ACTIONS.SURRENDER:
                return this._surrender();

            default:
                this.emit('error', { message: 'Invalid action' });
                return false;
        }
    }

    /**
     * Hit - draw another card
     */
    async _hit() {
        const hand = this.player.currentHand;
        const card = this.deck.deal(true);
        hand.addCard(card);

        this.emit('cardDealt', {
            target: 'player',
            card: card,
            hand: hand
        });

        await this._delay(300);

        // Check for bust
        if (hand.isBust()) {
            hand.bust();
            this.emit('playerBust', { hand });

            // Move to next hand or dealer turn
            return this._advanceHand();
        }

        // Check for 21 - auto stand
        if (hand.getValue() === 21) {
            hand.stand();
            this.emit('playerStand', { hand, auto: true });
            return this._advanceHand();
        }

        // Continue player turn
        this.emit('playerTurn', {
            actions: this._getAvailableActions()
        });

        return true;
    }

    /**
     * Stand - end turn on this hand
     */
    async _stand() {
        const hand = this.player.currentHand;
        hand.stand();

        this.emit('playerStand', { hand });

        return this._advanceHand();
    }

    /**
     * Double down - double bet and receive one card
     */
    async _double() {
        const hand = this.player.currentHand;

        if (!this.rules.canDouble(hand.getValue(), hand.cardCount)) {
            this.emit('error', { message: 'Cannot double on this hand' });
            return false;
        }

        const success = this.player.doubleDown();
        if (!success) {
            this.emit('error', { message: 'Insufficient funds to double' });
            return false;
        }

        this.emit('playerDouble', {
            bet: hand.bet,
            bankroll: this.player.bankroll
        });

        // Deal one card
        const card = this.deck.deal(true);
        hand.addCard(card);

        this.emit('cardDealt', {
            target: 'player',
            card: card,
            hand: hand
        });

        await this._delay(300);

        // Check for bust
        if (hand.isBust()) {
            hand.bust();
            this.emit('playerBust', { hand });
        } else {
            hand.stand();
            this.emit('playerStand', { hand, doubled: true });
        }

        return this._advanceHand();
    }

    /**
     * Split the hand
     */
    async _split() {
        const hand = this.player.currentHand;

        if (!this.rules.canSplit(hand, this.player.hands.length - 1)) {
            this.emit('error', { message: 'Cannot split this hand' });
            return false;
        }

        const newHand = this.player.splitHand();
        if (!newHand) {
            this.emit('error', { message: 'Insufficient funds to split' });
            return false;
        }

        this.emit('playerSplit', {
            hand1: hand,
            hand2: newHand
        });

        // Deal a card to each split hand
        const card1 = this.deck.deal(true);
        hand.addCard(card1);
        this.emit('cardDealt', { target: 'player', card: card1, hand });

        await this._delay(300);

        const card2 = this.deck.deal(true);
        newHand.addCard(card2);
        this.emit('cardDealt', { target: 'player', card: card2, hand: newHand });

        await this._delay(300);

        // Special handling for split Aces
        if (hand.cards[0].isAce && !this.rules.hitSplitAces) {
            hand.stand();
            newHand.stand();
            this.emit('splitAcesStand', {});
            return this._advanceHand();
        }

        // Check for Blackjack on split (counts as 21, not BJ)
        if (hand.getValue() === 21) {
            hand.stand();
        }

        this.emit('playerTurn', {
            actions: this._getAvailableActions()
        });

        return true;
    }

    /**
     * Surrender the hand
     */
    async _surrender() {
        const hand = this.player.currentHand;

        if (!this.rules.canSurrender(
            this.dealerHand.cards[0].isAce,
            this.lastAction !== null
        )) {
            this.emit('error', { message: 'Cannot surrender' });
            return false;
        }

        this.player.surrender();
        this.emit('playerSurrender', {
            returned: Math.floor(hand.bet / 2),
            bankroll: this.player.bankroll
        });

        return this._advanceHand();
    }

    /**
     * Advance to next hand or dealer turn
     */
    async _advanceHand() {
        // Check if there are more hands to play
        if (this.player.nextHand()) {
            this.emit('nextHand', {
                handIndex: this.player.currentHandIndex,
                hand: this.player.currentHand
            });
            this.emit('playerTurn', {
                actions: this._getAvailableActions()
            });
            return true;
        }

        // All hands complete - check if any are still active
        const activeHands = this.player.hands.filter(h =>
            h.status !== Hand.STATUS.BUST &&
            h.status !== Hand.STATUS.SURRENDERED
        );

        if (activeHands.length === 0) {
            // All hands busted/surrendered
            return this._resolveRound();
        }

        // Dealer's turn
        return this._dealerTurn();
    }

    /**
     * Dealer plays their hand
     */
    async _dealerTurn() {
        this.state = GameEngine.STATES.DEALER_TURN;

        // Reveal hole card
        if (!this.dealerHand.cards[1].isFaceUp) {
            this.dealerHand.cards[1].flip();
            this.emit('dealerReveal', {
                card: this.dealerHand.cards[1],
                hand: this.dealerHand
            });
            await this._delay(500);
        }

        // Dealer draws according to rules
        while (this._dealerShouldHit()) {
            const card = this.deck.deal(true);
            this.dealerHand.addCard(card);

            this.emit('cardDealt', {
                target: 'dealer',
                card: card,
                hand: this.dealerHand
            });

            await this._delay(500);
        }

        if (this.dealerHand.isBust()) {
            this.emit('dealerBust', { hand: this.dealerHand });
        } else {
            this.emit('dealerStand', { hand: this.dealerHand });
        }

        return this._resolveRound();
    }

    /**
     * Check if dealer should hit
     * @returns {boolean}
     */
    _dealerShouldHit() {
        const value = this.dealerHand.getValue();

        if (value < 17) return true;

        if (value === 17 && this.dealerHand.isSoft()) {
            return this.rules.dealerHitsSoft17;
        }

        return false;
    }

    /**
     * Resolve the round - calculate winners
     */
    async _resolveRound() {
        this.state = GameEngine.STATES.RESOLVING;

        const dealerValue = this.dealerHand.getValue();
        const dealerBust = this.dealerHand.isBust();
        const results = [];

        for (const hand of this.player.hands) {
            const result = this._evaluateHand(hand, dealerValue, dealerBust);
            results.push(result);

            this.emit('handResult', {
                hand,
                result: result.outcome,
                payout: result.payout
            });

            await this._delay(300);
        }

        // Update bankroll display
        this.emit('roundEnd', {
            results,
            bankroll: this.player.bankroll,
            profit: results.reduce((sum, r) => sum + r.profit, 0)
        });

        this.state = GameEngine.STATES.CLEANUP;
        return true;
    }

    /**
     * Evaluate a hand against dealer
     * @param {Hand} hand
     * @param {number} dealerValue
     * @param {boolean} dealerBust
     * @returns {Object}
     */
    _evaluateHand(hand, dealerValue, dealerBust) {
        const playerValue = hand.getValue();
        let outcome = 'lose';
        let payout = 0;
        let profit = -hand.bet;

        // Handle surrendered hands
        if (hand.status === Hand.STATUS.SURRENDERED) {
            return { outcome: 'surrender', payout: 0, profit: -Math.floor(hand.bet / 2) };
        }

        // Handle busted hands
        if (hand.status === Hand.STATUS.BUST) {
            this.player.lose();
            return { outcome: 'bust', payout: 0, profit: -hand.bet };
        }

        // Handle Blackjack
        if (hand.status === Hand.STATUS.BLACKJACK) {
            if (this.dealerHand.isBlackjack()) {
                // Push on BJ vs BJ
                this.player.push(hand.bet);
                return { outcome: 'push', payout: hand.bet, profit: 0 };
            }
            payout = hand.bet * this.rules.calculatePayout(hand, true);
            this.player.win(payout, 'blackjack');
            return { outcome: 'blackjack', payout, profit: payout - hand.bet };
        }

        // Spanish 21: Player 21 always wins
        if (this.rules.player21AlwaysWins && playerValue === 21) {
            payout = hand.bet * this.rules.calculatePayout(hand);
            this.player.win(payout);
            return { outcome: 'win', payout, profit: payout - hand.bet };
        }

        // Dealer bust
        if (dealerBust) {
            payout = hand.bet * this.rules.calculatePayout(hand);
            this.player.win(payout);
            return { outcome: 'win', payout, profit: payout - hand.bet };
        }

        // Compare values
        if (playerValue > dealerValue) {
            payout = hand.bet * this.rules.calculatePayout(hand);
            this.player.win(payout);
            outcome = 'win';
            profit = payout - hand.bet;
        } else if (playerValue < dealerValue) {
            this.player.lose();
            outcome = 'lose';
            profit = -hand.bet;
        } else {
            // Tie handling
            if (this.rules.dealerWinsTies) {
                this.player.lose();
                outcome = 'lose';
                profit = -hand.bet;
            } else {
                this.player.push(hand.bet);
                payout = hand.bet;
                outcome = 'push';
                profit = 0;
            }
        }

        // Check for super bonus (Spanish 21)
        const superBonus = this.rules.checkSuperBonus(
            hand,
            this.dealerHand.cards[0]
        );
        if (superBonus > 0) {
            this.player.win(superBonus);
            payout += superBonus;
            profit += superBonus;
            this.emit('superBonus', { amount: superBonus });
        }

        return { outcome, payout, profit };
    }

    /**
     * Handle dealer Blackjack
     */
    async _handleDealerBlackjack() {
        // Reveal hole card
        if (!this.dealerHand.cards[1].isFaceUp) {
            this.dealerHand.cards[1].flip();
            this.emit('dealerReveal', {
                card: this.dealerHand.cards[1],
                hand: this.dealerHand
            });
        }

        this.emit('dealerBlackjack', { hand: this.dealerHand });

        // Pay insurance
        if (this.player.currentHand.insuranceBet > 0) {
            this.player.winInsurance();
            this.emit('insuranceWin', {
                payout: this.player.currentHand.insuranceBet * 3
            });
        }

        // Player loses unless they also have Blackjack
        if (this.player.currentHand.isBlackjack()) {
            this.player.push(this.player.currentHand.bet);
            this.emit('handResult', {
                hand: this.player.currentHand,
                result: 'push',
                payout: this.player.currentHand.bet
            });
        } else {
            this.player.lose();
            this.emit('handResult', {
                hand: this.player.currentHand,
                result: 'lose',
                payout: 0
            });
        }

        this.state = GameEngine.STATES.CLEANUP;
        this.emit('roundEnd', {
            results: [{ outcome: 'dealerBlackjack' }],
            bankroll: this.player.bankroll
        });

        return true;
    }

    /**
     * Handle player Blackjack
     */
    async _handlePlayerBlackjack() {
        // Check if dealer might have BJ too (Pontoon: need to wait)
        if (!this.rules.dealerPeeks && this.dealerHand.cards[0].isTenValue) {
            // Must go to dealer turn to check
            return this._dealerTurn();
        }

        const hand = this.player.currentHand;
        const payout = hand.bet * this.rules.calculatePayout(hand, true);
        this.player.win(payout, 'blackjack');

        this.emit('playerBlackjack', {
            hand,
            payout
        });

        this.state = GameEngine.STATES.CLEANUP;
        this.emit('roundEnd', {
            results: [{ outcome: 'blackjack', payout }],
            bankroll: this.player.bankroll
        });

        return true;
    }

    /**
     * Evaluate side bets
     */
    _evaluateSideBets() {
        const sideBets = this.player.currentHand.sideBets;
        const playerCards = this.player.currentHand.cards;
        const dealerUpCard = this.dealerHand.cards[0];

        // Perfect Pairs
        if (sideBets.perfectPairs && this.rules.perfectPairsAvailable) {
            const result = this._evaluatePerfectPairs(playerCards);
            if (result.win) {
                const payout = sideBets.perfectPairs * result.multiplier;
                this.player.bankroll += payout;
                this.emit('sideBetWin', {
                    type: 'perfectPairs',
                    result: result.type,
                    payout
                });
            } else {
                this.emit('sideBetLose', { type: 'perfectPairs' });
            }
        }

        // 21+3
        if (sideBets['21+3'] && this.rules.twenty1Plus3Available) {
            const result = this._evaluate21Plus3(playerCards, dealerUpCard);
            if (result.win) {
                const payout = sideBets['21+3'] * result.multiplier;
                this.player.bankroll += payout;
                this.emit('sideBetWin', {
                    type: '21+3',
                    result: result.type,
                    payout
                });
            } else {
                this.emit('sideBetLose', { type: '21+3' });
            }
        }
    }

    /**
     * Evaluate Perfect Pairs side bet
     * @param {Card[]} cards
     * @returns {Object}
     */
    _evaluatePerfectPairs(cards) {
        if (cards.length < 2) return { win: false };

        const [card1, card2] = cards;

        if (card1.rank !== card2.rank) {
            return { win: false };
        }

        // Perfect Pair (same rank, same suit)
        if (card1.suit === card2.suit) {
            return { win: true, type: 'perfect', multiplier: 30 };
        }

        // Colored Pair (same rank, same color)
        if (card1.color === card2.color) {
            return { win: true, type: 'colored', multiplier: 12 };
        }

        // Mixed Pair (same rank, different color)
        return { win: true, type: 'mixed', multiplier: 5 };
    }

    /**
     * Evaluate 21+3 side bet (Poker hand)
     * @param {Card[]} playerCards
     * @param {Card} dealerCard
     * @returns {Object}
     */
    _evaluate21Plus3(playerCards, dealerCard) {
        if (playerCards.length < 2) return { win: false };

        const cards = [playerCards[0], playerCards[1], dealerCard];
        const ranks = cards.map(c => c.getPokerRank()).sort((a, b) => a - b);
        const suits = cards.map(c => c.suit);

        const isFlush = suits[0] === suits[1] && suits[1] === suits[2];
        const isStraight = (ranks[2] - ranks[1] === 1 && ranks[1] - ranks[0] === 1) ||
            (ranks.toString() === '2,3,14'); // A-2-3
        const isThreeOfAKind = ranks[0] === ranks[1] && ranks[1] === ranks[2];

        // Suited Trips (100:1)
        if (isThreeOfAKind && isFlush) {
            return { win: true, type: 'suitedTrips', multiplier: 100 };
        }

        // Straight Flush (40:1)
        if (isStraight && isFlush) {
            return { win: true, type: 'straightFlush', multiplier: 40 };
        }

        // Three of a Kind (30:1)
        if (isThreeOfAKind) {
            return { win: true, type: 'threeOfAKind', multiplier: 30 };
        }

        // Straight (10:1)
        if (isStraight) {
            return { win: true, type: 'straight', multiplier: 10 };
        }

        // Flush (5:1)
        if (isFlush) {
            return { win: true, type: 'flush', multiplier: 5 };
        }

        return { win: false };
    }

    /**
     * Get available actions for current state
     * @returns {string[]}
     */
    _getAvailableActions() {
        const actions = [];
        const hand = this.player.currentHand;

        if (!hand.isActive()) return actions;

        actions.push(GameEngine.ACTIONS.HIT);
        actions.push(GameEngine.ACTIONS.STAND);

        // Double
        if (this.rules.canDouble(hand.getValue(), hand.cardCount)) {
            if (hand.bet <= this.player.bankroll) {
                if (!hand.isSplit || this.rules.doubleAfterSplit) {
                    actions.push(GameEngine.ACTIONS.DOUBLE);
                }
            }
        }

        // Split
        if (this.rules.canSplit(hand, this.player.hands.length - 1)) {
            if (hand.bet <= this.player.bankroll) {
                actions.push(GameEngine.ACTIONS.SPLIT);
            }
        }

        // Surrender
        if (this.rules.canSurrender(
            this.dealerHand.cards[0].isAce,
            this.lastAction !== null
        )) {
            actions.push(GameEngine.ACTIONS.SURRENDER);
        }

        return actions;
    }

    /**
     * Utility delay function
     * @param {number} ms
     * @returns {Promise}
     */
    _delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * Get current game state for UI
     * @returns {Object}
     */
    getState() {
        return {
            state: this.state,
            round: this.roundNumber,
            variant: this.rules.variant,
            rules: this.rules.getInfo(),
            player: {
                bankroll: this.player.bankroll,
                hands: this.player.hands.map(h => ({
                    cards: h.cards,
                    value: h.getValue(),
                    bet: h.bet,
                    status: h.status,
                    isActive: h.isActive()
                })),
                currentHandIndex: this.player.currentHandIndex,
                stats: this.player.getStats()
            },
            dealer: {
                cards: this.dealerHand.cards,
                value: this.dealerHand.cards.every(c => c.isFaceUp) ?
                    this.dealerHand.getValue() : '?',
                visibleValue: this.dealerHand.getVisibleCards()
                    .reduce((sum, c) => sum + c.value, 0)
            },
            availableActions: this._getAvailableActions()
        };
    }

    /**
     * Reset the entire game
     */
    reset() {
        this.player.reset();
        this.dealerHand.clear();
        this.deck.reset();
        this.state = GameEngine.STATES.LOBBY;
        this.roundNumber = 0;
        this.emit('reset', {});
    }
}
