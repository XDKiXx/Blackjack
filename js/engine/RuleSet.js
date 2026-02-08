/**
 * RuleSet Class - Configuration factory for all Blackjack variants
 * Defines the rules that govern each game variation
 */
export class RuleSet {
    static VARIANTS = {
        CLASSIC: 'classic',
        SPANISH_21: 'spanish21',
        PONTOON: 'pontoon',
        EUROPEAN: 'european',
        ATLANTIC_CITY: 'atlanticCity',
        VEGAS_STRIP: 'vegasStrip',
        DOUBLE_EXPOSURE: 'doubleExposure'
    };

    /**
     * @param {string} variant - The game variant
     */
    constructor(variant = RuleSet.VARIANTS.CLASSIC) {
        this.variant = variant;
        this._loadRules(variant);
    }

    /**
     * Load rules for the specified variant
     * @param {string} variant
     */
    _loadRules(variant) {
        const rules = RuleSet.getRules(variant);
        Object.assign(this, rules);
    }

    /**
     * Get the default rules for a variant
     * @param {string} variant
     * @returns {Object}
     */
    static getRules(variant) {
        const baseRules = {
            // Deck configuration
            deckType: 'standard',       // 'standard' (52) or 'spanish' (48)
            numDecks: 6,                // Number of decks in shoe
            penetration: 0.75,          // Shuffle after this % dealt

            // Dealer rules
            dealerHitsSoft17: false,    // Does dealer hit on soft 17?
            dealerPeeks: true,          // Does dealer check for BJ?
            useHoleCard: true,          // European No Hole Card if false

            // Payout ratios
            blackjackPayout: 1.5,       // 3:2 = 1.5, 6:5 = 1.2
            insurancePayout: 2,         // 2:1

            // Player options
            surrenderAllowed: 'late',   // 'none', 'early', 'late'
            doubleAllowed: 'any',       // 'any', '9-11', '10-11', 'none'
            doubleAfterSplit: true,
            resplitAllowed: true,
            resplitAces: false,
            hitSplitAces: false,
            maxSplits: 3,               // Max number of times to split

            // Special rules
            dealerWinsTies: false,
            player21AlwaysWins: false,  // Spanish 21 rule
            fiveCardCharlie: false,     // 5 cards = auto win
            bonusPayouts: null,         // Bonus payout structure

            // Side bets available
            perfectPairsAvailable: true,
            twenty1Plus3Available: true,
            matchDealerAvailable: false,

            // Table limits
            minBet: 5,
            maxBet: 500,

            // Display options
            terminology: 'american',    // 'american' or 'british'
            variantName: 'Classic Blackjack',
            variantDescription: 'Standard American Blackjack rules'
        };

        const variantRules = {
            [RuleSet.VARIANTS.CLASSIC]: {
                variantName: 'Classic Blackjack',
                variantDescription: '6-deck shoe, dealer stands on soft 17, 3:2 blackjack payout'
            },

            [RuleSet.VARIANTS.VEGAS_STRIP]: {
                numDecks: 4,
                dealerHitsSoft17: false,
                variantName: 'Vegas Strip',
                variantDescription: '4-deck shoe, dealer stands on all 17s, double on any two cards'
            },

            [RuleSet.VARIANTS.ATLANTIC_CITY]: {
                numDecks: 8,
                dealerHitsSoft17: false,
                surrenderAllowed: 'late',
                resplitAces: true,
                variantName: 'Atlantic City',
                variantDescription: '8-deck shoe, late surrender, resplit aces allowed'
            },

            [RuleSet.VARIANTS.SPANISH_21]: {
                deckType: 'spanish',
                numDecks: 6,
                dealerHitsSoft17: true,
                player21AlwaysWins: true,
                surrenderAllowed: 'late',  // Including after double (rescue)
                doubleAllowed: 'any',
                resplitAces: true,
                hitSplitAces: true,
                matchDealerAvailable: true,
                perfectPairsAvailable: false,
                bonusPayouts: {
                    fiveCard21: 1.5,        // 3:2
                    sixCard21: 2,           // 2:1
                    sevenPlusCard21: 3,     // 3:1
                    '678Mixed': 1.5,        // 3:2
                    '678Suited': 2,         // 2:1
                    '678Spades': 3,         // 3:1
                    '777Mixed': 1.5,        // 3:2
                    '777Suited': 2,         // 2:1
                    '777Spades': 3,         // 3:1
                    superBonus: 1000        // 7-7-7 vs dealer 7
                },
                variantName: 'Spanish 21',
                variantDescription: '48-card deck (no 10s), bonus payouts, player 21 always wins'
            },

            [RuleSet.VARIANTS.PONTOON]: {
                numDecks: 8,
                dealerHitsSoft17: true,
                useHoleCard: false,
                dealerPeeks: false,
                dealerWinsTies: true,
                fiveCardCharlie: true,
                blackjackPayout: 2,         // Pontoon pays 2:1
                surrenderAllowed: 'none',
                doubleAllowed: 'any',       // "Buy" can be done on any cards
                terminology: 'british',
                perfectPairsAvailable: false,
                twenty1Plus3Available: false,
                bonusPayouts: {
                    pontoon: 2,             // Ace + 10-value
                    fiveCardTrick: 2        // 5 cards <= 21
                },
                variantName: 'Pontoon',
                variantDescription: 'British rules: dealer wins ties, 5-card trick, 2:1 Pontoon payout'
            },

            [RuleSet.VARIANTS.EUROPEAN]: {
                numDecks: 2,
                dealerHitsSoft17: false,
                useHoleCard: false,
                dealerPeeks: false,
                surrenderAllowed: 'none',
                doubleAllowed: '9-11',      // Restrictive doubling
                resplitAces: false,
                hitSplitAces: false,
                maxSplits: 1,
                variantName: 'European Blackjack',
                variantDescription: 'No hole card (ENHC), 2 decks, restrictive doubling'
            },

            [RuleSet.VARIANTS.DOUBLE_EXPOSURE]: {
                numDecks: 8,
                useHoleCard: false,         // Both dealer cards visible
                dealerWinsTies: true,       // Except BJ
                blackjackPayout: 1,         // Even money
                surrenderAllowed: 'none',
                variantName: 'Double Exposure',
                variantDescription: 'Both dealer cards face up, dealer wins ties, BJ pays even money'
            }
        };

        return { ...baseRules, ...variantRules[variant] };
    }

