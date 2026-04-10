import { Asset } from "expo-asset";

const normalizeKey = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/^\uFEFF/, "")
    .replace(/[^a-z0-9]+/g, "");

const parseCell = (value: string) => {
  const trimmed = value.trim().replace(/^"|"$/g, "");
  if (trimmed === "") return "";
  const numeric = Number(trimmed.replace(",", "."));
  return Number.isFinite(numeric) && trimmed !== "" && /^-?\d+([.,]\d+)?$/.test(trimmed)
    ? numeric
    : trimmed;
};

const splitCsvLine = (line: string) => {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    const next = line[i + 1];

    if (char === '"' && inQuotes && next === '"') {
      current += '"';
      i += 1;
      continue;
    }

    if (char === '"') {
      inQuotes = !inQuotes;
      continue;
    }

    if ((char === ";" || char === ",") && !inQuotes) {
      cells.push(current.trim());
      current = "";
      continue;
    }

    current += char;
  }

  cells.push(current.trim());
  return cells;
};

export async function caricaFileDatabase(fileModule: number | string | { uri: string }) {
  try {
    const asset =
      typeof fileModule === "number"
        ? Asset.fromModule(fileModule)
        : typeof fileModule === "string"
          ? { uri: fileModule }
          : { uri: fileModule.uri };

    if (asset instanceof Asset) {
      await asset.downloadAsync();
    }

    const sourceUri = asset instanceof Asset ? asset.localUri || asset.uri : asset.uri;
    const response = await fetch(sourceUri);
    const contenuto = await response.text();

    if (!contenuto || contenuto.trim() === "") return [];

    const righe = contenuto
      .replace(/^\uFEFF/, "")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l !== "");

    if (righe.length === 0) return [];

    const headers = splitCsvLine(righe[0]).map(normalizeKey);
    const tipi = new Set(["item", "itemi", "itemcsv", "itemdata"]);

    return righe.slice(1).map((r) => {
      const valori = splitCsvLine(r);
      const obj: Record<string, string | number> = {};

      headers.forEach((h, i) => {
        const valRaw = valori[i] ?? "";
        obj[h] = parseCell(valRaw);
      });

      if (!obj.tipo && obj.category) obj.tipo = obj.category;
      if (!obj.tipo && obj.type) obj.tipo = obj.type;
      if (!obj.nome && obj.name) obj.nome = obj.name;
      if (!obj.id && obj.numero) obj.id = obj.numero;

      if (typeof obj.tipo === "string") {
        const normalized = normalizeKey(obj.tipo);
        if (tipi.has(normalized)) obj.tipo = "item";
        if (normalized === "razza" || normalized === "razze") obj.tipo = "razza";
        if (normalized === "archetipo" || normalized === "classi" || normalized === "classe") {
          obj.tipo = "archetipo";
        }
      } else if (!obj.tipo) {
        const inferred = headers.some((h) => h.includes("razza"))
          ? "razza"
          : headers.some((h) => h.includes("arche")) || headers.some((h) => h.includes("classe"))
            ? "archetipo"
            : "item";
        obj.tipo = inferred;
      }

      return obj;
    });
  } catch (error) {
    console.error("Errore LoaderCSV:", error);
    return [];
  }
}

export function normalizzaRecordDatabase(record: Record<string, unknown>) {
  const tipoBase =
    typeof record.tipo === "string"
      ? record.tipo
      : typeof record.type === "string"
        ? record.type
        : typeof record.category === "string"
          ? record.category
          : "";

  const normalizedTipo = normalizeKey(tipoBase);
  const tipo =
    normalizedTipo === "razza" || normalizedTipo === "razze"
      ? "razza"
      : normalizedTipo === "archetipo" ||
          normalizedTipo === "classe" ||
          normalizedTipo === "classi"
        ? "archetipo"
        : normalizedTipo === "item" || normalizedTipo === "oggetto"
          ? "item"
          : tipoBase || "item";

  return {
    ...record,
    tipo,
    nome:
      typeof record.nome === "string"
        ? record.nome
        : typeof record.name === "string"
          ? record.name
          : "",
  };
}