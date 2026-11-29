// Metro config for FishScan.
// `bin` must be an asset extension so the TFJS weights file
// (group1-shard1of1.bin) can be `require()`-d and loaded via bundleResourceIO.
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

if (!config.resolver.assetExts.includes('bin')) {
  config.resolver.assetExts = [...config.resolver.assetExts, 'bin'];
}

module.exports = config;