    /**
     * Check if a double down is allowed
     * @param {number} handValue
     * @param {number} cardCount
     * @returns {boolean}
     */
    canDouble(handValue, cardCount) {
        if (this.doubleAllowed === 'none') return false;
        if (cardCount !== 2) return false;

        switch (this.doubleAllowed) {
            case 'any':
                return true;
            case '9-11':
                return handValue >= 9 && handValue <= 11;
            case '10-11':
                return handValue >= 10 && handValue <= 11;
            default:
                return true;
        }
    }

    /**
     * Check if surrender is available
     * @param {boolean} dealerHasAce
     * @param {boolean} afterAction - Has player taken an action?
     * @returns {boolean}
     */
    canSurrender(dealerHasAce = false, afterAction = false) {
        if (this.surrenderAllowed === 'none') return false;
        if (this.surrenderAllowed === 'early') return !afterAction;
        if (this.surrenderAllowed === 'late') return !afterAction && !dealerHasAce;
        return false;
    }

    /**
     * Check if split is allowed
     * @param {Hand} hand
     * @param {number} currentSplits
     * @returns {boolean}
     */
    canSplit(hand, currentSplits = 0) {
        if (!hand.isPair()) return false;
        if (currentSplits >= this.maxSplits) return false;
        if (hand.cards[0].isAce && !this.resplitAces && currentSplits > 0) return false;
        return true;
    }

    /**
     * Get the terminology for an action
     * @param {string} action
     * @returns {string}
     */
    getTerminology(action) {
        if (this.terminology === 'british') {
            const britishTerms = {
                hit: 'Twist',
                stand: 'Stick',
                double: 'Buy',
                blackjack: 'Pontoon'
            };
            return britishTerms[action] || action;
        }
        return action.charAt(0).toUpperCase() + action.slice(1);
    }

