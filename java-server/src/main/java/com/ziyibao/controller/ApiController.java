package com.ziyibao.controller;

import com.ziyibao.model.UserVocab;
import com.ziyibao.model.Vocab;
import com.ziyibao.repo.VocabRepository;
import com.ziyibao.service.EbbinghausService;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class ApiController {
  private final VocabRepository repo;
  private final EbbinghausService ebb;
  public ApiController(VocabRepository repo, EbbinghausService ebb) { this.repo = repo; this.ebb = ebb; }

  @GetMapping(value = "/vocab/list", produces = MediaType.APPLICATION_JSON_VALUE)
  public Map<String, Object> vocabList() {
    List<Vocab> items = repo.list();
    Map<String, Object> m = new HashMap<>();
    m.put("items", items);
    return m;
  }

  @GetMapping(value = "/vocab/get", produces = MediaType.APPLICATION_JSON_VALUE)
  public Object vocabGet(@RequestParam("id") Integer id) {
    if (id == null) {
      Map<String, Object> e = new HashMap<>();
      e.put("error", "bad_request");
      return e;
    }
    Vocab v = repo.findById(id);
    if (v == null) {
      Map<String, Object> e = new HashMap<>();
      e.put("error", "not_found");
      return e;
    }
    return v;
  }

  @GetMapping(value = "/review/due", produces = MediaType.APPLICATION_JSON_VALUE)
  public Map<String, Object> reviewDue(@RequestParam(value = "userId", required = false) Integer userId) {
    int uid = userId == null ? 1 : userId;
    List<UserVocab> items = repo.due(uid);
    Map<String, Object> m = new HashMap<>();
    m.put("items", items);
    return m;
  }

  @GetMapping(value = "/daily/suggest", produces = MediaType.APPLICATION_JSON_VALUE)
  public Map<String, Object> dailySuggest(@RequestParam(value = "userId", required = false) Integer userId,
                                          @RequestParam(value = "limit", required = false) Integer limit,
                                          @RequestParam(value = "textbookId", required = false) Integer textbookId) {
    int uid = userId == null ? 1 : userId;
    int lim = limit == null ? 10 : Math.max(1, Math.min(50, limit));
    List<UserVocab> review = repo.due(uid);
    List<Vocab> fresh = textbookId == null ? repo.listUnlearned(uid, lim) : repo.listUnlearnedByTextbook(uid, lim, textbookId);
    Map<String, Object> m = new HashMap<>();
    m.put("review", review);
    m.put("new", fresh);
    m.put("newCount", fresh.size());
    m.put("reviewCount", review.size());
    return m;
  }

  @GetMapping(value = "/daily/stats", produces = MediaType.APPLICATION_JSON_VALUE)
  public Map<String, Object> dailyStats(@RequestParam(value = "userId", required = false) Integer userId,
                                        @RequestParam(value = "textbookId", required = false) Integer textbookId) {
    int uid = userId == null ? 1 : userId;
    int newCount = textbookId == null ? repo.countUnlearned(uid) : repo.countUnlearnedByTextbook(uid, textbookId);
    int reviewCount = repo.countDue(uid);
    Map<String, Object> m = new HashMap<>();
    m.put("newCount", newCount);
    m.put("reviewCount", reviewCount);
    return m;
  }

  @PostMapping(value = "/review/plan", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
  public UserVocab reviewPlan(@RequestBody Map<String, Object> body) {
    int uid = body.get("userId") == null ? 1 : ((Number) body.get("userId")).intValue();
    int vid = ((Number) body.get("vocabId")).intValue();
    String addIso = body.get("addTime") == null ? Instant.now().toString() : String.valueOf(body.get("addTime"));
    String nextIso = ebb.next(addIso, 0, 0);
    return repo.createPlan(uid, vid, addIso, nextIso);
  }

  @PutMapping(value = "/review/update", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
  public Object reviewUpdate(@RequestBody Map<String, Object> body) {
    int uid = body.get("userId") == null ? 1 : ((Number) body.get("userId")).intValue();
    int vid = ((Number) body.get("vocabId")).intValue();
    int level = ((Number) body.get("masteryLevel")).intValue();
    UserVocab cur = repo.get(uid, vid);
    if (cur == null) {
      Map<String, Object> e = new HashMap<>();
      e.put("error", "not_found");
      return e;
    }
    String nextIso = ebb.next(cur.add_time.replace(" ", "T") + "Z", cur.review_count + 1, level);
    return repo.update(uid, vid, level, nextIso);
  }

  @PostMapping(value = "/story/generate", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
  public Map<String, Object> storyGenerate(@RequestBody Map<String, Object> body) {
    Object w = body.get("words");
    String mode = body.getOrDefault("mode", "课外").toString();
    String s = w == null ? "" : w.toString();
    String[] arr = s.split("[，,、\\s]+");
    boolean hasHua = false, hasPao = false, hasChun = false;
    for (String a : arr) {
      String t = a.trim();
      if (t.equals("花")) hasHua = true;
      if (t.equals("跑") || t.equals("跑步")) hasPao = true;
      if (t.equals("春")) hasChun = true;
    }
    String text = "春天的早晨，温暖的阳光像金子一样铺在地上。" + (hasPao ? "小朋友们在公园里跑着、笑着。" : "小朋友们在公园里散步、聊天。") + (hasHua ? "花朵开得很美。" : "树叶在风中摇摆。") + (hasChun ? "大家说春天真香。" : "大家说今天真开心。");
    Map<String, Object> m = new HashMap<>();
    m.put("text", text);
    m.put("mode", mode);
    return m;
  }

  @GetMapping(value = "/textbook/list", produces = MediaType.APPLICATION_JSON_VALUE)
  public Map<String, Object> textbookList() {
    Map<String, Object> m = new HashMap<>();
    m.put("items", repo.listTextbooks());
    return m;
  }

  @GetMapping(value = "/vocab/byTextbook", produces = MediaType.APPLICATION_JSON_VALUE)
  public Map<String, Object> vocabByTextbook(@RequestParam("textbookId") Integer textbookId) {
    List<Vocab> items = repo.listByTextbook(textbookId);
    Map<String, Object> m = new HashMap<>();
    m.put("items", items);
    return m;
  }
}
