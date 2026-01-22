/**
 * DC Deck Builder - Core Game Engine
 * @file Entity-Component-System based game engine
 * @version 1.0.0
 * @license MIT
 */

// ==================== ECS (Entity-Component-System) ====================

/**
 * Entity ID type
 */
type EntityId = string;

/**
 * Base component interface
 */
interface Component {
  entityId: EntityId;
  componentType: string; // Dodajemy pole do identyfikacji typu
}

/**
 * Card component - represents a card in the game
 */
interface CardComponent extends Component {
  componentType: "CardComponent";
  cardId: string;
  name: string;
  type: CardType;
  cost: number;
  power: number;
  vp: number;
  imagePath: string;
  abilities: string[];
  effectTags: string[];
  ownerId?: EntityId;
  location: CardLocation;
  zone?: CardZone;
}

/**
 * Player component - represents a player
 */
interface PlayerComponent extends Component {
  componentType: "PlayerComponent";
  name: string;
  superHero: string;
  deck: EntityId[];
  hand: EntityId[];
  discardPile: EntityId[];
  playedCards: EntityId[];
  locations: EntityId[];
  powerThisTurn: number;
  vpTotal: number;
  isActive: boolean;
  wentFirst: boolean;
}

/**
 * Table component - represents the game table
 */
interface TableComponent extends Component {
  componentType: "TableComponent";
  mainDeck: EntityId[];
  lineUp: EntityId[][]; // 5 slots
  kickStack: EntityId[];
  superVillainStack: EntityId[];
  weaknessStack: EntityId[];
  destroyedCards: EntityId[];
}

/**
 * Game state component
 */
interface GameStateComponent extends Component {
  componentType: "GameStateComponent";
  phase: GamePhase;
  turnNumber: number;
  currentPlayerId: EntityId;
  players: EntityId[];
  gameOver: boolean;
  winner?: EntityId;
}

// ==================== ENUMS & TYPES ====================

type CardType =
  | "Starter"
  | "Equipment"
  | "Hero"
  | "Location"
  | "Super Power"
  | "Villain"
  | "Super-Villain"
  | "Super-Hero"
  | "Kick"
  | "Weakness";

type CardLocation =
  | "MAIN_DECK"
  | "LINE_UP"
  | "KICK_STACK"
  | "SUPER_VILLAIN_STACK"
  | "WEAKNESS_STACK"
  | "PLAYER_DECK"
  | "PLAYER_HAND"
  | "PLAYER_DISCARD"
  | "PLAYER_PLAYED"
  | "PLAYER_LOCATIONS"
  | "DESTROYED";

type CardZone =
  | "SLOT_1"
  | "SLOT_2"
  | "SLOT_3"
  | "SLOT_4"
  | "SLOT_5"
  | "HAND_POSITION_1"
  | "HAND_POSITION_2"
  | "HAND_POSITION_3"
  | "HAND_POSITION_4"
  | "HAND_POSITION_5"
  | "PLAY_AREA";

type GamePhase =
  | "SETUP"
  | "PLAYER_TURN_START"
  | "PLAY_CARDS"
  | "BUY_PHASE"
  | "CLEANUP"
  | "END_OF_TURN"
  | "GAME_OVER";

// ==================== GAME ENGINE CLASS ====================

/**
 * Main Game Engine class using ECS pattern
 * @class GameEngine
 */
export class GameEngine {
  private entities: Map<EntityId, Map<string, Component>> = new Map();
  private nextEntityId: number = 0;
  private cardRegistry: Map<string, any> = new Map();
  private gameStateId: EntityId = "";
  private tableId: EntityId = "";
  private playerIds: EntityId[] = [];
  private isInitialized: boolean = false;

  constructor() {
    console.log("GameEngine ECS initialized");
  }

