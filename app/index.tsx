import { useEffect } from "react";
import { useRouter } from "expo-router";
import { View } from "react-native";

export default function SchermataIniziale() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/menu-principale/Home");
  }, []);

  return <View style={{ flex: 1, backgroundColor: "#0A0A0A" }} />;
}
