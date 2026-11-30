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

-- Older immutable Pages deployments also used this database. Only a validated finish
-- may create or change a score, regardless of the deployment making the request.
CREATE INDEX IF NOT EXISTS finished_sessions ON score_sessions(player,board,points,extra) WHERE points IS NOT NULL;
CREATE TRIGGER IF NOT EXISTS score_requires_finish BEFORE INSERT ON best_scores
WHEN NOT EXISTS (SELECT 1 FROM score_sessions WHERE player=NEW.player AND board=NEW.board AND points=NEW.points AND extra=NEW.extra)
BEGIN SELECT RAISE(ABORT,'unverified finish'); END;
CREATE TRIGGER IF NOT EXISTS changed_score_requires_finish BEFORE UPDATE OF points,extra ON best_scores
WHEN NOT EXISTS (SELECT 1 FROM score_sessions WHERE player=NEW.player AND board=NEW.board AND points=NEW.points AND extra=NEW.extra)
BEGIN SELECT RAISE(ABORT,'unverified finish'); END;