  /**
   * Initialize the game engine with card data
   * @async
   */
  async initialize(): Promise<void> {
    try {
      console.log("Loading card data...");

      await this.loadCardData();

      // Create game state entity
      this.gameStateId = this.createEntity();
      this.addComponent(this.gameStateId, {
        entityId: this.gameStateId,
        componentType: "GameStateComponent",
        phase: "SETUP",
        turnNumber: 0,
        currentPlayerId: "",
        players: [],
        gameOver: false,
      } as GameStateComponent);

      console.log("GameEngine initialized successfully");
      this.isInitialized = true;
    } catch (error) {
      console.error("Failed to initialize GameEngine:", error);
      throw error;
    }
  }

  /**
   * Initialize card registry from JSON data
   */
  private async loadCardData(): Promise<void> {
    try {
      console.log("Loading full card database...");

      // Load the cards.json file
      const response = await fetch("/cards.json");
      if (!response.ok) {
        throw new Error(`Failed to load cards.json: ${response.status}`);
      }

      const cardsData = await response.json();
      console.log(`Loaded ${cardsData.length} cards from JSON`);

      // Add all cards to registry
      cardsData.forEach((card: any) => {
        // Extract VP value - handle different field names
        let vpValue = 0;
        if (card.vp !== undefined) {
          vpValue = card.vp;
        } else if (card.vp_value !== undefined) {
          vpValue = card.vp_value;
        } else if (card.victory_points !== undefined) {
          vpValue = card.victory_points;
        }

        // Extract power value
        let powerValue = 0;
        if (card.power !== undefined) {
          powerValue = card.power;
        } else if (card.power_value !== undefined) {
          powerValue = card.power_value;
        }

        // Extract cost
        let costValue = 0;
        if (card.cost !== undefined) {
          costValue = card.cost;
        }

        // Extract name
        let nameValue = card.id;
        if (card.name_en) {
          nameValue = card.name_en;
        } else if (card.name) {
          nameValue = card.name;
        }

        // Extract type
        let typeValue = "Starter";
        if (card.type) {
          typeValue = card.type;
        }

        // Extract abilities
        const abilities: string[] = [];
        if (card.ability_en) {
          abilities.push(card.ability_en);
        }
        if (card.ability_pl) {
          abilities.push(card.ability_pl);
        }

        this.cardRegistry.set(card.id, {
          id: card.id,
          name: nameValue,
          type: typeValue,
          cost: costValue,
          power: powerValue,
          vp: vpValue,
          imagePath: card.image_path || `assets/cards/${card.id}.png`,
          abilities: abilities,
          effectTags: card.effect_tags || [],
        });

        // Debug log for first few cards
        if (this.cardRegistry.size <= 5) {
          console.log(
            `Loaded card: ${card.id} - VP: ${vpValue}, Power: ${powerValue}, Cost: ${costValue}`,
          );
        }
      });

      console.log(
        `Card registry initialized with ${this.cardRegistry.size} cards`,
      );

      // Log card statistics
      const cardTypes = new Map<string, number>();
      this.cardRegistry.forEach((card) => {
        const count = cardTypes.get(card.type) || 0;
        cardTypes.set(card.type, count + 1);
      });

      console.log("Card type breakdown:");
      cardTypes.forEach((count, type) => {
        console.log(`  ${type}: ${count} cards`);
      });
    } catch (error) {
      console.warn("Could not load cards.json, using fallback cards:", error);

      // Fallback to basic cards if JSON fails
      const starterCards = [
        {
          id: "punch",
          name: "PUNCH",
          type: "Starter",
          cost: 0,
          power: 1,
          vp: 0,
          imagePath: "assets/others/punch.png",
          abilities: ["+1 Power"],
          effectTags: [],
        },
        {
          id: "vulnerability",
          name: "VULNERABILITY",
          type: "Starter",
          cost: 0,
          power: 0,
          vp: 0,
          imagePath: "assets/others/vulnerability.png",
          abilities: [],
          effectTags: [],
        },
        {
          id: "kick",
          name: "KICK",
          type: "Kick",
          cost: 3,
          power: 2,
          vp: 1,
          imagePath: "assets/others/kick.png",
          abilities: ["+2 Power"],
          effectTags: [],
        },
      ];

      starterCards.forEach((card) => {
        this.cardRegistry.set(card.id, card);
      });

      console.log(
        `Using fallback cards: ${this.cardRegistry.size} cards loaded`,
      );
    }
  }

