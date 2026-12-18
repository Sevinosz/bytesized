// Built-in, human-reviewed sample incidents. Shown when Supabase is empty, unreachable, or not configured.
// Ids start with "seed-" so progress on them stays on-device and never hits Postgres UUID columns.
export type Seed = { id: string; slug: string; cert_code: "CC" | "SEC+" | "CYSA+" | "PT+"; title: string; kind: "log" | "command" | "policy"; status: "published"; payload: any };
type Cert = Seed["cert_code"];
const mk = (cert_code: Cert, slug: string, title: string, kind: Seed["kind"], payload: any): Seed => ({ id: "seed-" + slug, slug, cert_code, title, kind, status: "published", payload });
const L = (c: Cert, s: string, t: string, prompt: string, lines: string[], answers: number[], tag: string, explanation: string) => mk(c, s, t, "log", { prompt, lines, answers, misconception_tag: tag, explanation });
const C = (c: Cert, s: string, t: string, prompt: string, tokens: string[], answer: string[], tag: string, explanation: string) => mk(c, s, t, "command", { prompt, tokens, answer, misconception_tag: tag, explanation });
const P = (c: Cert, s: string, t: string, prompt: string, options: string[], answer: number, tag: string, explanation: string) => mk(c, s, t, "policy", { prompt, options, answer, misconception_tag: tag, explanation });

export const SEED_SCENARIOS: Seed[] = [
  L("CC", "cc-badge-after-hours", "Server room at 2 a.m.", "Highlight the badge events that suggest tailgating or misuse.",
    ["08:58 DOOR-A badge 4411 (J. Reyes) GRANTED", "09:01 DOOR-A badge 4411 (J. Reyes) GRANTED", "02:14 SERVER-RM badge 3090 (contractor) GRANTED", "02:15 SERVER-RM door held open 41s, 2 people detected", "09:30 DOOR-B badge 5120 (M. Cruz) GRANTED"],
    [2, 3], "physical-access", "A contractor badge at 2 a.m. plus a door held open for a second person points to tailgating. Physical controls are part of access control."),
  P("CC", "cc-ransomware-first-move", "Ransom note on a laptop", "An employee reports a ransom note on their laptop. What is the best first action?",
    ["Pay quickly to restore files", "Isolate the device from the network and report to the incident response team", "Reboot to clear the message", "Delete the note and continue working"], 1, "incident-response",
    "Containment comes first: isolate to stop spread, then report so responders can preserve evidence."),
  P("CC", "cc-public-bucket", "Customer data in a public bucket", "A storage bucket holding customer records is publicly readable. Which security property failed?",
    ["Availability", "Confidentiality", "Integrity", "Non-repudiation"], 1, "cia-triad", "Unauthorized disclosure is a confidentiality failure. Integrity covers unauthorized changes; availability covers access when needed."),

  L("SEC+", "sec-sqli-web-log", "Odd requests on the shop site", "Highlight the web log lines that show SQL injection attempts.",
    ["GET /products?id=12 200 1.2KB", "GET /products?id=12' OR '1'='1 -- 200 84KB", "GET /search?q=running+shoes 200 3KB", "GET /login?user=admin'-- 500 0.4KB"],
    [1, 3], "injection-attacks", "Quote characters and always-true clauses inside parameters are classic SQL injection (OWASP A03). Parameterized queries are the fix."),
  C("SEC+", "sec-verify-hash", "Verify the download", "Build the command that checks files against a SHA-256 checksum list.",
    ["sha256sum", "-c", "checksums.txt", "md5sum", "-a"], ["sha256sum", "-c", "checksums.txt"], "integrity-verification", "sha256sum -c reads the list and compares digests. Integrity checks use strong hashes; MD5 is broken for this purpose."),
  P("SEC+", "sec-ceo-wire", "Urgent wire request", "Finance gets an email from a look-alike of the CEO's domain demanding an urgent wire. What is the best response?",
    ["Reply and ask if it is real", "Verify through a known phone number and report it as phishing", "Forward it to the team to decide", "Send half now and the rest later"], 1, "social-engineering", "Verify out-of-band using contact details you already trust, and never reply to the suspect thread."),

  L("CYSA+", "cysa-success-after-failures", "Login success after failures", "Highlight the lines showing the account was likely compromised.",
    ["Failed password for svc-backup from 198.51.100.23", "Failed password for svc-backup from 198.51.100.23", "Failed password for svc-backup from 198.51.100.23", "Accepted password for svc-backup from 198.51.100.23", "sudo: svc-backup : COMMAND=/bin/bash", "cron: nightly backup complete"],
    [3, 4], "credential-compromise", "A success right after repeated failures from one IP, followed by an unexpected root shell, indicates a guessed password and privilege escalation (MITRE T1110, T1548)."),
  C("CYSA+", "cysa-capture-host", "Capture one host's traffic", "Capture traffic to and from 198.51.100.9 on eth0 with no name resolution.",
    ["tcpdump", "-nn", "-i", "eth0", "host", "198.51.100.9", "-w", "-v"], ["tcpdump", "-nn", "-i", "eth0", "host", "198.51.100.9"], "cli-triage", "-nn skips DNS and port lookups, -i picks the interface, and the host filter limits capture to that address."),
  P("CYSA+", "cysa-alert-priority", "Two alerts, one analyst", "Alert A: a vulnerability scanner hit a lab VM. Alert B: EDR shows credential dumping on a domain controller. What do you triage first?",
    ["Alert A, it arrived first", "Alert B, a high-impact asset with active attacker behavior", "Neither, wait for more data", "Close both as false positives"], 1, "triage-prioritization", "Prioritize by asset criticality and evidence of active adversary behavior, not arrival order."),

  L("PT+", "pt-out-of-scope-hosts", "Hosts outside the scope", "The signed scope is 10.10.5.0/24. Highlight the hosts you must NOT test.",
    ["10.10.5.14 alive", "10.10.5.31 alive", "10.10.7.2 alive", "10.10.5.77 alive", "192.168.1.1 alive"], [2, 4], "scope-roe", "Only 10.10.5.0/24 is authorized. Hosts outside it are off limits even when reachable."),
  C("PT+", "pt-list-smb-shares", "List shares on an authorized host", "Build the command that lists SMB shares on 10.10.5.14 using a null session.",
    ["smbclient", "-L", "//10.10.5.14", "-N", "-U", "admin"], ["smbclient", "-L", "//10.10.5.14", "-N"], "enumeration", "-L lists shares and -N suppresses the password prompt, which tests for anonymous access."),
  P("PT+", "pt-found-pii", "You found real customer data", "During an authorized test you access real customer PII. What do you do?",
    ["Include it in the report as proof", "Stop, minimize exposure, handle it per the rules of engagement, and notify the client contact", "Keep a copy for later analysis", "Post it in the team chat"], 1, "data-handling-roe", "Prove access with minimal evidence, protect any data you touched, and follow the rules of engagement for notification."),
];
