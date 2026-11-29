const selfHostedOrigin = process.env.UMAMI_ORIGIN;
const selfHostedWebsite = process.env.UMAMI_WEBSITE_ID;
const isSelfHosted = Boolean(selfHostedOrigin && selfHostedWebsite);

export const umamiWebsiteId = isSelfHosted
  ? selfHostedWebsite!
  : "1feb8bce-6670-43a8-843c-7adb8d5b3a48";

export const umamiTrackerUrl = isSelfHosted
  ? new URL("/script.js", selfHostedOrigin).href
  : "https://cloud.umami.is/script.js";
