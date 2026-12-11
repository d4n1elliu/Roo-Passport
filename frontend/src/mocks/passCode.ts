const CODE_LENGTH = 8;

/** A new event pass code, such as VP-3F9A1C07. Short enough to read out and type at the check-in desk. */
export const issuePassCode = (): string => `VP-${crypto.randomUUID().slice(0, CODE_LENGTH).toUpperCase()}`;
