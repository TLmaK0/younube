module.exports = {
  presets: ['module:@react-native/babel-preset'],
  // youtubei.js uses `export * as X from`, which the React Native preset does not transform.
  plugins: ['@babel/plugin-transform-export-namespace-from'],
};
