import { Redirect } from "expo-router";

// Il vecchio elenco delle attività non c'è più: ora si trovano negli edifici delle città e nella natura, quindi si torna nel mondo
export default function World() {
  return <Redirect href="/menu-principale/Home" />;
}
