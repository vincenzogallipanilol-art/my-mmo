import { View, ActivityIndicator } from "react-native";

export default function SchermataIniziale() {
  return (
    <View style={{ flex: 1, backgroundColor: "#0A0A0A", alignItems: "center", justifyContent: "center" }}>
      <ActivityIndicator color="#D4AF37" size="large" />
    </View>
  );
}
