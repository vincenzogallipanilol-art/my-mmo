const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

config.resolver.assetExts.push('csv');

const defaultBlockList = Array.isArray(config.resolver.blockList)
  ? config.resolver.blockList
  : config.resolver.blockList
  ? [config.resolver.blockList]
  : [];

config.resolver.blockList = [
  ...defaultBlockList,
  /.*[/\\]\.local[/\\].*/,
];

const defaultWatchFolders = config.watchFolders || [];
const localDir = path.join(__dirname, '.local');

config.watchFolders = defaultWatchFolders.filter(
  (f) => !f.startsWith(localDir)
);

module.exports = config;
