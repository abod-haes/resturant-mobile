const fs = require("node:fs");
const path = require("node:path");
module.exports = ({ config }) => {
  const local = path.join(__dirname, "google-services.json");
  const file = process.env.GOOGLE_SERVICES_JSON || (fs.existsSync(local) ? local : undefined);
  if (process.env.EAS_BUILD_PLATFORM === "android" && !file) {
    throw new Error("Android push setup requires GOOGLE_SERVICES_JSON (EAS file variable) or local google-services.json.");
  }
  return { ...config, android: { ...config.android, ...(file ? {googleServicesFile:file} : {}) } };
};
