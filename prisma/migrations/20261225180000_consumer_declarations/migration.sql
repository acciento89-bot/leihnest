-- Separate declaration evidence, no billing or group table alterations.
CREATE TABLE withdrawal_requests (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(), request_key UUID NOT NULL UNIQUE,payload_hash CHAR(64) NOT NULL,
 name TEXT NOT NULL,email TEXT NOT NULL,identification TEXT NOT NULL,contract_reference TEXT NOT NULL,declaration TEXT NOT NULL,
 locale TEXT NOT NULL CHECK(locale IN ('de','en')),submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),confirmed_at TIMESTAMPTZ,
 processed_at TIMESTAMPTZ,processed_by TEXT,resolution_note TEXT
);
CREATE TABLE cancellation_requests (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),request_key UUID NOT NULL UNIQUE,payload_hash CHAR(64) NOT NULL,
 name TEXT NOT NULL,email TEXT NOT NULL,identification TEXT NOT NULL,contract_reference TEXT NOT NULL,
 termination_type TEXT NOT NULL CHECK(termination_type IN ('ordinary','extraordinary')),reason TEXT,requested_end_date DATE,
 locale TEXT NOT NULL CHECK(locale IN ('de','en')),submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),confirmed_at TIMESTAMPTZ,
 effective_end_date DATE,verified_recipient TEXT,verified_contract_reference TEXT,completion_confirmed_at TIMESTAMPTZ,
 reviewed_at TIMESTAMPTZ,processed_at TIMESTAMPTZ,processed_by TEXT,resolution_note TEXT
);
CREATE INDEX withdrawal_requests_queue_idx ON withdrawal_requests(submitted_at) WHERE processed_at IS NULL;
CREATE INDEX cancellation_requests_queue_idx ON cancellation_requests(submitted_at) WHERE processed_at IS NULL;
CREATE TABLE consumer_notice_outbox (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),withdrawal_id UUID REFERENCES withdrawal_requests(id) ON DELETE CASCADE,
 cancellation_id UUID REFERENCES cancellation_requests(id) ON DELETE CASCADE,audience TEXT NOT NULL CHECK(audience IN ('customer','operator','completion','operator_overdue')),
 recipient TEXT NOT NULL,subject TEXT NOT NULL,message_text TEXT NOT NULL,attempts INTEGER NOT NULL DEFAULT 0 CHECK(attempts>=0),
 next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),lease_until TIMESTAMPTZ,lease_token UUID,last_error TEXT,sent_at TIMESTAMPTZ,created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 CHECK ((withdrawal_id IS NOT NULL) <> (cancellation_id IS NOT NULL)), UNIQUE(withdrawal_id,audience), UNIQUE(cancellation_id,audience)
);
CREATE INDEX consumer_outbox_due_idx ON consumer_notice_outbox(next_attempt_at) WHERE sent_at IS NULL;
CREATE TABLE consumer_rate_buckets(bucket_key TEXT PRIMARY KEY,count INTEGER NOT NULL DEFAULT 1,updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),expires_at TIMESTAMPTZ NOT NULL);
