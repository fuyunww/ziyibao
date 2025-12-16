package com.ziyibao.repo;

import com.ziyibao.model.UserVocab;
import com.ziyibao.model.Vocab;
import com.ziyibao.model.Textbook;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;

@Repository
public class VocabRepository {
  private final JdbcTemplate jdbc;
  public VocabRepository(JdbcTemplate jdbc) { this.jdbc = jdbc; }
  private final RowMapper<Vocab> vocabMapper = (rs, i) -> {
    Vocab v = new Vocab();
    v.id = rs.getInt("id");
    v.textbook_id = rs.getInt("textbook_id");
    v.word = rs.getString("word");
    v.pinyin = rs.getString("pinyin");
    v.strokes = rs.getInt("strokes");
    v.radical = rs.getString("radical");
    v.definition = rs.getString("definition");
    v.example = rs.getString("example");
    v.difficulty = rs.getInt("difficulty");
    v.type = rs.getString("type");
    return v;
  };
  private final RowMapper<UserVocab> userVocabMapper = (rs, i) -> {
    UserVocab u = new UserVocab();
    u.id = rs.getInt("id");
    u.user_id = rs.getInt("user_id");
    u.vocab_id = rs.getInt("vocab_id");
    u.add_time = rs.getString("add_time");
    u.next_review_time = rs.getString("next_review_time");
    u.review_count = rs.getInt("review_count");
    u.mastery_level = rs.getInt("mastery_level");
    return u;
  };
  private final RowMapper<Textbook> textbookMapper = (rs, i) -> {
    Textbook t = new Textbook();
    t.id = rs.getInt("id");
    t.grade = rs.getInt("grade");
    t.version = rs.getString("version");
    t.semester = rs.getInt("semester");
    t.subject = rs.getString("subject");
    return t;
  };
  public List<Vocab> list() {
    return jdbc.query("SELECT * FROM vocab ORDER BY id ASC LIMIT 500", vocabMapper);
  }
  public Integer getOrCreateTextbookId(int grade, String version, int semester, String subject) {
    List<Integer> ids = jdbc.query("SELECT id FROM textbook WHERE grade=? AND version=? AND semester=? AND subject=? LIMIT 1", (rs, i) -> rs.getInt(1), grade, version, semester, subject);
    if (!ids.isEmpty()) return ids.get(0);
    jdbc.update("INSERT INTO textbook (grade, version, semester, subject) VALUES (?,?,?,?)", grade, version, semester, subject);
    return jdbc.queryForObject("SELECT LAST_INSERT_ID()", Integer.class);
  }
  public List<Textbook> listTextbooks() {
    return jdbc.query("SELECT * FROM textbook ORDER BY grade ASC, semester ASC, version ASC", textbookMapper);
  }
  public List<Vocab> listByTextbook(int textbookId) {
    return jdbc.query("SELECT * FROM vocab WHERE textbook_id=? ORDER BY difficulty ASC, id ASC", vocabMapper, textbookId);
  }
  public void insertVocabIgnore(int textbookId, String word, int difficulty) {
    String type = word.length() > 1 ? "phrase" : "single_char";
    jdbc.update("INSERT IGNORE INTO vocab (textbook_id, word, pinyin, strokes, radical, definition, example, difficulty, type) VALUES (?,?,?,?,?,?,?,?,?)",
      textbookId, word, "", 0, "", "", "", difficulty, type);
  }
  public UserVocab createPlan(int userId, int vocabId, String addIso, String nextIso) {
    jdbc.update("INSERT INTO user_vocab (user_id, vocab_id, add_time, next_review_time, review_count, mastery_level) VALUES (?,?,?,?,?,?)", userId, vocabId, addIso.replace("Z"," ").replace("T"," "), nextIso.replace("Z"," ").replace("T"," "), 0, 0);
    Integer id = jdbc.queryForObject("SELECT LAST_INSERT_ID()", Integer.class);
    return jdbc.queryForObject("SELECT * FROM user_vocab WHERE id=?", userVocabMapper, id);
  }
  public List<UserVocab> due(int userId) {
    String now = Instant.now().toString().replace("Z"," ").replace("T"," ");
    return jdbc.query("SELECT * FROM user_vocab WHERE user_id=? AND next_review_time<=? ORDER BY next_review_time ASC", userVocabMapper, userId, now);
  }
  public UserVocab get(int userId, int vocabId) {
    List<UserVocab> list = jdbc.query("SELECT * FROM user_vocab WHERE user_id=? AND vocab_id=? LIMIT 1", userVocabMapper, userId, vocabId);
    return list.isEmpty() ? null : list.get(0);
  }
  public UserVocab update(int userId, int vocabId, int masteryLevel, String nextIso) {
    UserVocab cur = get(userId, vocabId);
    if (cur == null) return null;
    int newCount = cur.review_count + 1;
    jdbc.update("UPDATE user_vocab SET review_count=?, mastery_level=?, next_review_time=? WHERE id=?", newCount, masteryLevel, nextIso.replace("Z"," ").replace("T"," "), cur.id);
    return get(userId, vocabId);
  }
  public List<Vocab> listUnlearned(int userId, int limit) {
    String sql = "SELECT v.* FROM vocab v LEFT JOIN user_vocab u ON u.vocab_id=v.id AND u.user_id=? WHERE u.id IS NULL ORDER BY v.difficulty ASC, v.id ASC LIMIT ?";
    return jdbc.query(sql, vocabMapper, userId, limit);
  }
  public List<Vocab> listUnlearnedByTextbook(int userId, int limit, int textbookId) {
    String sql = "SELECT v.* FROM vocab v LEFT JOIN user_vocab u ON u.vocab_id=v.id AND u.user_id=? WHERE u.id IS NULL AND v.textbook_id=? ORDER BY v.difficulty ASC, v.id ASC LIMIT ?";
    return jdbc.query(sql, vocabMapper, userId, textbookId, limit);
  }
  public int countUnlearned(int userId) {
    String sql = "SELECT COUNT(*) FROM vocab v LEFT JOIN user_vocab u ON u.vocab_id=v.id AND u.user_id=? WHERE u.id IS NULL";
    Integer c = jdbc.queryForObject(sql, Integer.class, userId);
    return c == null ? 0 : c;
  }
  public int countUnlearnedByTextbook(int userId, int textbookId) {
    String sql = "SELECT COUNT(*) FROM vocab v LEFT JOIN user_vocab u ON u.vocab_id=v.id AND u.user_id=? WHERE u.id IS NULL AND v.textbook_id=?";
    Integer c = jdbc.queryForObject(sql, Integer.class, userId, textbookId);
    return c == null ? 0 : c;
  }
  public int countDue(int userId) {
    String now = Instant.now().toString().replace("Z"," ").replace("T"," ");
    Integer c = jdbc.queryForObject("SELECT COUNT(*) FROM user_vocab WHERE user_id=? AND next_review_time<=?", Integer.class, userId, now);
    return c == null ? 0 : c;
  }
  public Vocab findById(int id) {
    List<Vocab> list = jdbc.query("SELECT * FROM vocab WHERE id=?", vocabMapper, id);
    return list.isEmpty() ? null : list.get(0);
  }
}