  /**
   * Create a new entity
   * @returns EntityId
   */
  private createEntity(): EntityId {
    const entityId = `entity_${this.nextEntityId++}`;
    this.entities.set(entityId, new Map());
    return entityId;
  }

  /**
   * Add a component to an entity
   * @param entityId - Entity ID
   * @param component - Component to add
   */
  addComponent<T extends Component>(entityId: EntityId, component: T): void {
    const entity = this.entities.get(entityId);
    if (!entity) {
      throw new Error(`Entity ${entityId} not found`);
    }

    entity.set(component.componentType, component);
  }

  /**
   * Get a component from an entity
   * @param entityId - Entity ID
   * @param componentType - Component type string
   * @returns Component or undefined
   */
  getComponent<T extends Component>(
    entityId: EntityId,
    componentType: string,
  ): T | undefined {
    const entity = this.entities.get(entityId);
    if (!entity) return undefined;

    return entity.get(componentType) as T;
  }

  /**
   * Create a card entity from template
   * @param cardId - Card ID from registry
   * @param ownerId - Optional owner ID
   * @returns Card entity ID
   */
  createCardEntity(cardId: string, ownerId?: EntityId): EntityId {
    const template = this.cardRegistry.get(cardId);
    if (!template) {
      throw new Error(`Card template not found: ${cardId}`);
    }

    const entityId = this.createEntity();

    const cardComponent: CardComponent = {
      entityId,
      componentType: "CardComponent",
      cardId: template.id,
      name: template.name,
      type: template.type as CardType,
      cost: template.cost,
      power: template.power,
      vp: template.vp,
      imagePath: template.imagePath,
      abilities: template.abilities,
      effectTags: template.effectTags || [],
      ownerId,
      location: "MAIN_DECK",
      zone: undefined,
    };

    this.addComponent(entityId, cardComponent);

    // Debug log
    if (this.cardRegistry.size <= 10) {
      // Log only first 10 cards
      console.log(
        `Created card entity: ${cardComponent.name}, VP: ${cardComponent.vp}, Power: ${cardComponent.power}, Cost: ${cardComponent.cost}`,
      );
    }

    return entityId;
  }

  /**
   * Create a player entity
   * @param name - Player name
   * @param superHero - Super Hero ID
   * @returns Player entity ID
   */
  createPlayer(name: string, superHero: string): EntityId {
    const playerId = this.createEntity();

    const playerComponent: PlayerComponent = {
      entityId: playerId,
      componentType: "PlayerComponent",
      name,
      superHero,
      deck: [],
      hand: [],
      discardPile: [],
      playedCards: [],
      locations: [],
      powerThisTurn: 0,
      vpTotal: 0,
      isActive: false,
      wentFirst: false,
    };

    this.addComponent(playerId, playerComponent);
    this.playerIds.push(playerId);

    // Update game state
    const gameState = this.getComponent(this.gameStateId, "GameStateComponent");
    if (gameState) {
      gameState.players = this.playerIds;
      if (gameState.players.length === 1) {
        gameState.currentPlayerId = playerId;
      }
    }

    return playerId;
  }

