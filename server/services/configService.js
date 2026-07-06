const EmailConfig = require('../models/EmailConfig');

/**
 * Retrieves the active configuration from the database.
 * Seeds a default configuration if none is found.
 */
const getConfig = async () => {
  let config = await EmailConfig.findOne();
  if (!config) {
    config = new EmailConfig({});
    await config.save();
  }
  return config;
};

/**
 * Updates the active configuration.
 */
const updateConfig = async (configData) => {
  let config = await EmailConfig.findOne();
  if (!config) {
    config = new EmailConfig(configData);
  } else {
    Object.assign(config, configData);
  }
  return await config.save();
};

module.exports = {
  getConfig,
  updateConfig
};
