(() => {
  "use strict";
  const storageKey = "cyberEpistemology.incidentResponse";
  const phaseLabels = { contain: "Contain", investigate: "Investigate", recover: "Recover", report: "Report and learn" };
  const phaseOrder = ["contain", "investigate", "recover", "report"];
  const audienceLabels = { everyday: "Everyday users", professional: "Professionals" };
  const link = (label, path) => ({ label, path });
  const command = (shell, code) => ({ shell, code });
  const step = (id, text, extras = {}) => ({ id, text, links: extras.links || [], commands: extras.commands || [] });
  const pages = {
    incidentPlan: link("Personal Security: If You Clicked Something", "Data/Maximum_Security.html#incident-plan"),
    phishing: link("Personal Security: Phishing", "Data/Maximum_Security.html#phishing"),
    passwords: link("Personal Security: Passwords", "Data/Maximum_Security.html#passwords"),
    passkeys: link("Personal Security: MFA and Passkeys", "Data/Maximum_Security.html#mfa-passkeys"),
    browsers: link("Personal Security: Browsers and Extensions", "Data/Maximum_Security.html#browsers"),
    backups: link("Personal Security: Backups", "Data/Maximum_Security.html#backups-encryption"),
    mobile: link("Personal Security: Mobile Devices", "Data/Maximum_Security.html#mobile"),
    devices: link("Personal Security: Devices and Updates", "Data/Maximum_Security.html#devices-updates"),
    smallTeam: link("Personal Security: Small Team Basics", "Data/Maximum_Security.html#small-team"),
    quickCommands: link("Personal Security: Quick Commands", "Data/Maximum_Security.html#quick-commands"),
    checkReport: link("Personal Security: Check and Report", "Data/Maximum_Security.html#check-report"),
    windowsTriage: link("Windows 11: Triage Commands", "Data/OS/Windows_11.html#triage-commands"),
    windowsPersistence: link("Windows 11: Persistence", "Data/OS/Windows_11.html#persistence"),
    windowsLogs: link("Windows 11: Logs and Artifacts", "Data/OS/Windows_11.html#logs-artifacts"),
    windowsServerTriage: link("Windows Server: Triage Commands", "Data/OS/Windows_Server.html#triage-commands"),
    ubuntuTriage: link("Ubuntu Server: Triage Commands", "Data/OS/Ubuntu_Server.html#triage-commands"),
    ubuntuPersistence: link("Ubuntu Server: Persistence", "Data/OS/Ubuntu_Server.html#persistence"),
    ubuntuLogs: link("Ubuntu Server: Logs and Artifacts", "Data/OS/Ubuntu_Server.html#logs-artifacts"),
    ubuntuSecrets: link("Ubuntu Server: Credentials and Secrets", "Data/OS/Ubuntu_Server.html#credentials-secrets"),
    macTriage: link("macOS: Triage Commands", "Data/OS/macOS.html#triage-commands"),
    androidHardening: link("Android: Hardening", "Data/OS/Android.html#hardening"),
    iosHardening: link("iOS: Hardening", "Data/OS/IOS.html#hardening"),
    powerShellTriage: link("PowerShell: Security and Triage", "Data/Commands/PS.html#security-and-triage"),
    powerShellEvents: link("PowerShell: Event Logs", "Data/Commands/PS.html#event-logs"),
    powerShellGraph: link("PowerShell: Microsoft Graph", "Data/Commands/PS.html#microsoft-graph"),
    bashForensics: link("Bash: Security and Forensics", "Data/Commands/Bash.html#security-and-forensics"),
    macIncident: link("macOS Terminal: Incident Response Checks", "Data/Commands/macOS.html#incident-response"),
    cloudLogs: link("Cloud Security: Where Logs Live", "Data/Guides/Cloud_Security.html#where-logs-live"),
    cloudMisconfigurations: link("Cloud Security: Common Misconfigurations", "Data/Guides/Cloud_Security.html#misconfigurations"),
    cloudHardening: link("Cloud Security: Hardening Checklist", "Data/Guides/Cloud_Security.html#hardening"),
    beaconing: link("Wireshark Filters: Beaconing and C2", "Data/Guides/Wireshark_Filters.html#beaconing-c2"),
    volatility: link("Glossary: Order of volatility", "Data/Glossary.html#term-order-of-volatility"),
    chainOfCustody: link("Glossary: Chain of custody", "Data/Glossary.html#term-chain-of-custody"),
    hashGenerator: link("Utilities: Hash Generator", "Data/Utilities.html#hash-generator"),
    defang: link("Utilities: Defang and Refang", "Data/Utilities.html#defang-refang")
  };
  const playbooks = [
    { id: "phishing-link", audience: "everyday", title: "Clicked a phishing link", summary: "You opened a link in a suspicious email, text or chat message. Use this when you did not type anything, or you are not sure what happened.", phases: {
      contain: [
        step("close-page", "Close the page. Do not type passwords, codes or card details, and do not allow notifications."),
        step("leave-download", "If a file was downloaded, do not open it. If the page asked you to paste or run something, do not do it."),
        step("disconnect-if-opened", "If you did open a file or install something, turn off Wi-Fi or unplug the network cable and switch to the Suspected malware at home playbook.")
      ],
      investigate: [
        step("write-down", "Write down the time, the sender, the link address and exactly what you clicked. Screenshot the message. Use the notes box below."),
        step("check-link", "Check the link on a scanner such as urlscan.io or VirusTotal instead of opening it again. Skip this if the link contains a personal token or your email address.", { links: [pages.checkReport, pages.defang] }),
        step("check-downloads", "Look at the Downloads folder and the browser download list for files from that minute."),
        step("check-browser", "Check the browser for extensions and notification permissions that you did not add.", { links: [pages.browsers] })
      ],
      recover: [
        step("delete-download", "Delete any downloaded file you did not open, and empty the recycle bin or trash."),
        step("scan", "Run a full antivirus scan and let it finish.", { links: [pages.quickCommands], commands: [command("PowerShell", "Get-MpComputerStatus | Select-Object RealTimeProtectionEnabled, AntivirusSignatureLastUpdated")] }),
        step("update", "Install waiting browser and system updates, then restart.", { links: [pages.devices] }),
        step("password-doubt", "If there is any chance you typed a password, follow the Typed a password into a fake site playbook now.")
      ],
      report: [
        step("report-message", "Report the message with the Report phishing or Report junk button in your mail or chat app, then delete it.", { links: [pages.phishing] }),
        step("tell-work", "On a work device or account, tell your IT or security team now, even if nothing seems wrong."),
        step("warn-sender", "If the message came from someone you know, tell them through another channel that their account may be compromised."),
        step("learn", "Note what made the message convincing, and turn on a passkey or MFA for the account it imitated.", { links: [pages.passkeys] })
      ]
    } },
    { id: "fake-site-password", audience: "everyday", title: "Typed a password into a fake site", summary: "You entered a password, a one-time code or card details on a page you no longer trust. Assume the attacker has them and is already trying them.", phases: {
      contain: [
        step("change-password", "On a device you trust, open the real site by typing its address or using its app, and change the password now."),
        step("sign-out-everywhere", "Use the option to sign out of all devices or sessions, so a stolen session stops working."),
        step("deny-prompts", "Deny every sign-in prompt you did not start, and never give a code to anyone who calls or messages."),
        step("reused-passwords", "Change the password on every other account that used the same or a similar one. Start with email.", { links: [pages.passwords] }),
        step("call-bank", "If you entered card or bank details, call your bank with the number on the card or in the official app.")
      ],
      investigate: [
        step("recent-activity", "Open the account security page and review recent sign-ins and devices for places and devices you do not know."),
        step("mfa-methods", "Check for MFA methods, recovery email addresses and phone numbers that you did not add."),
        step("mail-rules", "For an email account, check forwarding, filters or rules, delegated access and app passwords."),
        step("connected-apps", "Review connected apps and Sign in with grants, and remove the ones you do not recognise."),
        step("check-actions", "Look for sent messages, posts, orders or payments that you did not make.")
      ],
      recover: [
        step("turn-on-mfa", "Turn on a passkey or MFA. Prefer a passkey or security key, because a fake page cannot use them.", { links: [pages.passkeys] }),
        step("password-manager", "Save the new unique passwords in a password manager. It will also refuse to autofill on a fake address.", { links: [pages.passwords] }),
        step("recovery-codes", "Create new recovery codes and keep them offline."),
        step("watch-accounts", "Watch the account, your mailbox and your bank statements closely for the next few weeks.")
      ],
      report: [
        step("report-site", "Report the fake page with the Report button in your mail app and the report unsafe site option in your browser.", { links: [pages.checkReport] }),
        step("tell-work", "For a work account, tell your IT or security team now. They can check sign-in logs and revoke sessions."),
        step("report-fraud", "If money was lost, tell your bank first and then your national fraud or cybercrime reporting service."),
        step("learn", "Work out how the page reached you and what would have stopped it: a password manager, a passkey, or checking the address.", { links: [pages.phishing] })
      ]
    } },
    { id: "ransomware-pc", audience: "everyday", title: "Ransomware on a PC", summary: "Files will not open, have a new extension, or a ransom note is on the screen. The first minutes decide how far it spreads.", phases: {
      contain: [
        step("disconnect-network", "Disconnect the PC from the network: unplug the cable and turn off Wi-Fi."),
        step("disconnect-backups", "Unplug external and backup drives, and pause cloud sync on your other devices so encrypted files do not replace good ones."),
        step("call-it", "At work, call your IT or security team right now and follow their instructions before anything else."),
        step("power-decision", "Leave the PC on if it is isolated, because memory can hold evidence. Power it off only if you cannot cut it off from the network."),
        step("do-not-pay", "Do not pay and do not contact the attackers. Payment does not guarantee that you get your files back."),
        step("check-others", "Check other devices and shared folders on the same network, and isolate any that show the same signs.")
      ],
      investigate: [
        step("record-note", "Photograph the ransom note and write down the new file extension and the time you first noticed."),
        step("identify-family", "From a clean device, use No More Ransom to identify the ransomware and look for a free decryptor.", { links: [pages.checkReport] }),
        step("find-entry", "Think back to how it arrived: an attachment, cracked software, a fake update or an exposed remote desktop. Add it to the notes."),
        step("check-backups", "From a clean device, check which backups exist and their dates. Do not connect them to the infected PC.", { links: [pages.backups] }),
        step("check-shadow-copies", "If IT asks for it, check whether Windows shadow copies and Defender detections are still there.", { links: [pages.windowsTriage], commands: [command("Windows, as administrator", "vssadmin list shadows"), command("PowerShell", "Get-MpThreatDetection")] })
      ],
      recover: [
        step("keep-encrypted-copy", "If there is no decryptor, keep a copy of the encrypted files and the ransom note. A decryptor may be released later."),
        step("wipe-reinstall", "Wipe the disk and reinstall the operating system from trusted media. Do not rely on cleaning the old installation."),
        step("restore-files", "Restore files from a backup made before the infection, and scan them before use."),
        step("change-passwords", "From a clean device, change the passwords of accounts used on that PC and sign out of all sessions. Ransomware often arrives with password stealers.", { links: [pages.passwords] }),
        step("fix-entry", "Close the way in: install updates, remove risky software, turn off exposed remote access and turn on MFA.", { links: [pages.devices] }),
        step("better-backups", "Set up 3-2-1 backups with one offline copy, and test a restore.", { links: [pages.backups] })
      ],
      report: [
        step("report-police", "Report it to the police or your national cyber security agency or CERT. Many of them publish help for ransomware victims."),
        step("tell-insurer", "For a business, tell your cyber insurer early, and the data protection regulator if personal data was affected. Ask about legal deadlines."),
        step("tell-contacts", "Tell people or partners whose data or shared files may be affected."),
        step("learn", "Write down what let it in and what slowed recovery, and fix both.", { links: [pages.incidentPlan] })
      ]
    } },
    { id: "account-takeover", audience: "everyday", title: "Email or social account taken over", summary: "Someone else is using your email or social media account: messages you did not send, a changed password or settings you did not touch.", phases: {
      contain: [
        step("try-sign-in", "Try to sign in from a device you trust. If it works, change the password at once."),
        step("official-recovery", "If you are locked out, use the platform's official account recovery process. Reach it by typing the address yourself, never through a link in a message."),
        step("sign-out-everywhere", "Sign out of all other devices and sessions."),
        step("remove-unknown", "Remove recovery email addresses, phone numbers, MFA methods and devices you do not recognise."),
        step("warn-contacts", "Tell your contacts through another channel not to trust messages, links or money requests from the account.")
      ],
      investigate: [
        step("mail-rules", "In email, check forwarding, filters or rules, automatic replies and delegated access. Attackers hide their tracks there."),
        step("connected-apps", "Check connected apps and app passwords, and remove what you do not use or know."),
        step("review-activity", "Review sign-in history, sent messages, posts, adverts and purchases, and any payment methods on the account."),
        step("linked-accounts", "Search the mailbox for password reset emails to see which other accounts were touched."),
        step("find-cause", "Work out how it happened: phishing, a reused password found in a breach, or malware. With no clear cause, scan your devices.", { links: [pages.checkReport] })
      ],
      recover: [
        step("new-password", "Set a new, unique password and store it in a password manager.", { links: [pages.passwords] }),
        step("turn-on-mfa", "Turn on a passkey or MFA and register a second method as a spare.", { links: [pages.passkeys] }),
        step("reset-linked", "Change the passwords of accounts that reset through this email, starting with banking, shopping and cloud storage."),
        step("recovery-details", "Set the recovery email and phone number to ones you control, and store new recovery codes offline."),
        step("clean-up", "Delete what the attacker posted or sent, and restore deleted mail from the trash or recoverable items if you need it.")
      ],
      report: [
        step("report-platform", "Report the compromise to the platform with its hacked account form."),
        step("report-money", "If money was requested or lost, tell your bank and your national fraud reporting service."),
        step("tell-work", "If work contacts or data were in the account, tell your employer."),
        step("learn", "Remove the cause: no reused passwords, phishing resistant sign-in and recovery details kept up to date.", { links: [pages.passkeys] })
      ]
    } },
    { id: "lost-device", audience: "everyday", title: "Lost or stolen phone or laptop", summary: "A phone, tablet or laptop is missing. Lock it first, then protect the accounts that were signed in on it.", phases: {
      contain: [
        step("lock-device", "From another device, use Find My, Find My Device or your Microsoft account to mark it as lost and lock it.", { links: [pages.mobile] }),
        step("stay-safe", "If it shows a location you do not know, do not go there yourself. Give the location to the police."),
        step("block-sim", "Call your mobile carrier to block the SIM, and ask them to block the device by its IMEI."),
        step("tell-work", "If it is a work device or holds work accounts, tell IT now so they can lock or wipe it."),
        step("remove-sessions", "Sign the device out from the device lists of your main accounts: email, Apple, Google, Microsoft, password manager and messaging."),
        step("remove-cards", "Remove payment cards from its wallet through your account, or ask your bank to do it.")
      ],
      investigate: [
        step("assess-exposure", "Write down what protected it: screen lock, disk encryption, and whether it was unlocked when taken."),
        step("list-contents", "List what was on it: accounts, authenticator apps, passkeys, saved passwords, and work or customer files."),
        step("find-serial", "Find the serial number or IMEI on the box, the receipt or your account device list. The police and the carrier will ask for it."),
        step("check-activity", "Check account sign-in activity for use after the time of the loss.")
      ],
      recover: [
        step("erase-device", "If you will not get it back soon, erase it remotely. Keep it listed in your account so the activation lock stays on."),
        step("change-passwords", "Change the passwords of accounts that were signed in, email first. Do this at once if the device had no screen lock or encryption.", { links: [pages.passwords] }),
        step("move-mfa", "Move authenticator apps and passkeys to a new device with your recovery codes, and remove the lost device as a sign-in method.", { links: [pages.passkeys] }),
        step("new-sim", "Get a replacement SIM and ask the carrier for a SIM or port-out PIN."),
        step("restore-backup", "Restore your data from a backup to the replacement device.", { links: [pages.backups] }),
        step("set-up-protection", "On the replacement, turn on a screen lock, encryption, device finding and theft protection before you load data.", { links: [pages.androidHardening, pages.iosHardening] })
      ],
      report: [
        step("report-police", "Report the theft or loss to the police and keep the reference number."),
        step("tell-insurer", "Tell your insurer, and your employer if work data was on the device."),
        step("learn", "Check that your other devices have a screen lock, encryption, backups and device finding turned on.", { links: [pages.devices] })
      ]
    } },
    { id: "malware-home", audience: "everyday", title: "Suspected malware at home", summary: "A computer shows pop-ups, new programs, a changed browser, a remote control session or warnings from the antivirus.", phases: {
      contain: [
        step("disconnect", "Disconnect the device from the internet: turn off Wi-Fi or unplug the cable."),
        step("stop-sensitive-use", "Stop using it for banking, email and passwords until it is checked."),
        step("no-new-drives", "Do not plug in backup drives or USB sticks, which could be infected or encrypted."),
        step("end-remote-access", "If a caller was given remote access, uninstall the remote access tool, or power the device off if they are still connected.")
      ],
      investigate: [
        step("note-symptoms", "Write down what you saw and when it started, and what was installed or opened just before."),
        step("check-antivirus", "Check that the antivirus is running and up to date, and look at what it has detected.", { links: [pages.windowsTriage], commands: [command("PowerShell", "Get-MpComputerStatus | Select-Object AMRunningMode, RealTimeProtectionEnabled, IsTamperProtected, AntivirusSignatureLastUpdated"), command("PowerShell", "Get-MpThreatDetection")] }),
        step("check-startup", "List what starts with the computer and look for names you do not recognise.", { links: [pages.windowsPersistence], commands: [command("PowerShell", "Get-CimInstance Win32_StartupCommand | Select-Object Name, Command, Location, User"), command("PowerShell", "Get-ScheduledTask | Where-Object TaskPath -notlike \"\\Microsoft\\*\" | Select-Object TaskName, TaskPath, State")] }),
        step("check-mac-linux", "On a Mac, list background items and recently changed launch files. On Linux, list enabled services and timers.", { links: [pages.macIncident, pages.bashForensics], commands: [command("macOS", "sudo sfltool dumpbtm"), command("Linux", "systemctl list-unit-files --state=enabled; systemctl list-timers --all")] }),
        step("check-programs", "Review installed programs and browser extensions, sorted by install date."),
        step("check-file", "Calculate the hash of a suspicious file and search for the hash on VirusTotal. Searching a hash uploads nothing.", { links: [pages.checkReport, pages.hashGenerator], commands: [command("PowerShell", "Get-FileHash C:\\Users\\Public\\suspect.exe -Algorithm SHA256"), command("macOS and Linux", "shasum -a 256 suspect.bin")] })
      ],
      recover: [
        step("full-scan", "Update the antivirus, then run a full scan and an offline scan, for example Microsoft Defender Offline.", { links: [pages.quickCommands] }),
        step("remove-unknown", "Remove unknown programs, browser extensions, startup items and scheduled tasks."),
        step("rebuild", "If malware is confirmed or you are in doubt, back up only your documents, wipe the device, reinstall the system and restore from a backup made before the infection.", { links: [pages.backups] }),
        step("change-passwords", "From a clean device, change your passwords and sign out of all sessions. Password stealers also copy session cookies.", { links: [pages.passwords] }),
        step("update-everything", "Install all system, browser and app updates.", { links: [pages.devices] })
      ],
      report: [
        step("tell-bank", "If you used banking or cards on the device, tell your bank and watch your statements."),
        step("report-scam", "If a caller or pop-up tricked you, report it to your national fraud reporting service.", { links: [pages.checkReport] }),
        step("tell-work", "If work accounts were used on the device, tell your IT team."),
        step("learn", "Find where it came from, such as a download, an advert or an attachment, and change that habit.", { links: [pages.incidentPlan] })
      ]
    } },
    { id: "suspicious-login", audience: "everyday", title: "Suspicious login alert", summary: "You received a new sign-in alert, a code you did not ask for or an approval prompt you did not start.", phases: {
      contain: [
        step("no-links", "Do not use links or phone numbers in the alert. Open the site or app yourself to see whether the alert is real."),
        step("deny-prompts", "Deny any approval prompt you did not start, and never pass a code to someone else."),
        step("change-password", "If the sign-in was real and was not you, change the password now and sign out of all sessions.")
      ],
      investigate: [
        step("compare-activity", "On the account activity page, compare the time, place and device with your own use. A VPN, a new phone or travel can explain an alert, and locations are approximate."),
        step("blocked-or-not", "Check whether the sign-in succeeded. A blocked attempt that passed the password step still means your password is known."),
        step("check-breaches", "Check whether your email address appears in a known breach.", { links: [pages.checkReport] }),
        step("check-changes", "Look for changed recovery details, new MFA methods, mail rules and connected apps."),
        step("fake-alert", "If the account shows no such sign-in, the alert itself was phishing. Report and delete it.", { links: [pages.phishing] })
      ],
      recover: [
        step("unique-password", "Give the account a new unique password, and change it wherever the old one was reused.", { links: [pages.passwords] }),
        step("stronger-mfa", "Turn on a passkey, or an authenticator app with number matching, in place of SMS codes or plain push approval.", { links: [pages.passkeys] }),
        step("remove-devices", "Remove devices and sessions that you do not recognise.")
      ],
      report: [
        step("tell-work", "For a work account, report the alert to IT even if the sign-in was blocked."),
        step("report-phishing", "If the alert was fake, report it with the Report phishing button."),
        step("learn", "Turn on sign-in alerts for your important accounts so the next attempt is seen as quickly.")
      ]
    } },
    { id: "server-compromise", audience: "professional", title: "Compromised server: first response", summary: "A server shows signs of intrusion: an EDR or SIEM alert, an unknown process or account, a web shell, or unexpected outbound traffic. Collect evidence before you change anything.", phases: {
      contain: [
        step("open-incident", "Open an incident record, name an incident lead and start the timeline. Use out of band communication if email or chat may be compromised."),
        step("isolate-host", "Isolate the host on the network with EDR isolation, a security group or a switch port change. Do not power it off, so memory and other volatile evidence survive."),
        step("preserve-evidence", "Take a disk or VM snapshot and a memory capture before you change anything, and record the hashes of the images.", { links: [pages.chainOfCustody] }),
        step("block-indicators", "Block known attacker addresses and domains, and disable or reset the accounts, sessions and keys that were confirmed used."),
        step("protect-admin-credentials", "Do not sign in to the suspect host with domain admin or other high privilege credentials.")
      ],
      investigate: [
        step("volatile-first", "Collect volatile data first and save all command output off the host.", { links: [pages.volatility] }),
        step("sessions-connections", "List logins, listeners and established connections.", { links: [pages.ubuntuTriage, pages.windowsServerTriage], commands: [command("Linux", "last -Fa | head -20"), command("Linux", "sudo ss -tulpn; sudo ss -tnp state established"), command("PowerShell", "Get-NetTCPConnection -State Listen | Select-Object LocalAddress, LocalPort, OwningProcess"), command("PowerShell", "Get-WinEvent -FilterHashtable @{LogName=\"Security\"; Id=4624} -MaxEvents 20 | Format-List TimeCreated, Message")] }),
        step("processes", "Review the process tree for shells under web or database services and for binaries that were deleted from disk.", { links: [pages.bashForensics, pages.powerShellTriage], commands: [command("Linux", "ps -eo pid,ppid,user,lstart,cmd --forest"), command("Linux", "sudo ls -l /proc/*/exe 2>/dev/null | grep deleted"), command("PowerShell", "Get-CimInstance Win32_Process | Select-Object ProcessId, ParentProcessId, Name, CommandLine | Sort-Object ParentProcessId")] }),
        step("persistence", "Check persistence: services, timers, cron, scheduled tasks, startup entries and SSH keys.", { links: [pages.ubuntuPersistence, pages.windowsPersistence], commands: [command("Linux", "systemctl list-unit-files --state=enabled; systemctl list-timers --all"), command("Linux", "sudo ls -la /etc/cron.d /etc/cron.daily /var/spool/cron/crontabs"), command("Linux", "sudo find /root /home -name 'authorized_keys*' -exec ls -l {} \\;"), command("PowerShell", "Get-ScheduledTask | Where-Object TaskPath -notlike \"\\Microsoft\\*\" | Select-Object TaskName, TaskPath, State"), command("PowerShell", "Get-WinEvent -FilterHashtable @{LogName=\"System\"; Id=7045} -MaxEvents 20")] }),
        step("accounts", "Check for new or changed accounts and admin group members.", { links: [pages.powerShellEvents], commands: [command("Linux", "awk -F: '$3 == 0 {print $1}' /etc/passwd; getent group sudo adm docker lxd"), command("PowerShell", "Get-LocalGroupMember -Group Administrators"), command("PowerShell", "Get-WinEvent -FilterHashtable @{LogName=\"Security\"; Id=4720,4732; StartTime=(Get-Date).AddDays(-7)} | Select-Object TimeCreated, Id, Message")] }),
        step("logs", "Read authentication, web server and application logs around the first alert. Prefer the central copies in the SIEM, because local logs may have been changed.", { links: [pages.ubuntuLogs, pages.windowsLogs, pages.cloudLogs], commands: [command("Linux", "journalctl -u ssh --since today -g 'Failed|Invalid user'"), command("Linux", "journalctl _COMM=sudo --since today")] }),
        step("scope", "Search other hosts for the same hashes, addresses, accounts and key fingerprints, and look for lateral movement and beaconing.", { links: [pages.beaconing] }),
        step("entry-point", "Identify how the attacker got in and the time of the first malicious activity. That time decides which backups are clean.")
      ],
      recover: [
        step("rebuild", "Rebuild the server from a known good image. Do not clean it in place. Patch or close the entry point before it goes back on the network."),
        step("rotate-secrets", "Rotate every credential, key, token and certificate that was stored on the host or reachable from it.", { links: [pages.ubuntuSecrets] }),
        step("restore-data", "Restore data from backups made before the first malicious activity, and verify their integrity."),
        step("validate", "Confirm the fix with a vulnerability scan and a configuration review."),
        step("monitor", "Return the service with extra monitoring, and add detections for the indicators and techniques you observed.")
      ],
      report: [
        step("escalate", "Escalate inside the organization as the incident response plan says: management, legal and the data protection officer."),
        step("notify-external", "Notify the national CERT or CSIRT, regulators, customers and your cyber insurer as laws and contracts require. Legal deadlines usually start when you become aware."),
        step("law-enforcement", "Report criminal activity to law enforcement and keep the evidence and its chain of custody intact.", { links: [pages.chainOfCustody] }),
        step("share-indicators", "Share indicators with your sector information sharing group or CSIRT so others can check their networks."),
        step("lessons", "Hold a review within two weeks. Update playbooks, detections and hardening, and track every action to completion.")
      ]
    } },
    { id: "leaked-credentials", audience: "professional", title: "Leaked credentials or API key", summary: "A password, token, access key or private key was exposed in a repository, a log, a chat, a ticket or a breach list. Treat it as used until the logs say otherwise.", phases: {
      contain: [
        step("revoke", "Revoke or disable the exposed secret now. Rotation comes before investigation, and deleting the commit or message is not enough."),
        step("issue-new", "Issue a replacement through your secret manager and deploy it to the workloads that need it."),
        step("reset-user", "For a user credential, reset the password, revoke sessions and refresh tokens, and review the registered MFA methods."),
        step("restrict", "If rotation will take time, cut the identity's permissions or limit where it can be used from until it is done.")
      ],
      investigate: [
        step("exposure-window", "Establish when and where the secret was exposed, who could see it, and for how long."),
        step("usage", "Search the logs for use of the secret from unknown addresses, regions or clients since the exposure began.", { links: [pages.cloudLogs, pages.powerShellGraph], commands: [command("AWS CLI", "aws iam get-access-key-last-used --access-key-id AKIAEXAMPLEKEYID"), command("AWS CLI", "aws cloudtrail lookup-events --lookup-attributes AttributeKey=AccessKeyId,AttributeValue=AKIAEXAMPLEKEYID --max-results 50"), command("PowerShell", "Get-MgAuditLogSignIn -Filter \"userPrincipalName eq 'jdoe@contoso.com'\" -Top 20 | Select-Object CreatedDateTime, IPAddress, AppDisplayName")] }),
        step("blast-radius", "List what the identity was allowed to do, then look for resources it created or changed: users, keys, roles, instances and mail rules."),
        step("attacker-persistence", "Look for access keys, users, OAuth applications and SSH keys that the attacker may have added."),
        step("other-secrets", "Scan the same repository, its history and nearby systems for other secrets.", { commands: [command("Git", "git log -p -S \"AKIAEXAMPLEKEYID\" --all")] })
      ],
      recover: [
        step("remove-artifacts", "Remove everything the attacker created, and check billing for unexpected resources such as cryptomining instances."),
        step("clean-source", "Remove the secret from code, configuration and history where practical. It still counts as compromised."),
        step("short-lived", "Replace long lived keys with roles, managed identities or workload identity federation, and give them least privilege.", { links: [pages.cloudMisconfigurations, pages.cloudHardening] }),
        step("prevent", "Add secret scanning to commits and the build pipeline, with push protection where your platform offers it.")
      ],
      report: [
        step("tell-owners", "Tell the owner of the system and the security team what was exposed and what was done."),
        step("tell-provider", "Tell the provider or platform if the key was abused or if their cached copies need to be removed."),
        step("notify", "If data was accessed, notify customers and regulators as laws and contracts require."),
        step("lessons", "Record how the secret leaked and which control now prevents it.")
      ]
    } },
    { id: "business-email-compromise", audience: "professional", title: "Business email compromise", summary: "A mailbox was taken over or impersonated to redirect a payment, change bank details or collect data. If money moved, the bank call comes first.", phases: {
      contain: [
        step("recall-payment", "If a payment was sent, call your bank's fraud team at once and ask for a recall or freeze. Then report it to the police, who can sometimes act across borders."),
        step("lock-mailbox", "Reset the mailbox password, revoke sessions and refresh tokens, and register MFA again."),
        step("record-remove-rules", "Record and then disable malicious inbox rules, forwarding addresses and delegates. They are evidence."),
        step("hold-payments", "Pause pending payments and bank detail changes linked to the thread until each is verified by a callback on a known number.", { links: [pages.smallTeam] }),
        step("warn-people", "Warn the finance team and phone the partner who was impersonated or targeted.")
      ],
      investigate: [
        step("sign-in-logs", "Review sign-in logs for unknown addresses, impossible travel, legacy protocols and new MFA registrations.", { links: [pages.powerShellGraph, pages.cloudLogs], commands: [command("PowerShell, Microsoft Graph", "Get-MgAuditLogSignIn -Filter \"userPrincipalName eq 'jdoe@contoso.com'\" -Top 50 | Select-Object CreatedDateTime, IPAddress, AppDisplayName")] }),
        step("rules-forwarding", "List inbox rules and forwarding on the mailbox.", { commands: [command("PowerShell, Exchange Online", "Get-InboxRule -Mailbox jdoe@contoso.com | Select-Object Name, Enabled, ForwardTo, RedirectTo, DeleteMessage, MoveToFolder"), command("PowerShell, Exchange Online", "Get-Mailbox jdoe@contoso.com | Select-Object ForwardingSmtpAddress, DeliverToMailboxAndForward")] }),
        step("app-consents", "Check application consents and enterprise applications that were granted access to mail."),
        step("mailbox-audit", "Use the mailbox audit log to see which messages were read, sent or deleted, and which threads the attacker followed."),
        step("message-origin", "Decide whether the fraudulent message came from the real mailbox or a lookalike domain by reading the headers and the SPF, DKIM and DMARC results.", { links: [pages.checkReport] }),
        step("scope", "Search other mailboxes for the same addresses, rules and phishing message, including internal phishing sent from the mailbox."),
        step("find-cause", "Find the cause: a phishing page that relayed the session, a reused password or missing MFA.")
      ],
      recover: [
        step("remove-persistence", "Remove the attacker's applications, rules, devices and MFA methods."),
        step("harden-identity", "Require phishing resistant MFA, block legacy authentication and apply conditional access.", { links: [pages.cloudHardening] }),
        step("email-authentication", "Publish and enforce SPF, DKIM and DMARC for your domains.", { links: [pages.smallTeam] }),
        step("payment-process", "Make a callback and a second approver mandatory for payments and bank detail changes."),
        step("notify-recipients", "Tell everyone who received fraudulent mail which messages to ignore.")
      ],
      report: [
        step("report-fraud", "Report the fraud to the bank and to the police or national fraud reporting service, with payment details and message headers."),
        step("notify-authorities", "Notify the national CERT, your cyber insurer, and the data protection regulator if personal data in the mailbox was exposed."),
        step("tell-partner", "Give the affected partner the indicators so they can check their own mailboxes."),
        step("lessons", "Review what delayed detection and what would have stopped the payment, and train the finance team on it.")
      ]
    } }
  ];
  const listSteps = playbook => phaseOrder.flatMap(phaseId => (playbook.phases[phaseId] || []).map(item => ({ phaseId, phaseLabel: phaseLabels[phaseId], step: item })));
  const emptyState = () => ({ version: 1, incidents: {} });
  const isIsoTime = value => typeof value === "string" && !Number.isNaN(Date.parse(value));
  const normalizeState = (candidate, knownPlaybooks = playbooks) => {
    const state = emptyState();
    if (!candidate || typeof candidate !== "object" || !candidate.incidents || typeof candidate.incidents !== "object") return state;
    knownPlaybooks.forEach(playbook => {
      const stored = candidate.incidents[playbook.id];
      if (!stored || typeof stored !== "object") return;
      const storedSteps = stored.steps && typeof stored.steps === "object" ? stored.steps : {};
      const steps = Object.fromEntries(listSteps(playbook).map(entry => [entry.step.id, storedSteps[entry.step.id]]).filter(([, time]) => isIsoTime(time)));
      const notes = typeof stored.notes === "string" ? stored.notes.slice(0, 20000) : "";
      if (!Object.keys(steps).length && !notes) return;
      state.incidents[playbook.id] = { startedAt: isIsoTime(stored.startedAt) ? stored.startedAt : Object.values(steps).sort()[0] || "", updatedAt: isIsoTime(stored.updatedAt) ? stored.updatedAt : "", steps, notes };
    });
    return state;
  };
  const withIncident = (state, playbookId, change, time) => {
    const current = state.incidents[playbookId] || { startedAt: time, updatedAt: time, steps: {}, notes: "" };
    const incident = change({ ...current, steps: { ...current.steps } });
    incident.updatedAt = time;
    if (!incident.startedAt) incident.startedAt = time;
    return { ...state, incidents: { ...state.incidents, [playbookId]: incident } };
  };
  const setStepDone = (state, playbookId, stepId, isDone, time) => withIncident(state, playbookId, incident => {
    if (isDone) incident.steps[stepId] = time;
    else delete incident.steps[stepId];
    return incident;
  }, time);
  const setNotes = (state, playbookId, notes, time) => withIncident(state, playbookId, incident => ({ ...incident, notes }), time);
  const resetIncident = (state, playbookId) => {
    const incidents = { ...state.incidents };
    delete incidents[playbookId];
    return { ...state, incidents };
  };
  const countDone = (playbook, incident) => incident ? listSteps(playbook).filter(entry => incident.steps[entry.step.id]).length : 0;
  const buildTimeline = (playbook, incident) => incident ? listSteps(playbook).filter(entry => incident.steps[entry.step.id]).map((entry, order) => ({ time: incident.steps[entry.step.id], phaseLabel: entry.phaseLabel, text: entry.step.text, order })).sort((first, second) => Date.parse(first.time) - Date.parse(second.time) || first.order - second.order) : [];
  const padNumber = value => String(value).padStart(2, "0");
  const formatLocalTime = isoTime => {
    const date = new Date(isoTime);
    if (Number.isNaN(date.getTime())) return "";
    const offsetMinutes = -date.getTimezoneOffset();
    const offset = "UTC" + (offsetMinutes < 0 ? "-" : "+") + padNumber(Math.floor(Math.abs(offsetMinutes) / 60)) + ":" + padNumber(Math.abs(offsetMinutes) % 60);
    return date.getFullYear() + "-" + padNumber(date.getMonth() + 1) + "-" + padNumber(date.getDate()) + " " + padNumber(date.getHours()) + ":" + padNumber(date.getMinutes()) + " " + offset;
  };
  const buildExport = (playbook, incident, options, format) => {
    const formatTime = options.formatTime || formatLocalTime;
    const timeline = buildTimeline(playbook, incident);
    const total = listSteps(playbook).length;
    const isMarkdown = format === "markdown";
    const heading = (level, text) => isMarkdown ? "#".repeat(level) + " " + text : level === 1 ? text.toUpperCase() + "\n" + "=".repeat(text.length) : text + "\n" + "-".repeat(text.length);
    const lines = [heading(1, "Incident timeline: " + playbook.title), "", (isMarkdown ? "- " : "") + "Playbook: " + playbook.title + " (" + audienceLabels[playbook.audience] + ")", (isMarkdown ? "- " : "") + "Started: " + (incident && incident.startedAt ? formatTime(incident.startedAt) : "not started"), (isMarkdown ? "- " : "") + "Exported: " + formatTime(options.exportedAt || new Date().toISOString()), (isMarkdown ? "- " : "") + "Steps done: " + timeline.length + " of " + total, "", heading(2, "Timeline"), ""];
    if (timeline.length) timeline.forEach(entry => lines.push(isMarkdown ? "- **" + formatTime(entry.time) + "** [" + entry.phaseLabel + "] " + entry.text : formatTime(entry.time) + "  [" + entry.phaseLabel + "] " + entry.text));
    else lines.push("No steps ticked yet.");
    lines.push("", heading(2, "Steps still open"), "");
    const open = listSteps(playbook).filter(entry => !(incident && incident.steps[entry.step.id]));
    if (open.length) open.forEach(entry => lines.push((isMarkdown ? "- [ ] " : "[ ] ") + "[" + entry.phaseLabel + "] " + entry.step.text));
    else lines.push("Every step is done.");
    lines.push("", heading(2, "Notes"), "", incident && incident.notes.trim() ? incident.notes.trim() : "No notes.", "", options.footer || "Exported from the Cyber Epistemology incident response checklists.");
    return lines.join("\n") + "\n";
  };
  const buildMarkdown = (playbook, incident, options = {}) => buildExport(playbook, incident, options, "markdown");
  const buildText = (playbook, incident, options = {}) => buildExport(playbook, incident, options, "text");
  window.incidentResponse = Object.freeze({ storageKey, playbooks, phaseOrder, phaseLabels, listSteps, emptyState, normalizeState, setStepDone, setNotes, resetIncident, countDone, buildTimeline, formatLocalTime, buildMarkdown, buildText });
  const lists = [...document.querySelectorAll("[data-incident-list]")];
  if (!lists.length) return;
  const rootPath = document.body.dataset.root || "";
  const statusMessage = document.querySelector("[data-incident-status]");
  const activeBadge = document.querySelector("[data-incident-active]");
  const createElement = (tagName, properties = {}, children = []) => {
    const element = document.createElement(tagName);
    Object.entries(properties).forEach(([name, value]) => {
      if (name === "className") element.className = value;
      else if (name === "text") element.textContent = value;
      else element.setAttribute(name, value);
    });
    children.forEach(child => element.append(child));
    return element;
  };
  const createIcon = name => createElement("img", { src: rootPath + "Assets/Icon/" + name, alt: "", "aria-hidden": "true", width: "14", height: "14" });
  const readState = () => {
    try {
      return normalizeState(JSON.parse(window.localStorage.getItem(storageKey) || "null"));
    } catch (error) {
      return emptyState();
    }
  };
  let state = readState();
  let saveTimer = 0;
  const saveState = () => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify({ ...state, savedAt: new Date().toISOString() }));
      return true;
    } catch (error) {
      return false;
    }
  };
  const announce = text => {
    if (!statusMessage) return;
    statusMessage.textContent = text;
    statusMessage.hidden = !text;
  };
  const findPlaybook = playbookId => playbooks.find(playbook => playbook.id === playbookId);
  const playbookElement = playbookId => document.getElementById("playbook-" + playbookId);
  const setOpen = (element, isOpen) => {
    element.classList.toggle("is-open", isOpen);
    element.querySelector(".incident-toggle").setAttribute("aria-expanded", String(isOpen));
  };
  const updateActiveBadge = () => {
    if (!activeBadge) return;
    const active = Object.keys(state.incidents).length;
    activeBadge.textContent = active ? active + (active === 1 ? " incident in progress" : " incidents in progress") : "No incident in progress";
  };
  const updatePlaybook = playbook => {
    const element = playbookElement(playbook.id);
    const incident = state.incidents[playbook.id];
    const total = listSteps(playbook).length;
    const done = countDone(playbook, incident);
    element.classList.toggle("is-started", Boolean(incident));
    element.querySelector("[data-incident-count]").textContent = done + " of " + total + " steps";
    const bar = element.querySelector("[data-incident-bar]");
    bar.max = total;
    bar.value = done;
    element.querySelector("[data-incident-started]").textContent = incident && incident.startedAt ? "Started " + formatLocalTime(incident.startedAt) + ". Last change " + formatLocalTime(incident.updatedAt || incident.startedAt) + "." : "Not started. The clock starts when you tick the first step or write a note.";
    element.querySelectorAll("[data-step]").forEach(checkbox => {
      const time = incident ? incident.steps[checkbox.dataset.step] : "";
      const item = checkbox.closest(".incident-step");
      const timeElement = item.querySelector("[data-step-time]");
      checkbox.checked = Boolean(time);
      item.classList.toggle("is-done", Boolean(time));
      timeElement.textContent = time ? "Done " + formatLocalTime(time) : "";
      timeElement.hidden = !time;
      if (time) timeElement.setAttribute("datetime", time);
      else timeElement.removeAttribute("datetime");
    });
    const notes = element.querySelector("[data-notes]");
    const storedNotes = incident ? incident.notes : "";
    if (notes.value !== storedNotes) notes.value = storedNotes;
    element.querySelector("[data-notes-print]").textContent = storedNotes;
    updateActiveBadge();
  };
  const createStep = (playbook, entry) => {
    const stepId = entry.step.id;
    const inputId = "step-" + playbook.id + "-" + stepId;
    const body = createElement("div", { className: "incident-step-body" }, [createElement("label", { className: "incident-step-text", for: inputId, text: entry.step.text })]);
    entry.step.commands.forEach(item => body.append(createElement("div", { className: "incident-command" }, [createElement("span", { className: "tag tag-neutral", text: item.shell }), createElement("code", { className: "copy", text: item.code })])));
    if (entry.step.links.length) body.append(createElement("p", { className: "incident-links" }, entry.step.links.flatMap((item, index) => [index ? ", " : "See: ", createElement("a", { href: rootPath + item.path, text: item.label })])));
    body.append(createElement("time", { className: "incident-step-time", "data-step-time": "", hidden: "" }));
    return createElement("li", { className: "incident-step" }, [createElement("input", { type: "checkbox", id: inputId, "data-step": stepId }), body]);
  };
  const createPlaybook = playbook => {
    const bodyId = "playbook-body-" + playbook.id;
    const toggle = createElement("button", { className: "incident-toggle", type: "button", "aria-expanded": "false", "aria-controls": bodyId }, [createElement("span", { className: "incident-title", text: playbook.title }), createElement("span", { className: "incident-state tag tag-medium", text: "In progress" }), createElement("span", { className: "incident-count", "data-incident-count": "" }), createElement("span", { className: "incident-chevron" }, [createIcon("Chevron.svg")])]);
    const phases = phaseOrder.map((phaseId, index) => createElement("section", { className: "incident-phase incident-phase-" + phaseId }, [createElement("h4", { className: "incident-phase-title" }, [createElement("span", { className: "incident-phase-number", text: String(index + 1) }), phaseLabels[phaseId]]), createElement("ol", { className: "incident-steps" }, listSteps(playbook).filter(entry => entry.phaseId === phaseId).map(entry => createStep(playbook, entry)))]));
    const notesId = "notes-" + playbook.id;
    const notes = createElement("div", { className: "incident-notes" }, [createElement("label", { className: "incident-notes-label", for: notesId, text: "Notes for this incident" }), createElement("textarea", { id: notesId, rows: "4", maxlength: "20000", placeholder: "What happened, when, who you told, reference numbers. Do not write passwords here.", "data-notes": "" }), createElement("p", { className: "incident-notes-print", "data-notes-print": "" })]);
    const actions = createElement("div", { className: "button-row incident-actions" }, [createElement("button", { className: "link-button", type: "button", "data-incident-action": "export-markdown" }, [createIcon("Download.svg"), "Export Markdown"]), createElement("button", { className: "link-button", type: "button", "data-incident-action": "export-text" }, [createIcon("Download.svg"), "Export text"]), createElement("button", { className: "link-button", type: "button", "data-incident-action": "print" }, [createIcon("Printer.svg"), "Print"]), createElement("button", { className: "link-button is-danger", type: "button", "data-incident-action": "reset" }, [createIcon("Trash.svg"), "Reset this incident"])]);
    const body = createElement("div", { className: "incident-body", id: bodyId }, [createElement("p", { className: "incident-summary", text: playbook.summary }), createElement("div", { className: "incident-progress" }, [createElement("progress", { className: "incident-bar", max: "1", value: "0", "aria-label": "Steps done in " + playbook.title, "data-incident-bar": "" }), createElement("p", { className: "incident-started", "data-incident-started": "" })]), ...phases, notes, actions]);
    return createElement("article", { className: "incident-playbook", id: "playbook-" + playbook.id, "data-playbook": playbook.id, "data-filter-item": "" }, [createElement("h3", { className: "incident-heading" }, [toggle]), body]);
  };
  const downloadFile = (fileName, text, mimeType) => {
    const anchor = createElement("a", { href: URL.createObjectURL(new Blob([text], { type: mimeType })), download: fileName });
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(anchor.href), 1000);
  };
  const fileBaseName = playbook => "Incident_" + playbook.id.replace(/[^a-z0-9]+/gi, "_") + "_" + new Date().toISOString().slice(0, 10);
  const flushNotes = () => {
    if (!saveTimer) return;
    window.clearTimeout(saveTimer);
    saveTimer = 0;
    saveState();
  };
  const printPlaybook = element => {
    const cleanUp = () => {
      document.body.classList.remove("incident-printing");
      element.classList.remove("is-print-target");
      window.removeEventListener("afterprint", cleanUp);
    };
    setOpen(element, true);
    document.body.classList.add("incident-printing");
    element.classList.add("is-print-target");
    window.addEventListener("afterprint", cleanUp);
    window.print();
  };
  const actions = {
    "export-markdown": playbook => {
      downloadFile(fileBaseName(playbook) + ".md", buildMarkdown(playbook, state.incidents[playbook.id]), "text/markdown;charset=utf-8");
      announce("Markdown timeline downloaded for " + playbook.title + ".");
    },
    "export-text": playbook => {
      downloadFile(fileBaseName(playbook) + ".txt", buildText(playbook, state.incidents[playbook.id]), "text/plain;charset=utf-8");
      announce("Text timeline downloaded for " + playbook.title + ".");
    },
    print: (playbook, element) => printPlaybook(element),
    reset: playbook => {
      if (!state.incidents[playbook.id] || !window.confirm("Clear every tick, timestamp and note for \"" + playbook.title + "\"? Export it first if you need a record.")) return;
      state = resetIncident(state, playbook.id);
      const isSaved = saveState();
      updatePlaybook(playbook);
      announce(isSaved ? playbook.title + " was reset." : "Reset, but this browser could not save the change.");
    }
  };
  lists.forEach(list => {
    list.replaceChildren(...playbooks.filter(playbook => playbook.audience === list.dataset.incidentList).map(createPlaybook));
    list.addEventListener("click", event => {
      const element = event.target.closest(".incident-playbook");
      if (!element) return;
      const playbook = findPlaybook(element.dataset.playbook);
      const toggle = event.target.closest(".incident-toggle");
      const actionButton = event.target.closest("[data-incident-action]");
      if (toggle) setOpen(element, toggle.getAttribute("aria-expanded") !== "true");
      else if (actionButton && actions[actionButton.dataset.incidentAction]) {
        flushNotes();
        actions[actionButton.dataset.incidentAction](playbook, element);
      }
    });
    list.addEventListener("change", event => {
      const checkbox = event.target.closest("[data-step]");
      if (!checkbox) return;
      const playbook = findPlaybook(checkbox.closest(".incident-playbook").dataset.playbook);
      const time = new Date().toISOString();
      state = setStepDone(state, playbook.id, checkbox.dataset.step, checkbox.checked, time);
      const isSaved = saveState();
      updatePlaybook(playbook);
      announce((checkbox.checked ? "Step ticked at " + formatLocalTime(time) + ". " : "Step cleared. ") + countDone(playbook, state.incidents[playbook.id]) + " of " + listSteps(playbook).length + " done in " + playbook.title + "." + (isSaved ? "" : " This browser could not save the change."));
    });
    list.addEventListener("input", event => {
      const notes = event.target.closest("[data-notes]");
      if (!notes) return;
      const element = notes.closest(".incident-playbook");
      const playbook = findPlaybook(element.dataset.playbook);
      state = setNotes(state, playbook.id, notes.value, new Date().toISOString());
      element.querySelector("[data-notes-print]").textContent = notes.value;
      element.classList.add("is-started");
      updateActiveBadge();
      window.clearTimeout(saveTimer);
      saveTimer = window.setTimeout(() => {
        saveTimer = 0;
        if (!saveState()) announce("This browser could not save your notes.");
      }, 400);
    });
    list.addEventListener("focusout", event => {
      if (!event.target.closest("[data-notes]")) return;
      flushNotes();
      const playbook = findPlaybook(event.target.closest(".incident-playbook").dataset.playbook);
      updatePlaybook(playbook);
    });
  });
  window.addEventListener("pagehide", flushNotes);
  playbooks.forEach(updatePlaybook);
  document.querySelectorAll("[data-incident-global]").forEach(button => button.addEventListener("click", () => {
    const action = button.dataset.incidentGlobal;
    const elements = [...document.querySelectorAll(".incident-playbook")];
    if (action === "expand-all") elements.forEach(element => setOpen(element, true));
    else if (action === "collapse-all") elements.forEach(element => setOpen(element, false));
    else if (action === "reset-all") {
      if (!Object.keys(state.incidents).length || !window.confirm("Clear every tick, timestamp and note in all playbooks? This cannot be undone.")) return;
      window.clearTimeout(saveTimer);
      saveTimer = 0;
      state = emptyState();
      const isSaved = saveState();
      playbooks.forEach(updatePlaybook);
      announce(isSaved ? "All incident checklists were reset." : "Reset, but this browser could not save the change.");
    }
  }));
  const openFromHash = () => {
    const target = window.location.hash.startsWith("#playbook-") ? document.getElementById(window.location.hash.slice(1)) : null;
    if (!target || !target.classList.contains("incident-playbook")) return;
    setOpen(target, true);
    target.scrollIntoView({ block: "start" });
  };
  window.addEventListener("hashchange", openFromHash);
  openFromHash();
  if (Object.keys(state.incidents).length) announce("Restored your saved incident checklists.");
})();
