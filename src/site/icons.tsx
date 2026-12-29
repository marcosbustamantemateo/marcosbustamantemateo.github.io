/** Iconos de tecnologías (public/images/tech.svg) y, para lo que no tiene marca, los de Lucide. */
import {
  AppWindow, Cable, Database, Factory, FlaskConical, EthernetPort, GitBranch, Kanban, KeyRound, Layers, Monitor, Network, Radio, Rocket, Server, Smartphone,
  Webhook, Workflow, Wrench, type LucideIcon,
} from "lucide-react";

/** Marca y color. Los colores muy claros se oscurecen para que se vean sobre blanco. */
const BRANDS: Record<string, [id: string, color: string]> = {
  "C#": ["csharp", "#512BD4"], ".NET": ["dotnet", "#512BD4"], "ASP.NET": ["dotnet", "#512BD4"], "ASP.NET Core": ["dotnet", "#512BD4"],
  "Entity Framework": ["dotnet", "#512BD4"], ".NET MAUI": ["dotnet", "#512BD4"], Java: ["openjdk", "#437291"], "Java EE": ["openjdk", "#437291"],
  JavaScript: ["javascript", "#B89B00"], TypeScript: ["typescript", "#3178C6"], Python: ["python", "#3776AB"],
  "Spring Boot": ["springboot", "#4E9A25"], "Spring MVC": ["spring", "#4E9A25"], Hibernate: ["hibernate", "#59666C"],
  "Node.js": ["nodedotjs", "#339933"], Django: ["django", "#0C4B33"], GraphQL: ["graphql", "#E10098"], WebSockets: ["socketdotio", "#171437"],
  "Microsoft Azure": ["microsoftazure", "#0078D4"], "Azure Functions": ["azurefunctions", "#0062AD"], Docker: ["docker", "#2496ED"],
  Kubernetes: ["kubernetes", "#326CE5"], "CI/CD": ["githubactions", "#2088FF"], "Microsoft SQL Server": ["microsoftsqlserver", "#CC2927"],
  Oracle: ["oracle", "#F80000"], MySQL: ["mysql", "#4479A1"], DB2: ["ibm", "#052FAD"], MongoDB: ["mongodb", "#47A248"],
  React: ["react", "#0B8FB3"], "React.js": ["react", "#0B8FB3"], Redux: ["redux", "#764ABC"], Angular: ["angular", "#DD0031"],
  Svelte: ["svelte", "#FF3E00"], HTML: ["html5", "#E34F26"], CSS: ["css3", "#1572B6"], jQuery: ["jquery", "#0769AD"],
  Xamarin: ["xamarin", "#3498DB"], Android: ["android", "#1F9D57"], "Windows Forms": ["windows", "#0078D4"],
  JUnit: ["junit5", "#25A162"], Git: ["git", "#F05032"], GitHub: ["github", "#181717"], GitLab: ["gitlab", "#FC6D26"],
  "Azure DevOps": ["azuredevops", "#0078D7"], Postman: ["postman", "#FF6C37"], Maven: ["apachemaven", "#C71A36"],
  Gatsby: ["gatsby", "#663399"], Leaflet: ["leaflet", "#199900"], Vite: ["vite", "#646CFF"], "Tailwind CSS": ["tailwindcss", "#0891B2"],
  Siemens: ["siemens", "#007a7a"], "Rockwell Automation": ["rockwell", "#CE1126"], Zebra: ["zebra", "#171437"],
  "Microsoft Power BI": ["powerbi", "#A87B00"], "Azure Databricks": ["databricks", "#FF3621"],
};

const GENERIC: Record<string, LucideIcon> = {
  REST: Webhook, gRPC: Cable, SignalR: Radio, "App Service": AppWindow, "Key Vault": KeyRound, Mockito: FlaskConical, TDD: FlaskConical,
  Scrum: Kanban, "Team Foundation Server (TFS)": GitBranch, "Azure Data Factory": Workflow, SQL: Database,
  "MES/MOM": Factory, OPC: Network, Modbus: EthernetPort,
};

/** Un icono por cada tipo de tecnología del contenido. */
export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  industry: Factory, backend: Server, communication: Webhook, cloud: Rocket, database: Database, frontend: Monitor, mobile: Smartphone,
  testing: FlaskConical, versionControl: GitBranch, tools: Wrench,
};

const SHORT: Record<string, string> = {
  "Team Foundation Server (TFS)": "TFS", "Microsoft SQL Server": "SQL Server", "Microsoft Azure": "Azure", "Microsoft Power BI": "Power BI",
  "Azure Databricks": "Databricks", "Azure Data Factory": "Data Factory", "Entity Framework": "EF Core", "React.js": "React",
};
export const shortName = (name: string) => SHORT[name] ?? name;

/** Logotipos que ya son el nombre escrito: van a lo ancho, sin repetirlo al lado. */
const WORDMARKS: Record<string, string> = { siemens: "0 9 24 6", zebra: "0 8 24 8" };
export const isWordmark = (name: string) => (BRANDS[name]?.[0] ?? "") in WORDMARKS;

export function BrandIcon({ id, color }: { id: string; color?: string }) {
  return <svg className={id in WORDMARKS ? "icon is-wide" : "icon"} viewBox={WORDMARKS[id] ?? "0 0 24 24"} fill={color ?? "currentColor"} aria-hidden="true"><use href={`/images/tech.svg#${id}`} width="24" height="24" /></svg>;
}

export function TechIcon({ name }: { name: string }) {
  const brand = BRANDS[name];
  if (brand) return <BrandIcon id={brand[0]} color={brand[1]} />;
  const Generic = GENERIC[name] ?? Layers;
  return <Generic className="icon" aria-hidden="true" />;
}

/** Tecnologías con su icono, sin repetir. */
export function TechList({ names, className = "tech" }: { names: string[]; className?: string }) {
  return (
    <ul className={className}>
      {[...new Set(names)].map((name) => <li key={name}><TechIcon name={name} />{shortName(name)}</li>)}
    </ul>
  );
}