  /**
   * Setup a new game
   * @param playerCount - Number of players
   */
  setupNewGame(playerCount: number = 1): void {
    if (!this.isInitialized) {
      throw new Error("GameEngine not initialized");
    }

    console.log(`Setting up new game with ${playerCount} players`);

    // Create table
    this.setupTable();

    // Create players
    for (let i = 0; i < playerCount; i++) {
      const superHeroes = [
        "the_flash",
        "aquaman",
        "batman",
        "superman",
        "wonder_woman",
        "green_lantern",
        "cyborg",
      ];
      const randomHero =
        superHeroes[Math.floor(Math.random() * superHeroes.length)];
      this.createPlayer(`Player ${i + 1}`, randomHero);
    }

    // Setup player decks (7 Punches + 3 Vulnerabilities)
    this.playerIds.forEach((playerId) => {
      this.setupPlayerDeck(playerId);
    });

    // Setup table (Line-Up, Stacks)
    this.setupLineUp();
    this.setupStacks();

    // Update game state
    const gameState = this.getComponent(this.gameStateId, "GameStateComponent");
    if (gameState) {
      gameState.phase = "PLAYER_TURN_START";
      gameState.turnNumber = 1;

      // The Flash goes first
      const players = this.playerIds.map((id) =>
        this.getComponent(id, "PlayerComponent"),
      );
      const flashPlayer = players.find((p) => p?.superHero === "the_flash");
      if (flashPlayer) {
        gameState.currentPlayerId = flashPlayer.entityId;
        flashPlayer.wentFirst = true;
        flashPlayer.isActive = true;
      } else {
        // Random player goes first
        const randomPlayer =
          players[Math.floor(Math.random() * players.length)];
        if (randomPlayer) {
          gameState.currentPlayerId = randomPlayer.entityId;
          randomPlayer.isActive = true;
        }
      }
    }

    console.log("Game setup completed");
  }

  /**
   * Setup the game table
   */
  private setupTable(): void {
    this.tableId = this.createEntity();

    const tableComponent: TableComponent = {
      entityId: this.tableId,
      componentType: "TableComponent",
      mainDeck: [],
      lineUp: [[], [], [], [], []], // 5 empty slots
      kickStack: [],
      superVillainStack: [],
      weaknessStack: [],
      destroyedCards: [],
    };

    this.addComponent(this.tableId, tableComponent);
  }

  /**
   * Setup a player's starting deck
   * @param playerId - Player entity ID
   */
  private setupPlayerDeck(playerId: EntityId): void {
    const player = this.getComponent(playerId, "PlayerComponent");
    if (!player) return;

    // Add 7 Punch cards
    for (let i = 0; i < 7; i++) {
      const cardId = this.createCardEntity("punch", playerId);
      player.deck.push(cardId);
    }

    // Add 3 Vulnerability cards
    for (let i = 0; i < 3; i++) {
      const cardId = this.createCardEntity("vulnerability", playerId);
      player.deck.push(cardId);
    }

    // Shuffle deck
    this.shuffleArray(player.deck);

    // Draw 5 cards
    this.drawCards(playerId, 5);

    console.log(
      `Player ${player.name} deck setup: ${player.deck.length} in deck, ${player.hand.length} in hand`,
    );
  }

  /**
   * Setup the Line-Up with 5 cards from main deck
   */
  private setupLineUp(): void {
    const table = this.getComponent(this.tableId, "TableComponent");
    if (!table) return;

    console.log("Setting up Line-Up with real cards...");

    // Get all real card IDs (excluding basic cards that shouldn't be in main deck)
    const availableCards = Array.from(this.cardRegistry.keys()).filter(
      (cardId) => {
        const card = this.cardRegistry.get(cardId);
        // Exclude cards that shouldn't be in main deck per rulebook
        return (
          card &&
          card.type !== "Starter" &&
          card.type !== "Kick" &&
          card.type !== "Weakness" &&
          card.type !== "Super-Hero" &&
          !cardId.includes("punch") &&
          !cardId.includes("vulnerability")
        );
      },
    );

    console.log(`Available cards for Line-Up: ${availableCards.length}`);

    if (availableCards.length === 0) {
      console.warn("No cards available for Line-Up! Adding fallback cards.");
      // Add some fallbacks
      availableCards.push(
        "aquamans_trident",
        "batmobile",
        "lasso_of_truth",
        "power_ring",
        "the_bat-signal",
      );
    }

    // Shuffle available cards
    this.shuffleArray(availableCards);

    // Take first 20 cards for main deck
    const cardsForMainDeck = availableCards.slice(
      0,
      Math.min(20, availableCards.length),
    );

    // Add to main deck
    cardsForMainDeck.forEach((cardId) => {
      const entityId = this.createCardEntity(cardId);
      table.mainDeck.push(entityId);

      // Debug log
      const card = this.cardRegistry.get(cardId);
      if (card) {
        console.log(
          `Added to main deck: ${card.name} (VP: ${card.vp}, Cost: ${card.cost})`,
        );
      }
    });

    console.log(`Main deck created with ${table.mainDeck.length} cards`);

    // Shuffle main deck
    this.shuffleArray(table.mainDeck);

    // Fill Line-Up slots
    for (let i = 0; i < 5; i++) {
      if (table.mainDeck.length > 0) {
        const cardId = table.mainDeck.pop()!;
        const card = this.getComponent(cardId, "CardComponent");
        if (card) {
          card.location = "LINE_UP";
          card.zone = `SLOT_${i + 1}` as CardZone;

          // Debug log for Line-Up cards
          console.log(
            `Line-Up Slot ${i + 1}: ${card.name} (Type: ${card.type}, VP: ${card.vp}, Cost: ${card.cost})`,
          );
        }
        table.lineUp[i] = [cardId];
      } else {
        console.warn(`Not enough cards for Line-Up slot ${i + 1}`);
      }
    }

    console.log(
      `Line-Up setup: ${table.lineUp.filter((slot) => slot.length > 0).length} slots filled`,
    );
  }

