import { DotLottie } from "@lottiefiles/dotlottie-web";

// Preview uses the bundled player runtime, rather than fetching it from a CDN.
DotLottie.setWasmUrl("/dotlottie-player.wasm");

export { default as LaunchPlayer } from "lottie-react-native";
