package com.ziyibao.controller;

import com.ziyibao.service.PdfImportService;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/import")
public class ImportController {
  private final PdfImportService service;
  public ImportController(PdfImportService service) { this.service = service; }
  @PostMapping(value = "/pdf", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
  public Map<String, Object> importPdf(@RequestBody Map<String, Object> body) throws Exception {
    String path = String.valueOf(body.get("pdfPath"));
    int start = ((Number) body.get("startPage")).intValue();
    int end = ((Number) body.get("endPage")).intValue();
    int grade = ((Number) body.get("grade")).intValue();
    String version = String.valueOf(body.get("version"));
    int semester = ((Number) body.get("semester")).intValue();
    int count = service.importPages(path, start, end, grade, version, semester);
    Map<String, Object> m = new HashMap<>();
    m.put("imported", count);
    return m;
  }
}
