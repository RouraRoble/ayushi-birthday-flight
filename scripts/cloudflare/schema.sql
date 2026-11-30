CREATE TABLE IF NOT EXISTS best_scores (
    board TEXT NOT NULL,
    player TEXT NOT NULL,
    alias TEXT NOT NULL,
    points INTEGER NOT NULL,
    extra INTEGER NOT NULL,
    first_key INTEGER NOT NULL,
    second_key INTEGER NOT NULL,
    achieved INTEGER NOT NULL,
    PRIMARY KEY (board, player)
);
CREATE INDEX IF NOT EXISTS score_order ON best_scores(board, first_key, second_key, achieved, player);
CREATE TABLE IF NOT EXISTS score_sessions (
    ticket TEXT PRIMARY KEY, player TEXT NOT NULL, board TEXT NOT NULL, started INTEGER NOT NULL,
    points INTEGER, extra INTEGER
);
CREATE INDEX IF NOT EXISTS sessions_by_age ON score_sessions(started);
CREATE TABLE IF NOT EXISTS score_limits (
    slot INTEGER PRIMARY KEY, window INTEGER NOT NULL, hits INTEGER NOT NULL
);
