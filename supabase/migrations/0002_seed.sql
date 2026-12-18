insert into public.certifications(code,name,sort) values
('CC','ISC2 Certified in Cybersecurity',1),('SEC+','CompTIA Security+',2),('CYSA+','CompTIA CySA+',3),('PT+','CompTIA PenTest+',4)
on conflict(code) do nothing;
insert into public.scenarios(cert_code,slug,title,kind,payload,status,reviewed_at) values
('CC','cc-log-bruteforce','Spot the brute force','log',
 '{"prompt":"Highlight every line that shows a brute-force attempt.","lines":["Dec 1 10:01 sshd: Failed password for root from 203.0.113.5","Dec 1 10:01 sshd: Failed password for root from 203.0.113.5","Dec 1 10:02 cron: job ok","Dec 1 10:02 sshd: Failed password for admin from 203.0.113.5"],"answers":[0,1,3],"misconception_tag":"auth-log-reading","explanation":"Repeated failures from one source IP in seconds indicate brute force (MITRE T1110)."}','published',now()),
('CC','cc-policy-least-priv','Least privilege','policy',
 '{"prompt":"A new intern needs read access to one report folder. Pick the policy.","options":["Add to Domain Admins","Read-only on that folder","Share the admin password","Full control on file server"],"answer":1,"misconception_tag":"least-privilege","explanation":"Least privilege grants only the access required."}','published',now()),
('SEC+','sec-cmd-block-ip','Block an attacker IP','command',
 '{"prompt":"Build a Linux command that drops inbound traffic from 203.0.113.5.","tokens":["iptables","-A","INPUT","-s","203.0.113.5","-j","DROP","ACCEPT","-d"],"answer":["iptables","-A","INPUT","-s","203.0.113.5","-j","DROP"],"misconception_tag":"firewall-rules","explanation":"-s matches source; DROP discards silently."}','published',now()),
('SEC+','sec-policy-mfa','Stop credential stuffing','policy',
 '{"prompt":"Which control best reduces credential-stuffing risk?","options":["Longer banner text","MFA","Disable logging","Rotate DNS"],"answer":1,"misconception_tag":"authn-controls","explanation":"MFA defeats reused stolen passwords."}','published',now()),
('CYSA+','cysa-log-beacon','Find the beacon','log',
 '{"prompt":"Highlight proxy lines that look like C2 beaconing.","lines":["10:00:00 GET cdn.example.com/app.js 200","10:05:00 POST 198.51.100.9/up 200 64B","10:10:00 POST 198.51.100.9/up 200 64B","10:15:00 POST 198.51.100.9/up 200 64B"],"answers":[1,2,3],"misconception_tag":"beaconing","explanation":"Fixed-interval, equal-size POSTs to one host suggest beaconing (T1071)."}','published',now()),
('CYSA+','cysa-cmd-grep','Triage with grep','command',
 '{"prompt":"Count failed SSH logins in auth.log.","tokens":["grep","-c","Failed password","/var/log/auth.log","-v","sort"],"answer":["grep","-c","Failed password","/var/log/auth.log"],"misconception_tag":"cli-triage","explanation":"grep -c counts matching lines."}','published',now()),
('PT+','pt-cmd-nmap','Service scan','command',
 '{"prompt":"Scan 10.0.0.5 for service versions on all ports (authorized test).","tokens":["nmap","-sV","-p-","10.0.0.5","-sn","-Pn"],"answer":["nmap","-sV","-p-","10.0.0.5"],"misconception_tag":"recon-flags","explanation":"-sV probes versions, -p- covers all 65535 ports."}','published',now()),
('PT+','pt-policy-roe','Rules of engagement','policy',
 '{"prompt":"You find an out-of-scope host. What do you do?","options":["Test it anyway","Stop and notify the client","Delete logs","Pivot quietly"],"answer":1,"misconception_tag":"scope-roe","explanation":"Stay within the signed scope; report out-of-scope findings."}','published',now())
on conflict(cert_code,slug) do nothing;
