/**
 * Trae el contenido del panel (Firestore) a src/data antes de compilar.
 *
 * Solo lo hace si config/projectSettings tiene un contentVersion igual o mayor que
 * el de src/data/siteConfig.json. Así, un Firestore con textos antiguos no pisa los
 * del repositorio: primero hay que subirlos con `npm run content:push`.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { config } from "dotenv";
import { decodeFields, type FirestoreValue } from "./firestore-rest.ts";

config({ path: ".env.local", quiet: true });

const COLLECTIONS = {
  workExperience: "workExperience",
  education: "education",
  programmingLanguages: "languages",
  testimonials: "testimonials",
  technologyCategories: "technologyCategories",
  projects: "projects",
};

const project = process.env.VITE_FIREBASE_PROJECT_ID;
const key = process.env.VITE_FIREBASE_API_KEY ?? "";
const file = (name: string) => `src/data/${name}.json`;
const local = JSON.parse(readFileSync(file("siteConfig"), "utf8"));

type Doc = { name: string; fields?: Record<string, FirestoreValue> };

async function get<T>(path: string): Promise<T> {
  const url = `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents/${path}${path.includes("?") ? "&" : "?"}key=${key}`;
  const response = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
  return (await response.json()) as T;
}

async function pull() {
  if (!project) return console.log("Sin VITE_FIREBASE_PROJECT_ID: se usa el contenido del repositorio.");

  const settings = decodeFields((await get<Doc>("config/projectSettings")).fields);
  if (!(Number(settings.contentVersion) >= local.contentVersion)) {
    return console.log("Firestore tiene contenido antiguo: se usa el del repositorio (ver npm run content:push).");
  }

  const output: Record<string, unknown> = {
    siteConfig: settings,
    aboutMe: decodeFields((await get<Doc>("aboutMe/profile")).fields),
  };
  for (const [collection, name] of Object.entries(COLLECTIONS)) {
    const { documents = [] } = await get<{ documents?: Doc[] }>(`${collection}?pageSize=300`);
    if (documents.length === 0) throw new Error(`${collection} está vacía`);
    output[name] = documents.map((d) => ({ ...decodeFields(d.fields), id: d.name.split("/").pop() }));
  }
  // Se escribe al final: o entra todo el contenido o no entra nada.
  for (const [name, data] of Object.entries(output)) writeFileSync(file(name), JSON.stringify(data, null, 2) + "\n");
  console.log("Contenido actualizado desde Firestore.");
}

pull().catch((error) => {
  console.warn(`No se ha podido leer Firestore (${error.message}): se usa el contenido del repositorio.`);
});