  /**
   * Setup Kick, Super-Villain, and Weakness stacks
   */
  private setupStacks(): void {
    const table = this.getComponent(this.tableId, "TableComponent");
    if (!table) return;

    // Setup Kick stack (16 cards)
    for (let i = 0; i < 16; i++) {
      const kickCard = this.createCardEntity("punch"); // Using punch as placeholder
      const card = this.getComponent(kickCard, "CardComponent");
      if (card) {
        card.location = "KICK_STACK";
      }
      table.kickStack.push(kickCard);
    }

    // Setup Weakness stack (20 cards)
    for (let i = 0; i < 20; i++) {
      const weaknessCard = this.createCardEntity("vulnerability"); // Using vulnerability as placeholder
      const card = this.getComponent(weaknessCard, "CardComponent");
      if (card) {
        card.location = "WEAKNESS_STACK";
      }
      table.weaknessStack.push(weaknessCard);
    }

    console.log(
      `Stacks setup: ${table.kickStack.length} Kicks, ${table.weaknessStack.length} Weaknesses`,
    );
  }

  /**
   * Draw cards for a player
   * @param playerId - Player entity ID
   * @param count - Number of cards to draw
   */
  private drawCards(playerId: EntityId, count: number): void {
    const player = this.getComponent(playerId, "PlayerComponent");
    if (!player) return;

    for (let i = 0; i < count; i++) {
      // If deck is empty, shuffle discard into deck
      if (player.deck.length === 0 && player.discardPile.length > 0) {
        player.deck = [...player.discardPile];
        player.discardPile = [];
        this.shuffleArray(player.deck);
        console.log(`Player ${player.name} shuffled discard into deck`);
      }

      if (player.deck.length > 0) {
        const cardId = player.deck.pop()!;
        player.hand.push(cardId);

        // Update card location
        const card = this.getComponent(cardId, "CardComponent");
        if (card) {
          card.location = "PLAYER_HAND";
          card.zone = `HAND_POSITION_${player.hand.length}` as CardZone;
        }
      }
    }
  }

  /**
   * Play a card from player's hand
   * @param playerId - Player entity ID
   * @param cardId - Card entity ID
   */
  playCard(playerId: EntityId, cardId: EntityId): void {
    const player = this.getComponent(playerId, "PlayerComponent");
    const card = this.getComponent(cardId, "CardComponent");

    if (!player || !card) {
      throw new Error("Player or card not found");
    }

    // Check if card is in player's hand
    if (!player.hand.includes(cardId)) {
      throw new Error("Card not in player hand");
    }

    // Remove from hand
    player.hand = player.hand.filter((id) => id !== cardId);

    // Add to played cards
    player.playedCards.push(cardId);

    // Update card location
    card.location = "PLAYER_PLAYED";
    card.zone = "PLAY_AREA";

    // Apply card effects
    this.applyCardEffects(playerId, cardId);

    console.log(`Player ${player.name} played ${card.name}`);
  }

