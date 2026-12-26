/**
 * Formulario de contacto. Escribe directamente en Firestore por REST, sin SDK
 * (el SDK pesa más que el resto de la web). Las reglas de firestore.rules validan
 * cada campo en el servidor; lo de aquí es solo ayuda para quien escribe.
 */
type Fields = { name: string; email: string; message: string };

export function validate({ name, email, message }: Fields): (keyof Fields)[] {
  const invalid: (keyof Fields)[] = [];
  if (name.length < 2) invalid.push("name");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) invalid.push("email");
  if (message.length < 10) invalid.push("message");
  return invalid;
}

export function buildWrite(project: string, id: string, { name, email, message }: Fields) {
  const text = (stringValue: string) => ({ stringValue });
  return {
    writes: [
      {
        update: {
          name: `projects/${project}/databases/(default)/documents/messages/${id}`,
          fields: {
            name: text(name),
            email: text(email),
            subject: text("Contacto desde la web"),
            message: text(message),
            read: { booleanValue: false },
          },
        },
        updateTransforms: [{ fieldPath: "createdAt", setToServerValue: "REQUEST_TIME" }],
        currentDocument: { exists: false },
      },
    ],
  };
}

async function send(fields: Fields) {
  const project = import.meta.env.VITE_FIREBASE_PROJECT_ID;
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
  if (!project || !apiKey) throw new Error("Firebase no está configurado");
  const id = crypto.randomUUID().replace(/-/g, "");
  const response = await fetch(
    `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents:commit?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildWrite(project, id, fields)),
      signal: AbortSignal.timeout(12_000),
    },
  );
  if (!response.ok) throw new Error(`Firestore respondió ${response.status}`);
}

export function setupContactForm(form: HTMLFormElement, onSent: () => void) {
  const messages = JSON.parse(form.dataset.messages!) as Record<string, string>;
  const status = form.querySelector<HTMLElement>("#form-status")!;
  const button = form.querySelector("button")!;
  const input = (name: string) => form.elements.namedItem(name) as HTMLInputElement;
  const read = (): Fields => ({
    name: input("name").value.trim(),
    email: input("email").value.trim(),
    message: input("message").value.trim(),
  });
  const showErrors = (invalid: string[], only?: string) => {
    for (const name of only ? [only] : ["name", "email", "message"]) {
      const bad = invalid.includes(name);
      input(name).setAttribute("aria-invalid", String(bad));
      form.querySelector(`#${name}-error`)!.textContent = bad ? messages[name] : "";
    }
  };

  form.noValidate = true;
  button.disabled = false;
  // Una vez marcado un error, se revisa mientras se escribe para que desaparezca al corregirlo.
  form.addEventListener("input", (event) => {
    const { name } = event.target as HTMLInputElement;
    if (input(name)?.getAttribute("aria-invalid") === "true") showErrors(validate(read()), name);
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (button.disabled) return;
    const fields = read();
    const invalid = validate(fields);
    showErrors(invalid);
    status.textContent = "";
    if (invalid.length) return input(invalid[0]).focus();

    button.disabled = true;
    status.textContent = messages.sending;
    try {
      // El campo trampa solo lo rellenan los bots: se les responde igual, sin guardar nada.
      if (!input("website").value) await send(fields);
      form.reset();
      status.textContent = messages.sent;
      onSent();
    } catch (error) {
      console.error("Formulario de contacto:", error);
      const link = document.createElement("a");
      const body = `${fields.message}\n\n${fields.name}\n${fields.email}`;
      link.href = `mailto:${form.dataset.email}?subject=${encodeURIComponent("Contacto desde la web")}&body=${encodeURIComponent(body)}`;
      link.textContent = messages.failedLink;
      status.replaceChildren(`${messages.failed} `, link, ".");
    } finally {
      button.disabled = false;
    }
  });
}
