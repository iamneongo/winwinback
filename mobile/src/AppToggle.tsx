import { Switch, type SwitchProps } from "react-native";

export function AppToggle(props: SwitchProps) {
  return (
    <Switch
      {...props}
      trackColor={{ true: "#b7e961", false: "#dbe4ee" }}
      thumbColor="#ffffff"
      ios_backgroundColor="#dbe4ee"
    />
  );
}
