# Portfolio de Marcos Bustamante

Código de [www.marcosbustamantemateo.com](https://www.marcosbustamantemateo.com), en español e inglés. La portada es una fábrica en miniatura que funciona: se puede averiar una máquina, cambiar el color de las piezas y ver cómo cambia el OEE.

La web es HTML ya generado: React compone las páginas al compilar y el navegador solo recibe HTML, CSS y unos 13 KB de JavaScript, sin librerías. No hay base de datos ni servidor propio.

## Ramas

- `development`: el código. Cada push compila, pasa las comprobaciones y publica.
- `master`: la web compilada que sirve GitHub Pages. La escribe GitHub Actions; no se edita a mano.

## Empezar

Necesitas Node 22 o posterior.

```bash
npm ci
npm run dev   # http://localhost:8080
```

| Comando | Qué hace |
| --- | --- |
| `npm run check` | Tipos, lint, compilación y tests. Es lo mismo que ejecuta GitHub Actions |
| `npm run build` / `npm run preview` | Compila en `dist` y lo sirve en local |
| `npm run assets` | Regenera los CV en PDF, las imágenes para redes y los iconos. Compila antes. Usa Chrome; si no lo encuentra, indica la ruta en `CHROME_PATH` |

## Estructura

```
src/data/             Contenido: experiencia, proyectos, formación, testimonios
src/site/             Páginas, estilos y textos de la interfaz (copy.ts)
src/client/           JavaScript de la web
  line.ts             Simulación de la línea de producción, sin nada de dibujo
  solids.ts           Dibuja cajas, cilindros y brazos en 3D sobre un canvas
  factory.ts          Une las dos y atiende al ratón, al dedo y al teclado
  motion.ts           Animaciones al hacer scroll
google-apps-script/   Recibe el formulario: hoja de leads, avisos y respuesta automática
tests/                Tests de la línea, el formulario, el script y la web compilada
```

## Cambiar el contenido

Edita los archivos de `src/data` y haz push a `development`. Si cambian la experiencia o los proyectos, ejecuta también `npm run build && npm run assets` para actualizar los CV.

## Animaciones

Todo lo que entra al bajar sale por el mismo sitio al subir, y vuelve a entrar la próxima vez. Para animar algo nuevo basta con `data-r="left"`, `right`, `up` o `down` en el elemento. Con «reducir movimiento» activado en el sistema, todo aparece quieto y completo.

## Formulario

Lo recibe un script de Google. Se instala una vez, con los pasos de [google-apps-script/README.md](google-apps-script/README.md), y su dirección se pone en `LEADS_URL`, en `src/site/config.ts`. Sin ella, el formulario prepara el mensaje para enviarlo por correo.
