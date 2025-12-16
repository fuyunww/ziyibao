package com.ziyibao.service;

import com.ziyibao.repo.VocabRepository;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.rendering.PDFRenderer;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import net.sourceforge.tess4j.Tesseract;
import net.sourceforge.tess4j.TesseractException;

import java.io.File;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.regex.Pattern;

@Service
public class PdfImportService {
  private final VocabRepository repo;
  @Value("${app.ocr.lang:chi_sim}")
  private String ocrLang;
  @Value("${app.ocr.tessdataDir:}")
  private String tessdataDir;
  public PdfImportService(VocabRepository repo) { this.repo = repo; }
  public int importPages(String pdfPath, int startPage, int endPage, int grade, String version, int semester) throws Exception {
    String text = extractText(pdfPath, startPage, endPage);
    List<String> tokens = tokenize(text);
    List<String> words = filter(tokens);
    if (words.size() < 50) {
      String ocrText = ocrText(pdfPath, startPage, endPage);
      List<String> tokensOcr = tokenize(ocrText);
      List<String> wordsOcr = filter(tokensOcr);
      if (wordsOcr.size() > words.size()) words = wordsOcr;
    }
    int tbId = repo.getOrCreateTextbookId(grade, version, semester, "语文");
    int count = 0;
    for (String w : words) {
      repo.insertVocabIgnore(tbId, w, grade);
      count++;
    }
    return count;
  }
  private String extractText(String pdfPath, int startPage, int endPage) throws Exception {
    try (PDDocument doc = PDDocument.load(new File(pdfPath))) {
      PDFTextStripper stripper = new PDFTextStripper();
      stripper.setStartPage(startPage);
      stripper.setEndPage(endPage);
      return stripper.getText(doc);
    }
  }
  private String ocrText(String pdfPath, int startPage, int endPage) throws Exception {
    StringBuilder sb = new StringBuilder();
    try (PDDocument doc = PDDocument.load(new File(pdfPath))) {
      PDFRenderer renderer = new PDFRenderer(doc);
      Tesseract t = new Tesseract();
      if (tessdataDir != null && tessdataDir.trim().length() > 0) t.setDatapath(tessdataDir.trim());
      t.setLanguage(ocrLang == null || ocrLang.trim().isEmpty() ? "chi_sim" : ocrLang.trim());
      for (int p = startPage - 1; p < endPage && p < doc.getNumberOfPages(); p++) {
        try {
          java.awt.image.BufferedImage img = renderer.renderImageWithDPI(p, 200);
          String text = t.doOCR(img);
          if (text != null && !text.isEmpty()) sb.append(text).append('\n');
        } catch (TesseractException e) {
        }
      }
    }
    return sb.toString();
  }
  private List<String> tokenize(String text) {
    String s = text.replaceAll("[，、；,;：:．.·•\\t\\r\\n]", " ");
    String[] parts = s.split("\\s+");
    Pattern p = Pattern.compile("[\\u4e00-\\u9fff]+");
    List<String> out = new ArrayList<>();
    for (String part : parts) {
      if (part == null || part.isEmpty()) continue;
      if (p.matcher(part).matches()) out.add(part);
    }
    return out;
  }
  private List<String> filter(List<String> tokens) {
    Set<String> seen = new HashSet<>();
    List<String> out = new ArrayList<>();
    String[] banned = new String[]{"语文园地","识字表","多音字","词语表"};
    for (String t : tokens) {
      if (t.length() == 0) continue;
      boolean skip = false;
      for (String b : banned) { if (t.contains(b)) { skip = true; break; } }
      if (skip) continue;
      if (t.length() > 6) continue;
      if (seen.add(t)) out.add(t);
    }
    return out;
  }
}
