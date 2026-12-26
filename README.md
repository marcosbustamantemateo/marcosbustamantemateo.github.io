# Portfolio de Marcos Bustamante

Código de [www.marcosbustamantemateo.com](https://www.marcosbustamantemateo.com), en español e inglés.

La web pública es HTML ya generado: React compone las páginas al compilar y el navegador solo recibe HTML, CSS y unos 2 KB de JavaScript. El panel de `/admin/` es una aplicación React aparte, con Firebase.

## Ramas

- `development`: el código. Cada push compila, pasa las comprobaciones y publica.
- `master`: la web compilada que sirve GitHub Pages. La escribe GitHub Actions; no se edita a mano.

## Empezar

Necesitas Node 22 o posterior.

```bash
npm ci
cp .env.example .env.local   # datos de tu proyecto de Firebase
npm run dev                  # http://localhost:8080
```

| Comando | Qué hace |
| --- | --- |
| `npm run check` | Tipos, lint, compilación y tests. Es lo mismo que ejecuta GitHub Actions |
| `npm run build` / `npm run preview` | Compila en `dist` y lo sirve en local |
| `npm run assets` | Regenera los CV en PDF y las imágenes para redes. Usa Chrome; si no lo encuentra, indica la ruta en `CHROME_PATH` |
| `npm run content:push` | Sube el contenido del repositorio a Firestore |
| `npm run content:pull` | Trae el contenido de Firestore al repositorio |

## Estructura

```
src/data/     Textos: experiencia, proyectos, formación, testimonios
src/site/     Páginas públicas, estilos y textos de la interfaz (copy.ts)
src/client/   JavaScript de la web: formulario, cookies, menú
src/admin/    Entrada del panel (sus componentes están en src/components)
functions/    Aviso opcional por Telegram
tests/        Tests del formulario, del contenido y de la web compilada
```

## Cambiar el contenido

Edita los archivos de `src/data` y haz push a `development`. Si cambian la experiencia o los proyectos, ejecuta también `npm run assets` para actualizar los CV.

Para hacerlo desde el panel, sube antes una vez el contenido actual:

```bash
ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run content:push
```

A partir de ahí, cada publicación usa lo que haya en Firestore. Los cambios del panel salen en el siguiente push, al lanzar el workflow a mano o en la publicación de cada noche. Estas dos últimas opciones solo funcionan si `development` es la rama por defecto del repositorio.

## Firebase

El formulario guarda los mensajes en Firestore y `firestore.rules` decide quién puede leerlos. Para activarlo:

1. Copia tu UID de Firebase Console > Authentication > Users.
2. Ponlo en `firestore.rules`, en lugar de `PON_AQUI_TU_UID`. Hasta entonces, el panel no podrá leer mensajes ni guardar cambios.
3. Ejecuta `npx firebase-tools deploy --only firestore:rules --project <tu-proyecto>`.

El aviso por Telegram es opcional y se explica en `functions/index.js`. Su token se guarda como secreto de Firebase. Nunca en una variable `VITE_*`, porque esas acaban publicadas en la web.

GitHub Actions necesita como secretos las variables de `.env.example`.
