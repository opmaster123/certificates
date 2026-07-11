import { ConsoleLogger, LogLevel } from '@nestjs/common';

const ARABIC_CHAR_REGEX =
  /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

const ARABIC_RUN_REGEX =
  /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]+(?:\s+[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]+)*/g;

/**
 * Returns true if the provided string contains any Arabic characters.
 */
export function containsArabic(text: string): boolean {
  return ARABIC_CHAR_REGEX.test(text);
}

/**
 * Replaces contiguous runs of Arabic text with an English placeholder for log output.
 */
export function sanitizeArabicForLog(
  text: string,
  replacement = '[localized-text]',
): string {
  if (!text || !containsArabic(text)) {
    return text;
  }
  return text.replace(ARABIC_RUN_REGEX, replacement);
}

/**
 * Custom NestJS ConsoleLogger that guarantees all logged messages and stack traces remain English-only.
 */
export class EnglishConsoleLogger extends ConsoleLogger {
  constructor() {
    super({
      logLevels: ['log', 'error', 'warn', 'debug', 'verbose'],
    });
  }

  protected override stringifyMessage(message: unknown, logLevel: LogLevel): any {
    const formatted = super.stringifyMessage(message, logLevel);
    if (typeof formatted === 'string' && containsArabic(formatted)) {
      return sanitizeArabicForLog(formatted);
    }
    return formatted;
  }

  protected override printStackTrace(stack: string): void {
    super.printStackTrace(sanitizeArabicForLog(stack));
  }
}
