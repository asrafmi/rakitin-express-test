CREATE TABLE notes (
  id int AUTO_INCREMENT PRIMARY KEY,
  text mediumtext NOT NULL,
  created_at timestamp(6) NOT NULL DEFAULT current_timestamp(6)
) DEFAULT CHARSET = utf8mb4;
