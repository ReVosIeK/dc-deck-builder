/**
 * Storage Manager - Handles local storage
 * @class StorageManager
 */
export class StorageManager {
  constructor() {
    console.log("StorageManager initialized");
  }

  async initialize(): Promise<void> {
    console.log("StorageManager initialize called");
    return Promise.resolve();
  }

  async saveGameState(state: any): Promise<void> {
    console.log("Saving game state:", state);
    localStorage.setItem("dc-deck-builder-save", JSON.stringify(state));
    return Promise.resolve();
  }

  async loadGameState(): Promise<any> {
    const saved = localStorage.getItem("dc-deck-builder-save");
    if (saved) {
      return JSON.parse(saved);
    }
    return null;
  }

  saveEmergencyState(state: any): void {
    localStorage.setItem("dc-deck-builder-emergency", JSON.stringify(state));
    console.log("Emergency state saved");
  }
}
