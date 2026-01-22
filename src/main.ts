/**
 * Main entry point for DC Deck Builder Game
 * @file Main game initialization and lifecycle management
 * @version 1.0.0
 * @license MIT
 */

import { GameEngine } from "./engine/game-engine.ts";
import { UIManager } from "./ui/ui-manager.ts";
import { StorageManager } from "./storage/storage-manager.ts";
import { I18nManager } from "./ui/i18n/i18n-manager.ts";
import { DebugManager } from "./utils/debug-manager.ts";

/**
 * Main game controller class
 * @class GameController
 */
class GameController {
  private gameEngine: GameEngine;
  private uiManager: UIManager;
  private storageManager: StorageManager;
  private i18nManager: I18nManager;
  private debugManager: DebugManager;
  private isInitialized: boolean = false;
  private lastFrameTime: number = 0;
  private animationFrameId: number = 0;
  private hasUnsavedChangesFlag: boolean = false;

  constructor() {
    console.log("GameController constructor called");
    this.gameEngine = new GameEngine();
    this.uiManager = new UIManager();
    this.storageManager = new StorageManager();
    this.i18nManager = new I18nManager();
    this.debugManager = new DebugManager();
  }

  /**
   * Initialize all game systems
   * @async
   * @throws {Error} If initialization fails
   */
  async initialize(): Promise<void> {
    try {
      console.log("GameController.initialize() started");
      this.updateLoadingProgress(10, "Loading language settings...");

      // 1. Load language settings
      await this.i18nManager.initialize();

      this.updateLoadingProgress(20, "Initializing storage...");

      // 2. Initialize storage
      await this.storageManager.initialize();

      this.updateLoadingProgress(40, "Setting up game engine...");

      // 3. Initialize game engine
      await this.gameEngine.initialize();

      // 4. Setup a new game (SINGLE PLAYER FOR NOW)
      console.log("Setting up new game...");
      this.gameEngine.setupNewGame(1); // 1 player game

      this.updateLoadingProgress(70, "Loading user interface...");

      // 5. Initialize UI
      await this.uiManager.initialize(this.gameEngine, this.i18nManager);

      this.updateLoadingProgress(90, "Finalizing setup...");

      // 6. Load saved game state if exists
      await this.loadGameState();

      // 7. Initialize debug tools (development only)
      if (import.meta.env.DEV) {
        this.debugManager.initialize();
      }

      this.isInitialized = true;
      this.updateLoadingProgress(100, "Ready!");

      // Hide loading screen with delay
      setTimeout(() => {
        this.hideLoadingScreen();
        this.startGameLoop();
        this.uiManager.showMainMenu();
      }, 500);
    } catch (error) {
      this.handleInitializationError(error as Error);
    }
  }

  /**
   * Update loading screen progress
   * @param progress - Progress percentage (0-100)
   * @param message - Loading message
   */
  private updateLoadingProgress(progress: number, message: string): void {
    const progressBar = document.getElementById(
      "loading-progress",
    ) as HTMLProgressElement;
    const loadingText = document.getElementById(
      "loading-text",
    ) as HTMLParagraphElement;

    if (progressBar) {
      progressBar.value = progress;
    }

    if (loadingText) {
      loadingText.textContent = message;
    }

    console.log(`Loading: ${progress}% - ${message}`);
  }

  /**
   * Hide loading screen
   */
  private hideLoadingScreen(): void {
    const loadingScreen = document.getElementById("loading-screen");
    if (loadingScreen) {
      loadingScreen.style.opacity = "0";
      setTimeout(() => {
        loadingScreen.classList.add("hidden");
      }, 500);
    }
    console.log("Loading screen hidden");
  }

  /**
   * Load saved game state from storage
   * @async
   */
  private async loadGameState(): Promise<void> {
    try {
      const savedState = await this.storageManager.loadGameState();
      if (savedState) {
        this.gameEngine.loadState(savedState);
        console.log("Game state loaded successfully");
      } else {
        console.log("No saved game state found");
      }
    } catch (error) {
      console.warn("Failed to load game state:", error);
      // Continue with fresh state
    }
  }

