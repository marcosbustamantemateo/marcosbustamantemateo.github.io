/**
 * Sube el contenido de src/data a Firestore para poder editarlo desde el panel.
 * Sobrescribe los documentos con el mismo id y no borra ninguno.
 *
 * Necesita la cuenta del panel:  ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run content:push
 */
import { readFileSync } from "node:fs";
import { config } from "dotenv";
import { initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword } from "firebase/auth";
import { doc, getFirestore, writeBatch } from "firebase/firestore";

config({ path: ".env.local", quiet: true });

const { ADMIN_EMAIL, ADMIN_PASSWORD, VITE_FIREBASE_API_KEY, VITE_FIREBASE_AUTH_DOMAIN, VITE_FIREBASE_PROJECT_ID } = process.env;
if (!ADMIN_EMAIL || !ADMIN_PASSWORD || !VITE_FIREBASE_API_KEY || !VITE_FIREBASE_PROJECT_ID) {
  console.error("Faltan ADMIN_EMAIL, ADMIN_PASSWORD o las variables VITE_FIREBASE_* de .env.local.");
  process.exit(1);
}

const read = (name: string) => JSON.parse(readFileSync(`src/data/${name}.json`, "utf8"));
const collections: Record<string, { id: string }[]> = {
  workExperience: read("workExperience"),
  education: read("education"),
  programmingLanguages: read("languages"),
  testimonials: read("testimonials"),
  technologyCategories: read("technologyCategories"),
  projects: read("projects"),
};

const app = initializeApp({
  apiKey: VITE_FIREBASE_API_KEY,
  authDomain: VITE_FIREBASE_AUTH_DOMAIN,
  projectId: VITE_FIREBASE_PROJECT_ID,
});
await signInWithEmailAndPassword(getAuth(app), ADMIN_EMAIL, ADMIN_PASSWORD);

const db = getFirestore(app);
const batch = writeBatch(db); // Todo o nada.
batch.set(doc(db, "aboutMe", "profile"), read("aboutMe"));
batch.set(doc(db, "config", "projectSettings"), read("siteConfig"), { merge: true });
for (const [name, items] of Object.entries(collections)) {
  for (const item of items) batch.set(doc(db, name, item.id), item);
}
await batch.commit();
console.log("Contenido subido. Desde ahora el panel vuelve a mandar sobre los textos de la web.");
process.exit(0);
