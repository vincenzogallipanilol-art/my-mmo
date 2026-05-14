const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

config.resolver.assetExts.push('csv');

// Supporto alias @/
const originalResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName.startsWith('@/')) {
    const relativePath = moduleName.replace('@/', '');
    const absolutePath = path.resolve(__dirname, relativePath);
    return context.resolveRequest(context, absolutePath, platform);
  }
  if (originalResolveRequest) {
    return originalResolveRequest(context, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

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
