package com.ziyibao.repo;

import javax.annotation.PostConstruct;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class DbInit {
  private final JdbcTemplate jdbc;
  public DbInit(JdbcTemplate jdbc) { this.jdbc = jdbc; }
  @PostConstruct
  public void init() {
    jdbc.update("CREATE TABLE IF NOT EXISTS textbook (id INT PRIMARY KEY AUTO_INCREMENT, grade TINYINT NOT NULL, version VARCHAR(20) NOT NULL, semester TINYINT NOT NULL, subject VARCHAR(10) DEFAULT '语文')");
    jdbc.update("CREATE TABLE IF NOT EXISTS vocab (id INT PRIMARY KEY AUTO_INCREMENT, textbook_id INT NOT NULL, word VARCHAR(20) NOT NULL, pinyin VARCHAR(50) NOT NULL, strokes TINYINT NOT NULL, radical VARCHAR(10), definition TEXT NOT NULL, example TEXT, difficulty TINYINT DEFAULT 1, type ENUM('single_char','phrase'))");
    jdbc.update("CREATE TABLE IF NOT EXISTS user_vocab (id INT PRIMARY KEY AUTO_INCREMENT, user_id INT NOT NULL, vocab_id INT NOT NULL, add_time DATETIME DEFAULT CURRENT_TIMESTAMP, next_review_time DATETIME NOT NULL, review_count INT DEFAULT 0, mastery_level TINYINT DEFAULT 0)");
    try { jdbc.update("ALTER TABLE vocab ADD UNIQUE KEY uniq_vocab (textbook_id, word)"); } catch (Exception ignored) {}
    Long c = jdbc.queryForObject("SELECT COUNT(*) FROM vocab", Long.class);
    if (c != null && c == 0L) {
      jdbc.update("INSERT INTO vocab (textbook_id, word, pinyin, strokes, radical, definition, example, difficulty, type) VALUES (1,'春','chūn',9,'日','春季','春天来了',1,'single_char')");
      jdbc.update("INSERT INTO vocab (textbook_id, word, pinyin, strokes, radical, definition, example, difficulty, type) VALUES (1,'跑','pǎo',13,'足','快速移动','他跑得很快',1,'single_char')");
      jdbc.update("INSERT INTO vocab (textbook_id, word, pinyin, strokes, radical, definition, example, difficulty, type) VALUES (1,'花','huā',7,'艹','植物的花朵','花儿开了',1,'single_char')");
      jdbc.update("INSERT INTO vocab (textbook_id, word, pinyin, strokes, radical, definition, example, difficulty, type) VALUES (1,'小朋友','xiǎo péng yǒu',0,'','儿童','小朋友们在玩耍',1,'phrase')");
    }
  }
}