  /**
   * Apply card effects when played
   * @param playerId - Player entity ID
   * @param cardId - Card entity ID
   */
  private applyCardEffects(playerId: EntityId, cardId: EntityId): void {
    const player = this.getComponent(playerId, "PlayerComponent");
    const card = this.getComponent(cardId, "CardComponent");

    if (!player || !card) return;

    // Add power from card
    player.powerThisTurn += card.power;

    // Handle special effects based on effectTags
    card.effectTags.forEach((tag) => {
      if (tag.startsWith("draw:")) {
        const drawCount = parseInt(tag.split(":")[1]);
        this.drawCards(playerId, drawCount);
      }
    });

    // Handle Super Hero abilities
    this.applySuperHeroAbilities(playerId, card);
  }

  /**
   * Apply Super Hero abilities
   * @param playerId - Player entity ID
   * @param playedCard - The card that was just played
   */
  private applySuperHeroAbilities(
    playerId: EntityId,
    playedCard: CardComponent,
  ): void {
    const player = this.getComponent(playerId, "PlayerComponent");
    if (!player) return;

    // Simplified Super Hero abilities
    switch (player.superHero) {
      case "batman":
        if (playedCard.type === "Equipment") {
          player.powerThisTurn += 1;
        }
        break;
      case "superman":
        if (playedCard.type === "Super Power") {
          // Track distinct Super Powers played
        }
        break;
    }
  }

  /**
   * Buy a card from Line-Up
   * @param playerId - Player entity ID
   * @param cardId - Card entity ID
   */
  buyCard(playerId: EntityId, cardId: EntityId): void {
    const player = this.getComponent(playerId, "PlayerComponent");
    const card = this.getComponent(cardId, "CardComponent");
    const table = this.getComponent(this.tableId, "TableComponent");

    if (!player || !card || !table) {
      throw new Error("Player, card, or table not found");
    }

    // Check if player has enough power
    if (player.powerThisTurn < card.cost) {
      throw new Error("Not enough power to buy this card");
    }

    // Check if card is in Line-Up
    let cardFound = false;
    for (const slot of table.lineUp) {
      if (slot.includes(cardId)) {
        cardFound = true;
        slot.splice(slot.indexOf(cardId), 1);
        break;
      }
    }

    if (!cardFound) {
      throw new Error("Card not available in Line-Up");
    }

    // Deduct power
    player.powerThisTurn -= card.cost;

    // Add to player's discard pile
    player.discardPile.push(cardId);

    // Update card ownership and location
    card.ownerId = playerId;
    card.location = "PLAYER_DISCARD";
    card.zone = undefined;

    console.log(
      `Player ${player.name} bought ${card.name} for ${card.cost} power`,
    );
  }

  /**
   * End current player's turn
   * @param playerId - Player entity ID
   */
  endTurn(playerId: EntityId): void {
    const player = this.getComponent(playerId, "PlayerComponent");
    const gameState = this.getComponent(this.gameStateId, "GameStateComponent");

    if (!player || !gameState) return;

    console.log(`Player ${player.name} ending turn`);

    // 1. Discard played cards and remaining hand
    player.playedCards.forEach((cardId) => {
      player.discardPile.push(cardId);
      const card = this.getComponent(cardId, "CardComponent");
      if (card) {
        card.location = "PLAYER_DISCARD";
      }
    });

    player.hand.forEach((cardId) => {
      player.discardPile.push(cardId);
      const card = this.getComponent(cardId, "CardComponent");
      if (card) {
        card.location = "PLAYER_DISCARD";
      }
    });

    // Clear played cards and hand
    player.playedCards = [];
    player.hand = [];

    // 2. Reset power for next turn
    player.powerThisTurn = 0;

    // 3. Draw new hand of 5 cards
    this.drawCards(playerId, 5);

    // 4. Refill Line-Up if needed
    this.refillLineUp();

    // 5. Move to next player
    this.nextPlayer();
  }

