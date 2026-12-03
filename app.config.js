const { existsSync } = require("node:fs");
module.exports = ({ config }) => {
  // EAS file variable is a path, not the service-account credential.
  const file = process.env.GOOGLE_SERVICES_JSON || (existsSync("./google-services.json") ? "./google-services.json" : undefined);
  return { ...config, android: { ...config.android, ...(file ? { googleServicesFile: file } : {}) } };
};
