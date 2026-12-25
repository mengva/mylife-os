import type { LOCALES } from "./common.locale.constants";

/** Supported application locales shared by the web and server packages. */
export type Locale = (typeof LOCALES)[number];
