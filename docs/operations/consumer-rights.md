# Consumer-rights operations — review before enabling paid checkout
The public cancellation and withdrawal forms work without user accounts. Each completed declaration is persisted independently of accounts and creates a downloadable, immutable acknowledgement with authoritative UTC receipt time. The server immediately attempts a confirmation email; delivery failure leaves the entry in the persistent queue. SMTP acceptance is not proof of final mailbox delivery.

## Before any new B2C checkout
- Verify the real provider business phone and configure BUSINESS_PHONE (never substitute a private phone without consent).
- Review contract information, withdrawal information and sample form with legal counsel; verify inclusive taxes, duration/renewal, start of digital services and statutory updates; inspect real Stripe final purchase screen and the final ordering button before enabling.
- Configure a verified sender, authenticated mail transport (TLS), deliverability and operational mailbox. Enable LEGAL_CHECKOUT_APPROVED and LEGAL_OPERATOR_QUEUE_MONITORED only after real end-to-end testing and assigned monitoring/backup.
- Schedule the restricted queue retry command at least once per minute and monitor failures; a separate authorised operator must review unresolved requests promptly, confirm applicable effective date, process cancellation/refund as legally required, and communicate resolution. The CLI does not change any subscription, cancel through Stripe, or refund money.
- Establish need-based retention/deletion policy and access restrictions for consumer-rights declarations and confirmation evidence; verify SMTP processor and related privacy disclosures. Do not auto-delete unresolved requests.
- Existing subscribed users retain their original portal access. No new agreements when the release gate is unset.

## Operator commands (restricted DB credentials; do not share)
Inside the web container, explicitly configured environment only:
- `node scripts/consumer-rights-queue.mjs list`: outstanding receipt numbers, types, timestamps and status, no content.
- `node scripts/consumer-rights-queue.mjs show <uuid>`: display one submitted declaration.
- `node scripts/consumer-rights-queue.mjs retry`: reclaim and send up to 20 due email confirmations (persistent leases, no provider payment calls). Returns nonzero on mail failure; monitor continuously.
- `node scripts/consumer-rights-queue.mjs resolve <uuid> "verified outcome"`: record a separately verified resolution; does not itself execute a cancellation or refund.

Use these only through authenticated service/server administration, never publish DB credentials or public receipt lookups. The legal review branch uses only synthetic local data and SMTP sink; no real recipient or production configuration.
