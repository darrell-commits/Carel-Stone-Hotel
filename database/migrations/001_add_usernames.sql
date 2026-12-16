USE carel_stone;

ALTER TABLE users
  ADD COLUMN username VARCHAR(60) NULL AFTER name,
  ADD UNIQUE KEY uq_users_username (username);
