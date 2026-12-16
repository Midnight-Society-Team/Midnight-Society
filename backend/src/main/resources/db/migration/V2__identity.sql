CREATE TABLE IF NOT EXISTS midnight.users (
    id uuid PRIMARY KEY,
    email varchar(254) NOT NULL UNIQUE CHECK (email = lower(trim(email))),
    username varchar(24) NOT NULL UNIQUE,
    password_hash varchar(60) NOT NULL,
    status varchar(20) NOT NULL,
    created_at timestamptz NOT NULL,
    updated_at timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS midnight.profiles (
    user_id uuid PRIMARY KEY REFERENCES midnight.users ON DELETE CASCADE,
    avatar_id varchar(16) NOT NULL,
    created_at timestamptz NOT NULL,
    updated_at timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS midnight.refresh_sessions (
    id uuid PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES midnight.users ON DELETE CASCADE,
    token_hash varchar(64) NOT NULL UNIQUE,
    expires_at timestamptz NOT NULL,
    revoked_at timestamptz,
    created_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS refresh_user_idx ON midnight.refresh_sessions(user_id);
CREATE INDEX IF NOT EXISTS refresh_expiry_idx ON midnight.refresh_sessions(expires_at);
