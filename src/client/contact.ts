/**
 * Formulario de contacto. Lo recibe un script de Google (google-apps-script/), que valida cada campo otra vez:
 * lo de aquí es solo ayuda para quien escribe. Sin script instalado, o si falla, se ofrece el correo ya escrito.
 */
export type Fields = { kind: string; name: string; email: string; message: string };
type Sent = { ok: boolean; error?: string } | null;

export function validate({ kind, name, email, message }: Fields): (keyof Fields)[] {
  const invalid: (keyof Fields)[] = [];
  if (!kind) invalid.push("kind");
  if (name.length < 2) invalid.push("name");
  if (!/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]{2,}$/.test(email)) invalid.push("email");
  if (message.length < 10) invalid.push("message");
  return invalid;
}

/** Enlaces con el mensaje ya escrito, para enviarlo desde el correo de cada uno. */
export function mailLinks(to: string, subject: string, { name, email, message }: Fields) {
  const body = encodeURIComponent(`${message}\n\n${name}\n${email}`), title = encodeURIComponent(subject);
  return {
    gmail: `https://mail.google.com/mail/?view=cm&to=${encodeURIComponent(to)}&su=${title}&body=${body}`,
    mail: `mailto:${to}?subject=${title}&body=${body}`,
  };
}

async function send(url: string, body: object) {
  // text/plain evita la consulta previa (CORS) que Apps Script no sabe contestar.
  const response = await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(body), signal: AbortSignal.timeout(25_000) });
  const data = (await response.json().catch(() => null)) as Sent;
  // Apps Script responde 200 aunque algo falle: solo cuenta { ok: true }.
  if (!data?.ok) throw new Error(data?.error ?? String(response.status));
}

export function setupContactForm(form: HTMLFormElement, onSent: () => void) {
  const messages = JSON.parse(form.dataset.messages!) as Record<string, string>;
  const { url = "", lang = "es", email: to = "" } = form.dataset;
  const status = form.querySelector<HTMLElement>("#form-status")!, parcel = document.getElementById("parcel")!;
  const button = form.querySelector<HTMLButtonElement>("button[type=submit]")!, byMail = form.querySelector<HTMLElement>("#form-mail")!;
  const input = (name: string) => form.elements.namedItem(name) as HTMLInputElement | RadioNodeList;
  const text = (name: string) => (input(name) as { value: string }).value.trim();
  const read = (): Fields => ({ kind: text("kind"), name: text("name"), email: text("email"), message: text("message") });
  const opened = Date.now();

  const focusable = (name: string) => (name === "kind" ? form.querySelector<HTMLInputElement>("[name=kind]")! : (input(name) as HTMLInputElement));
  const showErrors = (invalid: string[], only?: string) => {
    for (const name of only ? [only] : ["kind", "name", "email", "message"]) {
      const bad = invalid.includes(name);
      (name === "kind" ? form.querySelector("fieldset")! : focusable(name)).setAttribute(name === "kind" ? "data-invalid" : "aria-invalid", String(bad));
      form.querySelector(`#${name}-error`)!.textContent = bad ? messages[name] : "";
    }
  };
  const failed = (name: string) => form.querySelector(`#${name}-error`)?.textContent !== "";

  /** La caja se monta con lo que se va escribiendo. */
  const build = () => {
    const fields = read(), invalid = validate(fields);
    parcel.dataset.kind = fields.kind;
    parcel.querySelector("[data-name]")!.textContent = fields.name.slice(0, 18) || "…";
    parcel.classList.toggle("has-mail", !invalid.includes("email"));
    parcel.style.setProperty("--full", String(Math.min(1, fields.message.length / 80)));
  };
  const offerMail = (message: string, fields: Fields) => {
    const label = form.querySelector<HTMLInputElement>("[name=kind]:checked")?.dataset.label;
    const links = mailLinks(to, `${messages.subject}: ${label}`, fields);
    for (const a of byMail.querySelectorAll("a")) a.href = links[a.dataset.via as keyof typeof links];
    status.textContent = message;
    byMail.hidden = false;
    // En una pantalla baja, el paso que falta quedaría fuera de la vista.
    byMail.scrollIntoView({ block: "center" });
  };

  form.noValidate = true;
  button.disabled = false;
  // Una vez marcado un error, se revisa mientras se escribe para que desaparezca al corregirlo.
  form.addEventListener("input", (event) => {
    const { name } = event.target as HTMLInputElement;
    parcel.classList.remove("is-sent", "is-closed");
    build();
    // Si se cambia algo, los enlaces ya preparados llevarían el texto anterior.
    if (!byMail.hidden) { byMail.hidden = true; status.textContent = ""; }
    if (name !== "website" && failed(name)) showErrors(validate(read()), name);
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (button.disabled) return;
    const fields = read(), invalid = validate(fields);
    showErrors(invalid);
    status.textContent = "";
    byMail.hidden = true;
    if (invalid.length) return focusable(invalid[0]).focus();
    if (!url) { parcel.classList.add("is-closed"); return offerMail(messages.ready, fields); }

    button.disabled = true;
    parcel.classList.add("is-closed");
    status.textContent = messages.sending;
    try {
      await send(url, { ...fields, lang, website: text("website"), seconds: Math.round((Date.now() - opened) / 1000) });
      parcel.classList.add("is-sent");
      form.reset();
      status.textContent = messages.sent;
      onSent();
    } catch (error) {
      console.error("Formulario de contacto:", error);
      parcel.classList.remove("is-closed");
      offerMail(messages.failed, fields);
    } finally {
      button.disabled = false;
    }
  });
  build();
}
