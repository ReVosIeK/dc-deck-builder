/**
 * UI Manager - Handles user interface
 * @class UIManager
 */
export class UIManager {
  private gameEngine: any;
  private i18nManager: any;

  constructor() {
    console.log("UIManager initialized");
  }

  async initialize(gameEngine: any, i18nManager: any): Promise<void> {
    console.log("UIManager initialize called with:", {
      gameEngine: gameEngine?.constructor?.name,
      i18nManager: i18nManager?.constructor?.name,
    });

    this.gameEngine = gameEngine;
    this.i18nManager = i18nManager;

    // Initialize canvas
    this.initializeCanvas();

    return Promise.resolve();
  }

  private initializeCanvas(): void {
    const canvas = document.getElementById("game-canvas") as HTMLCanvasElement;
    if (!canvas) {
      console.error("Canvas element not found");
      return;
    }

    // Set canvas size to window size
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    // Handle window resize
    window.addEventListener("resize", () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      this.render();
    });

    console.log("Canvas initialized:", canvas.width, "x", canvas.height);
  }

  render(): void {
    const canvas = document.getElementById("game-canvas") as HTMLCanvasElement;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Clear canvas
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw game state
    this.drawGameState(ctx, canvas);
  }

  private drawGameState(
    ctx: CanvasRenderingContext2D,
    canvas: HTMLCanvasElement,
  ): void {
    // Get game state
    const gameState = this.gameEngine?.getState();
    if (!gameState) {
      // Draw loading message
      ctx.fillStyle = "#ffffff";
      ctx.font = "24px Arial";
      ctx.textAlign = "center";
      ctx.fillText(
        "Loading game state...",
        canvas.width / 2,
        canvas.height / 2,
      );
      return;
    }

    // Draw game title
    ctx.fillStyle = "#ffffff";
    ctx.font = "32px Arial";
    ctx.textAlign = "center";
    ctx.fillText("DC Deck Builder", canvas.width / 2, 50);

    // Draw turn info
    ctx.font = "18px Arial";
    ctx.fillText(
      `Turn: ${gameState.turnNumber} | Phase: ${gameState.phase}`,
      canvas.width / 2,
      90,
    );

    // Draw player info
    if (gameState.players && gameState.players.length > 0) {
      const player = gameState.players[0];
      ctx.fillText(
        `Player: ${player.name} (${player.superHero}) | Power: ${player.powerThisTurn} | Cards: ${player.handCount} in hand`,
        canvas.width / 2,
        130,
      );
    }

    // Draw Line-Up
    this.drawLineUp(ctx, canvas, gameState.lineUp);
  }

  private drawLineUp(
    ctx: CanvasRenderingContext2D,
    canvas: HTMLCanvasElement,
    lineUp: any[],
  ): void {
    if (!lineUp || lineUp.length === 0) return;

    // Draw Line-Up title
    ctx.fillStyle = "#3b82f6";
    ctx.font = "bold 24px Arial";
    ctx.textAlign = "center";
    ctx.fillText("LINE-UP", canvas.width / 2, 200);

    const slotWidth = 150;
    const slotHeight = 220;
    const padding = 20;
    const startX =
      canvas.width / 2 -
      (lineUp.length * slotWidth + (lineUp.length - 1) * padding) / 2;

    for (let i = 0; i < lineUp.length; i++) {
      const slotX = startX + i * (slotWidth + padding);
      const slotY = 240;

      // Draw slot background with gradient
      const gradient = ctx.createLinearGradient(
        slotX,
        slotY,
        slotX,
        slotY + slotHeight,
      );
      gradient.addColorStop(0, "#1e293b");
      gradient.addColorStop(1, "#0f172a");

      ctx.fillStyle = gradient;
      ctx.fillRect(slotX, slotY, slotWidth, slotHeight);

      // Draw slot border
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 2;
      ctx.strokeRect(slotX, slotY, slotWidth, slotHeight);

      // Draw slot number
      ctx.fillStyle = "#94a3b8";
      ctx.font = "bold 18px Arial";
      ctx.textAlign = "center";
      ctx.fillText(`SLOT ${i + 1}`, slotX + slotWidth / 2, slotY + 30);

      // Draw cards in slot
      const slot = lineUp[i];
      if (slot && slot.length > 0) {
        const card = slot[0];

        // Draw card type badge
        ctx.fillStyle = this.getCardTypeColor(card.type);
        ctx.fillRect(slotX + 10, slotY + 45, slotWidth - 20, 25);

        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 12px Arial";
        ctx.fillText(
          card.type ? card.type.toUpperCase() : "UNKNOWN",
          slotX + slotWidth / 2,
          slotY + 62,
        );

        // Card name (handle undefined)
        const cardName = card.name || "Unknown Card";
        const displayName =
          cardName.length > 15 ? cardName.substring(0, 15) + "..." : cardName;

        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 16px Arial";
        ctx.fillText(displayName, slotX + slotWidth / 2, slotY + 100);

        // Card stats (handle undefined values)
        ctx.fillStyle = "#cbd5e1";
        ctx.font = "14px Arial";

        // Cost
        const costValue = card.cost !== undefined ? card.cost : 0;
        ctx.fillStyle = "#f59e0b";
        ctx.fillText(`COST: ${costValue}`, slotX + 20, slotY + 130);

        // Power
        const powerValue = card.power !== undefined ? card.power : 0;
        ctx.fillStyle = "#10b981";
        ctx.fillText(
          `POWER: ${powerValue}`,
          slotX + slotWidth - 70,
          slotY + 130,
        );

        // Always show VP (even if 0) - make it more visible
        const vpValue = card.vp !== undefined ? card.vp : 0;
        ctx.fillStyle =
          vpValue > 0 ? "#8b5cf6" : vpValue < 0 ? "#ef4444" : "#94a3b8";
        ctx.font = "bold 14px Arial";
        ctx.fillText(`VP: ${vpValue}`, slotX + slotWidth / 2, slotY + 160);

        // Buy button
        ctx.fillStyle = "#3b82f6";
        ctx.fillRect(slotX + 20, slotY + 170, slotWidth - 40, 35);
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 14px Arial";
        ctx.fillText("BUY", slotX + slotWidth / 2, slotY + 195);
      } else {
        // Empty slot
        ctx.fillStyle = "#64748b";
        ctx.font = "italic 16px Arial";
        ctx.fillText("EMPTY", slotX + slotWidth / 2, slotY + 120);
      }
    }
  }

  /**
   * Get color for card type
   */
  private getCardTypeColor(type: string): string {
    switch (type.toLowerCase()) {
      case "equipment":
        return "#5f5f5f"; // Red
      case "hero":
        return "#2563eb"; // Blue
      case "villain":
        return "#ff0000"; // Purple
      case "super-villain":
        return "#0d9488"; // Teal
      case "super power":
        return "#059669"; // Green
      case "location":
        return "#ff00f2"; // Amber
      case "super-hero":
        return "#0b00a8"; // Pink
      default:
        return "#475569"; // Gray
    }
  }

  showMainMenu(): void {
    console.log("Showing main menu");
    // For now, just log - we'll implement UI later
    alert("Main Menu - Game is running! Check browser console for logs.");
  }

  showErrorNotification(message: string): void {
    console.error("UI Error:", message);
    // Temporary: use alert
    alert(`Game Error: ${message}`);
  }

  cleanup(): void {
    console.log("UIManager cleanup");
  }
}
