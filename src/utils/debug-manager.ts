/**
 * Debug Manager - Development tools
 * @class DebugManager
 */
export class DebugManager {
  private fpsCounter: HTMLElement | null = null;
  private memoryUsage: HTMLElement | null = null;
  private frameCount = 0;
  private lastTime = 0;
  private fps = 0;

  constructor() {
    console.log("DebugManager initialized");
  }

  initialize(): void {
    console.log("DebugManager initialize called");

    const debugPanel = document.getElementById("debug-panel");
    if (debugPanel) {
      debugPanel.classList.remove("hidden");
      this.fpsCounter = document.getElementById("fps-counter");
      this.memoryUsage = document.getElementById("memory-usage");
    }

    this.lastTime = performance.now();
  }

  update(deltaTime: number): void {
    if (!this.fpsCounter) return;

    this.frameCount++;

    const currentTime = performance.now();
    if (currentTime - this.lastTime >= 1000) {
      this.fps = Math.round(
        (this.frameCount * 1000) / (currentTime - this.lastTime),
      );
      this.frameCount = 0;
      this.lastTime = currentTime;

      this.fpsCounter.textContent = this.fps.toString();

      // Update memory usage (approx)
      if (this.memoryUsage) {
        // Using performance.memory if available (Chrome only)
        if ("memory" in performance && performance.memory) {
          const memory = (performance as any).memory;
          const usedMB = Math.round(memory.usedJSHeapSize / 1024 / 1024);
          this.memoryUsage.textContent = usedMB.toString();
        } else {
          this.memoryUsage.textContent = "N/A";
        }
      }

      console.log(
        `Debug: FPS=${this.fps}, DeltaTime=${deltaTime.toFixed(2)}ms`,
      );
    }
  }

  cleanup(): void {
    console.log("DebugManager cleanup");
  }
}