  /**
   * Refill empty slots in Line-Up
   */
  private refillLineUp(): void {
    const table = this.getComponent(this.tableId, "TableComponent");
    if (!table) return;

    for (let i = 0; i < table.lineUp.length; i++) {
      if (table.lineUp[i].length === 0 && table.mainDeck.length > 0) {
        const cardId = table.mainDeck.pop()!;
        const card = this.getComponent(cardId, "CardComponent");
        if (card) {
          card.location = "LINE_UP";
          card.zone = `SLOT_${i + 1}` as CardZone;
        }
        table.lineUp[i] = [cardId];
      }
    }
  }

  /**
   * Move to next player's turn
   */
  private nextPlayer(): void {
    const gameState = this.getComponent(this.gameStateId, "GameStateComponent");
    if (!gameState || gameState.players.length === 0) return;

    // Deactivate current player
    const currentPlayer = this.getComponent(
      gameState.currentPlayerId,
      "PlayerComponent",
    );
    if (currentPlayer) {
      currentPlayer.isActive = false;
    }

    // Find next player (simple round-robin)
    const currentIndex = gameState.players.indexOf(gameState.currentPlayerId);
    const nextIndex = (currentIndex + 1) % gameState.players.length;
    gameState.currentPlayerId = gameState.players[nextIndex];
    gameState.turnNumber++;

    // Activate next player
    const nextPlayer = this.getComponent(
      gameState.currentPlayerId,
      "PlayerComponent",
    );
    if (nextPlayer) {
      nextPlayer.isActive = true;
    }

    gameState.phase = "PLAYER_TURN_START";

    console.log(`Turn ${gameState.turnNumber}: ${nextPlayer?.name}'s turn`);
  }

  /**
   * Shuffle an array in place
   * @param array - Array to shuffle
   */
  private shuffleArray<T>(array: T[]): void {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
  }

  /**
   * Get current game state
   * @returns Game state object
   */
  getState(): any {
    const gameState = this.getComponent(this.gameStateId, "GameStateComponent");
    const table = this.getComponent(this.tableId, "TableComponent");

    // Debug: Check what's in Line-Up
    if (table) {
      console.log("=== DEBUG: Line-Up cards ===");
      table.lineUp.forEach((slot, index) => {
        if (slot.length > 0) {
          const card = this.getComponent(slot[0], "CardComponent");
          if (card) {
            console.log(
              `Slot ${index + 1}: ${card.name}, VP: ${card.vp}, Cost: ${card.cost}, Type: ${card.type}`,
            );
          }
        }
      });
      console.log("=== END DEBUG ===");
    }

    const players = this.playerIds
      .map((id) => {
        const player = this.getComponent(id, "PlayerComponent");
        if (!player) return null;

        return {
          name: player.name,
          superHero: player.superHero,
          deckCount: player.deck.length,
          handCount: player.hand.length,
          discardCount: player.discardPile.length,
          playedCount: player.playedCards.length,
          powerThisTurn: player.powerThisTurn,
          vpTotal: player.vpTotal,
          isActive: player.isActive,
        };
      })
      .filter((p) => p !== null);

    const lineUp =
      table?.lineUp.map((slot) =>
        slot
          .map((cardId) => {
            const card = this.getComponent(cardId, "CardComponent");
            return card
              ? {
                  name: card.name,
                  type: card.type,
                  cost: card.cost,
                  power: card.power,
                  vp: card.vp, // Make sure vp is included!
                }
              : null;
          })
          .filter((c) => c !== null),
      ) || [];

    return {
      phase: gameState?.phase,
      turnNumber: gameState?.turnNumber,
      currentPlayer: gameState?.currentPlayerId,
      players,
      lineUp,
      gameOver: gameState?.gameOver || false,
    };
  }

  /**
   * Load game state
   * @param state - Game state to load
   */
  loadState(state: any): void {
    console.log("Loading game state:", state);
    // Implementation would recreate entities from state
  }

  /**
   * Update game logic (called each frame)
   * @param deltaTime - Time since last update
   */
  update(deltaTime: number): void {
    // Game logic updates would go here
  }

  /**
   * Cleanup resources
   */
  cleanup(): void {
    this.entities.clear();
    this.cardRegistry.clear();
    this.playerIds = [];
    this.isInitialized = false;
    console.log("GameEngine cleaned up");
  }
}
