// Native plugins require a new development build after SDK installation.
module.exports = ({ config }) => ({
  ...config,
  plugins: [
    ...config.plugins,
    ...(process.env.ENABLE_LIVEKIT_NATIVE === "1"
      ? [
          "@livekit/react-native-expo-plugin",
          "@config-plugins/react-native-webrtc",
        ]
      : []),
  ],
});
