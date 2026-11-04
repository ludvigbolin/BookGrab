import { getMamToken } from "./mam-token";

export const getEnvVariable = (key: string): string => {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing environment variable: ${key}`);
  }
  return value;
};

export const getOptionalEnvVariable = (key: string): string | undefined => {
  return process.env[key];
};

export const getServerEnvVariables = () => {
  return {
    MAM_TOKEN: getMamToken(),
    QBITTORRENT_URL: getEnvVariable("QBITTORRENT_URL"),
    QBITTORRENT_USERNAME: getEnvVariable("QBITTORRENT_USERNAME"),
    QBITTORRENT_PASSWORD: getEnvVariable("QBITTORRENT_PASSWORD"),
    AUDIOBOOK_DESTINATION_PATH: getEnvVariable("AUDIOBOOK_DESTINATION_PATH"),
    EBOOK_DESTINATION_PATH: getEnvVariable("EBOOK_DESTINATION_PATH"),
  };
};
