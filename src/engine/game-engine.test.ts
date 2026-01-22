import { describe, it, expect } from "vitest";
import { GameEngine } from "./game-engine";

describe("GameEngine", () => {
  it("should initialize without errors", async () => {
    const engine = new GameEngine();
    await expect(engine.initialize()).resolves.not.toThrow();
  });

  it("should have update method", () => {
    const engine = new GameEngine();
    expect(typeof engine.update).toBe("function");
  });

  it("should return empty state when no game loaded", () => {
    const engine = new GameEngine();
    const state = engine.getState();
    expect(state).toEqual({});
  });
});
