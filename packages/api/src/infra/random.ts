import { randomBytes } from 'node:crypto';

/** 256 bits en base64url: 43 caracteres que no se pueden adivinar. */
export const randomToken = () => randomBytes(32).toString('base64url');
