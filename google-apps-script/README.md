# Formulario del portfolio: hoja de leads, avisos y respuesta automática

Cuando alguien envía el formulario, este script:

1. Apunta una fila en la pestaña **Leads**, con su estado (Nueva, Respondida, Propuesta enviada, Ganada, Descartada).
2. Crea el contacto en Google, si no existe.
3. Te avisa por correo. Si respondes a ese correo, le escribes a la persona.
4. Avisa por Telegram, si lo activas.
5. Contesta a quien escribe, en español o en inglés, con el texto de la pestaña **Plantillas**.

Cada mañana te recuerda los leads que llevan más de un día en «Nueva».

## Instalarlo (unos 5 minutos)

1. Abre [script.new](https://script.new) con la cuenta de Google en la que quieres recibir los mensajes.
2. Borra lo que haya y pega el contenido de `Code.gs`.
3. En **Configuración del proyecto** (la rueda), marca **Mostrar el archivo de manifiesto «appsscript.json»**. Vuelve al editor, abre ese archivo y sustituye su contenido por el de `appsscript.json`.
4. Guarda, elige la función `configurar` y pulsa **Ejecutar**. Google pedirá permisos y avisará de que la aplicación no está verificada, porque es tuya: **Configuración avanzada > Ir a (nombre del proyecto)**. Crea en tu Drive la hoja «Portfolio: leads», que solo ves tú; su enlace sale en el registro.
5. Ejecuta `probar`. Deben aparecer una fila en la hoja y dos correos en tu bandeja. Borra la fila y el contacto de prueba.
6. **Implementar > Nueva implementación > Aplicación web**. Ejecutar como: **tú**. Quién tiene acceso: **Cualquier usuario**. Copia la dirección, que termina en `/exec`.
7. Pega esa dirección en `LEADS_URL`, en `src/site/config.ts`, y haz push a `development`. La dirección es pública: no es una clave.

Mientras `LEADS_URL` esté vacía, el formulario prepara el mensaje para enviarlo desde Gmail o desde el correo de quien escribe. Lo mismo ocurre si el script falla.

## Telegram (opcional)

1. En **Configuración del proyecto > Propiedades del script**, añade `TELEGRAM_TOKEN` con la clave de tu bot. No la pegues en el código.
2. Escríbele «hola» al bot y ejecuta `conectarTelegram`.

## Cambiar algo

- **Texto de la respuesta**: pestaña **Plantillas** de la hoja. No hace falta tocar el código.
- **Correo que recibe los avisos**: propiedad `AVISAR_A`.
- **Ver los correos sin enviar nada a nadie más**: ejecuta `verCorreos`.
- **Código**: pega la versión nueva y ve a **Implementar > Gestionar implementaciones > Editar > Nueva versión**. Si creas otra implementación, cambia la dirección.

## Límites

La dirección es pública, así que el script comprueba cada campo, descarta robots y duplicados, y acepta como mucho 15 mensajes por hora y 50 al día. Envía hasta 40 respuestas automáticas al día y una por dirección cada seis horas. Al llegar al límite, la web ofrece escribir por correo.
