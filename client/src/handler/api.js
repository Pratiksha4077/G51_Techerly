import axios from "axios";
import { isMobile } from "react-device-detect";

let baseURL = "/api/";

if (process.env.NODE_ENV !== "production") {
  if (isMobile && process.env.REACT_APP_MOBILE_API_URL) {
    baseURL = process.env.REACT_APP_MOBILE_API_URL;
  } else {
    const configuredApiUrl = process.env.REACT_APP_API_URL;
    const isLocalFrontend =
      typeof window !== "undefined" &&
      ["localhost", "127.0.0.1"].includes(window.location.hostname);
    const isLoopbackApi =
      typeof configuredApiUrl === "string" &&
      /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/.test(configuredApiUrl);

    if (configuredApiUrl && (isLocalFrontend || !isLoopbackApi)) {
      baseURL = configuredApiUrl;
    }
  }
}

export default axios.create({
  baseURL
});