    /**
     * Calculate the payout for a winning hand
     * @param {Hand} hand
     * @param {boolean} isBlackjack
     * @returns {number} Multiplier
     */
    calculatePayout(hand, isBlackjack = false) {
        if (isBlackjack) {
            return 1 + this.blackjackPayout;
        }

        // Check for bonus payouts (Spanish 21, Pontoon)
        if (this.bonusPayouts) {
            // Five Card Trick (Pontoon)
            if (this.fiveCardCharlie && hand.isFiveCardTrick()) {
                return 1 + this.bonusPayouts.fiveCardTrick;
            }

            // Spanish 21 bonuses
            if (hand.getValue() === 21) {
                const cardCount = hand.cardCount;

                // Check 6-7-8 and 7-7-7 first
                const combo678 = hand.is678();
                if (combo678) {
                    const key = `678${combo678.charAt(0).toUpperCase()}${combo678.slice(1)}`;
                    if (this.bonusPayouts[key]) {
                        return 1 + this.bonusPayouts[key];
                    }
                }

                const combo777 = hand.is777();
                if (combo777) {
                    const key = `777${combo777.charAt(0).toUpperCase()}${combo777.slice(1)}`;
                    if (this.bonusPayouts[key]) {
                        return 1 + this.bonusPayouts[key];
                    }
                }

                // Card count bonuses
                if (cardCount >= 7 && this.bonusPayouts.sevenPlusCard21) {
                    return 1 + this.bonusPayouts.sevenPlusCard21;
                }
                if (cardCount === 6 && this.bonusPayouts.sixCard21) {
                    return 1 + this.bonusPayouts.sixCard21;
                }
                if (cardCount === 5 && this.bonusPayouts.fiveCard21) {
                    return 1 + this.bonusPayouts.fiveCard21;
                }
            }
        }

        // Standard 1:1 payout
        return 2;
    }

    /**
     * Check for super bonus (Spanish 21: 7-7-7 vs dealer 7)
     * @param {Hand} playerHand
     * @param {Card} dealerUpCard
     * @returns {number} Fixed bonus amount or 0
     */
    checkSuperBonus(playerHand, dealerUpCard) {
        if (!this.bonusPayouts || !this.bonusPayouts.superBonus) return 0;

        const combo777 = playerHand.is777();
        if (combo777 && dealerUpCard.rank === '7') {
            return this.bonusPayouts.superBonus;
        }
        return 0;
    }

    /**
     * Get variant info for display
     * @returns {Object}
     */
    getInfo() {
        return {
            name: this.variantName,
            description: this.variantDescription,
            variant: this.variant,
            deckType: this.deckType,
            numDecks: this.numDecks,
            dealerHitsSoft17: this.dealerHitsSoft17,
            blackjackPayout: `${this.blackjackPayout * 2}:${Math.round(this.blackjackPayout) > 0 ? 2 / this.blackjackPayout : 2}`,
            surrenderAllowed: this.surrenderAllowed,
            specialRules: this._getSpecialRules()
        };
    }

    /**
     * Get list of special rules for this variant
     * @returns {string[]}
     */
    _getSpecialRules() {
        const rules = [];

        if (this.player21AlwaysWins) rules.push('Player 21 always wins');
        if (this.dealerWinsTies) rules.push('Dealer wins all ties');
        if (this.fiveCardCharlie) rules.push('5-Card Trick wins');
        if (!this.useHoleCard) rules.push('No hole card (ENHC)');
        if (this.deckType === 'spanish') rules.push('No 10s in deck');
        if (this.bonusPayouts) rules.push('Bonus payouts available');

        return rules;
    }

    /**
     * Get all available variants
     * @returns {Object[]}
     */
    static getAllVariants() {
        return Object.values(RuleSet.VARIANTS).map(variant => {
            const rules = new RuleSet(variant);
            return rules.getInfo();
        });
    }
}
