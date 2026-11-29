declare module '*.png' {
  const assetId: number;
  export default assetId;
}

/** Static assets bundled by Metro (see metro.config.js: `bin` is an asset extension). */
declare module '*.bin' {
  const assetId: number;
  export default assetId;
}
