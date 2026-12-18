export const TRACKS = [
  { code: "CC", name: "ISC2 Certified in Cybersecurity", blurb: "Access control, incident response, security principles.", color: "#0e7c86" },
  { code: "SEC+", name: "CompTIA Security+", blurb: "Threats, controls, architecture and operations.", color: "#3b4cca" },
  { code: "CYSA+", name: "CompTIA CySA+", blurb: "Log triage, detection and analysis.", color: "#a15c00" },
  { code: "PT+", name: "CompTIA PenTest+", blurb: "Recon and testing inside the rules of engagement.", color: "#b4236b" },
] as const;
export const KIND_LABEL: Record<string, string> = { log: "Log highlight", command: "Command builder", policy: "Policy choice" };
export const btn = "min-h-11 px-4 border-2 border-ink font-bold";
