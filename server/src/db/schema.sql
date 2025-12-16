CREATE DATABASE IF NOT EXISTS ziyibao CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE TABLE `textbook` (
  `id` INT PRIMARY KEY AUTO_INCREMENT,
  `grade` TINYINT NOT NULL,
  `version` VARCHAR(20) NOT NULL,
  `semester` TINYINT NOT NULL,
  `subject` VARCHAR(10) DEFAULT '语文'
);

CREATE TABLE `vocab` (
  `id` INT PRIMARY KEY AUTO_INCREMENT,
  `textbook_id` INT NOT NULL,
  `word` VARCHAR(20) NOT NULL,
  `pinyin` VARCHAR(50) NOT NULL,
  `strokes` TINYINT NOT NULL,
  `radical` VARCHAR(10),
  `definition` TEXT NOT NULL,
  `example` TEXT,
  `difficulty` TINYINT DEFAULT 1,
  `type` ENUM('single_char','phrase')
);

CREATE TABLE `user_vocab` (
  `id` INT PRIMARY KEY AUTO_INCREMENT,
  `user_id` INT NOT NULL,
  `vocab_id` INT NOT NULL,
  `add_time` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `next_review_time` DATETIME NOT NULL,
  `review_count` INT DEFAULT 0,
  `mastery_level` TINYINT DEFAULT 0
);
