const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// DEVE ESSERE PRESENTE QUESTA RIGA:
config.resolver.assetExts.push('csv');

module.exports = config;