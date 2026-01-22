/**
 * I18n Manager - Handles internationalization
 * @class I18nManager
 */
export class I18nManager {
  private currentLanguage = "en";
  private translations: Record<string, any> = {};

  constructor() {
    console.log("I18nManager initialized");
  }

  async initialize(): Promise<void> {
    console.log("I18nManager initialize called");

    // Load English translations
    this.translations = {
      en: {
        loading: "Loading DC Deck Builder...",
        ready: "Ready!",
        menu: {
          play: "Play",
          settings: "Settings",
          credits: "Credits",
          exit: "Exit",
        },
      },
    };

    return Promise.resolve();
  }

  get(key: string): string {
    const keys = key.split(".");
    let value: any = this.translations[this.currentLanguage];

    for (const k of keys) {
      if (value && typeof value === "object") {
        value = value[k];
      } else {
        return key; // Return key if translation not found
      }
    }

    return value || key;
  }

  setLanguage(lang: string): void {
    this.currentLanguage = lang;
  }
}