  /**
   * Main game loop
   * @param timestamp - Current frame timestamp
   */
  private gameLoop(timestamp: number): void {
    // Calculate delta time
    const deltaTime = this.lastFrameTime ? timestamp - this.lastFrameTime : 0;
    this.lastFrameTime = timestamp;

    try {
      // Update game state
      this.gameEngine.update(deltaTime);

      // Render frame
      this.uiManager.render();

      // Update debug info
      if (import.meta.env.DEV) {
        this.debugManager.update(deltaTime);
      }

      // Mark changes for save
      this.hasUnsavedChangesFlag = true;

      // Request next frame
      this.animationFrameId = requestAnimationFrame(this.gameLoop.bind(this));
    } catch (error) {
      console.error("Game loop error:", error);
      this.handleRuntimeError(error as Error);
    }
  }

  /**
   * Start the game loop
   */
  private startGameLoop(): void {
    if (this.isInitialized) {
      console.log("Starting game loop");
      this.animationFrameId = requestAnimationFrame(this.gameLoop.bind(this));
    }
  }

  /**
   * Stop the game loop
   */
  private stopGameLoop(): void {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = 0;
      console.log("Game loop stopped");
    }
  }

  /**
   * Handle initialization errors
   * @param error - The error that occurred
   */
  private handleInitializationError(error: Error): void {
    console.error("Game initialization failed:", error);

    // Show error to user
    const loadingScreen = document.getElementById("loading-screen");
    if (loadingScreen) {
      loadingScreen.innerHTML = `
                <h2 style="color: #ef4444;">Initialization Error</h2>
                <p>${error.message}</p>
                <button onclick="window.location.reload()" 
                        style="margin-top: 20px; padding: 10px 20px; background: #3b82f6; border: none; border-radius: 5px; color: white; cursor: pointer;">
                    Retry
                </button>
            `;
    }
  }

  /**
   * Handle runtime errors
   * @param error - The error that occurred
   */
  private handleRuntimeError(error: Error): void {
    console.error("Runtime error:", error);

    // In production, log error and try to recover
    if (!import.meta.env.DEV) {
      // Try to save current state before crashing
      this.saveEmergencyState();

      // Show non-intrusive error notification
      this.uiManager.showErrorNotification(
        "Game error occurred. State has been saved. Please restart.",
      );
    } else {
      // In development, throw error
      throw error;
    }
  }

  /**
   * Save emergency state before crash
   */
  private saveEmergencyState(): void {
    try {
      const state = this.gameEngine.getState();
      this.storageManager.saveEmergencyState(state);
      console.log("Emergency state saved");
    } catch (saveError) {
      console.error("Failed to save emergency state:", saveError);
    }
  }

  /**
   * Cleanup resources before unloading
   */
  private cleanup(): void {
    console.log("GameController cleanup started");
    this.stopGameLoop();

    // Save game state
    this.saveGameState();

    // Cleanup managers
    this.uiManager.cleanup();
    this.gameEngine.cleanup();
    this.debugManager.cleanup();

    this.hasUnsavedChangesFlag = false;
    console.log("GameController cleanup completed");
  }

  /**
   * Check if there are unsaved changes
   * @returns True if there are unsaved changes
   */
  hasUnsavedChanges(): boolean {
    return this.hasUnsavedChangesFlag;
  }

  /**
   * Save current game state
   * @async
   */
  async saveGameState(): Promise<void> {
    try {
      const state = this.gameEngine.getState();
      await this.storageManager.saveGameState(state);
      this.hasUnsavedChangesFlag = false;
      console.log("Game state saved successfully");
    } catch (error) {
      console.error("Failed to save game state:", error);
    }
  }
}

// Initialize game when DOM is ready
document.addEventListener("DOMContentLoaded", async () => {
  console.log("DOMContentLoaded - Starting game initialization");

  // Create and initialize game controller
  const gameController = new GameController();

  // Expose controller for debugging (development only)
  if (import.meta.env.DEV) {
    (window as any).game = gameController;
  }

  // Handle page visibility changes
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      console.log("Page hidden - saving game state");
      gameController.saveGameState();
    }
  });

  // Handle beforeunload
  window.addEventListener("beforeunload", (event: BeforeUnloadEvent) => {
    console.log("Beforeunload event triggered");

    // Check for unsaved changes
    if (gameController.hasUnsavedChanges()) {
      event.preventDefault();
      event.returnValue =
        "You have unsaved changes. Are you sure you want to leave?";

      // Save before leaving
      gameController.saveGameState();
    }
  });

  // Start initialization
  try {
    await gameController.initialize();
    console.log("Game initialization completed successfully");
  } catch (error) {
    console.error("Failed to initialize game:", error);
  }
});

// Handle service worker registration for PWA
if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch((error) => {
      console.error("Service Worker registration failed:", error);
    });
  });
}
