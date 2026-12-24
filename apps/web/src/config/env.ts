import { loadPublicConfig } from "./public";

export const env = loadPublicConfig(import.meta.env.VITE_API_BASE_URL);
