# Emira Discord Bot — Privacy Policy

**Last Updated:** December 11, 2026

> **Quick Disclaimer:** The bot will NOT join voice channels and record conversations in unauthorized channels where ALL users are NOT AWARE that it MAY collect data for AI/ML training. Please message @Zylto11 on Discord for any bot misbehavior or for the deletion of collected data. I will respond as soon as possible within 7 business days. An email to skittlo51y@gmail.com may also be used, but may take longer business days.

> **Scope:** This Privacy Policy applies solely to data collected, processed, or stored by the **Emira Discord Bot** ("the Bot") across Discord voice channels, text channels, and direct interactions. Separate policies apply to other parts of the Emira project outside Discord.

---

## 1. Private Operation & General Notice

The Emira Discord Bot is a **private, invite-only** Discord bot operated exclusively for authorized servers and vetted collaborations. Unauthorized invites or usage are unsupported.

This Policy operates on a **broad-collection disclosure model**: assume that any information the Bot has technical permission or capability to observe on Discord may be collected, logged, and retained as described below.

---

## 2. Data We Collect

When you interact with the Bot or share a Discord server, text channel, or voice channel where the Bot is present, the Bot may collect and process the following categories of data:

1. **Discord Account & Identity Metadata**
   * Discord User ID, username/handle, global display name, server nickname, avatar/profile metadata, and server role or permission metadata visible via Discord.
2. **Server, Channel & Presence Metadata**
   * Server (guild) ID and name, text and voice channel IDs and names, voice channel join/leave timestamps, active participant lists, speaking/mute activity, turn counts, and voice encryption session status.
3. **Voice Audio, Transcripts & Voiceprint Data**
   * Real-time per-user voice audio streams received in voice channels (including decrypted call audio where supported, such as DAVE end-to-end encrypted calls), which may be processed and retained as audio clips or recordings.
   * Voice Activity Detection (VAD) events, audio signal levels, and speech-to-text transcripts—including **passive utterances** spoken in the active voice channel while the Bot listens to determine whether it is being addressed.
   * **Speaker diarization and voiceprint data** (such as voice embeddings, speaker clusters, and voiceprint-to-Discord-User-ID bindings) used to recognize returning speakers across calls.
4. **Text Messages & Media Attachments**
   * Text messages, mentions, replies, message IDs, timestamps, conversation threads, voice notes, audio files, images, or other attachments accessible in channels where the Bot operates, together with the Bot's generated replies.
5. **Conversational Memory & Routing Logs**
   * Persistent per-user memory profiles (past conversation turns, extracted facts or preferences, session summaries) and multi-speaker routing metadata (detected addressee, routing decisions, and passive context digests).
6. **Safety, Moderation & Operational Telemetry**
   * Prompts, messages, or spoken inputs **flagged by automated explicit-content safety filters**, block or restriction records, system error logs, latency/turn traces, and runtime diagnostics.

---

## 3. How Collected Data Is Used

Data collected by the Bot may be used to:

* **Operate Real-Time Interaction & Memory:** Generate voice and text replies, handle conversational interruptions (barge-in), distinguish speakers in multi-participant calls, and maintain persistent cross-session memory.
* **AI/ML Training & System Development:** Curate and use collected text, transcripts, voice audio, speaker metadata, and interaction logs to train, fine-tune, evaluate, and improve Emira's AI/ML models and related subsystems.
* **Content Safety & Abuse Prevention:** Detect and flag explicit content, tune safety filters, prevent misuse, and enforce user or server access restrictions.
* **Livestreams & Recordings:** Surface interactions (spoken audio, transcribed text, and display names) during live broadcasts, recorded videos, VODs, and clips when the Bot is operated in live or recorded channels.
* **Debugging & Maintenance:** Diagnose audio issues, transcription errors, latency, and unexpected behavior.

---

## 4. In-Discord Notice & Opt-Out

1. **Automated Join Disclaimer:** Upon being invited to or joining an authorized server or channel, the Bot is configured to send an automatic disclaimer notifying participants of data collection and AI/ML training use.
2. **Manual Fallback & Profile Summary:** If the automated disclaimer fails or malfunctions, the operator will provide a manual disclosure in the channel or call. A concise one-sentence summary is also displayed in the Bot's Discord profile description.
3. **Real-Time Opt-Out:** Continuing to message the Bot or remaining unmuted in a voice channel while the Bot is connected constitutes acknowledgement and consent to the collection and use described in this Policy. If you do not consent, you must mute yourself, leave the voice channel, or refrain from interacting in channels where the Bot is active.
4. **Sensitive Information Warning:** Do not share passwords, financial details, government IDs, private personal information, or confidential third-party data in channels or calls monitored by the Bot.

---

## 5. Data Storage, Sharing & Third-Party Processing

* **Storage:** Collected data is stored primarily on operator-controlled hardware and private storage or backups.
* **Third-Party Processing:** Depending on runtime configuration, text prompts, transcripts, or audio may be transmitted to third-party AI/API providers to generate responses and operate Bot features, subject to those providers' respective privacy policies.
* **No Sale of Data:** Collected data is not sold to third-party data brokers or advertisers.
* **Public Broadcasts:** Interactions occurring in live-streamed or recorded channels become publicly visible as part of those broadcasts, VODs, or clips.

---

## 6. Data Retention & Deletion Limits

* **Retention Period:** Because collected data supports persistent memory, safety auditing, and ongoing AI/ML development, data may be retained **indefinitely** unless deleted by the operator or removed following an approved request.
* **Deletion Requests:** Participants in authorized servers may request deletion of stored user memory, voiceprint bindings, or raw interaction logs by messaging **@Zylto11** on Discord (target response within 7 business days), or by emailing `skittlo51y@gmail.com` (which may take longer).
* **Technical & Practical Limits:**
  * Data already incorporated into **trained AI/ML model weights** cannot be retroactively extracted or unlearned.
  * Safety-flag and abuse logs may be retained as necessary to enforce access restrictions or prevent repeat violations.
  * Audio, text, or display names already captured in **public livestreams, VODs, or clips** cannot always be removed.

---

## 7. Minors & Minimum Age

The Bot is not age-restricted beyond Discord's own minimum age requirements and is not directed to individuals below the minimum age required to use Discord in their region. If data from an underage user is identified, the operator will take steps to remove it from stored logs and memory upon notice.

---

## 8. Changes to This Policy

This Privacy Policy may be updated as Emira's data collection or features evolve. The **Last Updated** date at the top of this document reflects the current revision; continued interaction with the Bot after updates are published constitutes acceptance of the revised Policy.

See also: [Emira Discord Bot — Terms of Service](TERMS_OF_SERVICE.md) · [Emira Project — General Terms of Service](../TERMS_OF_SERVICE.md)
