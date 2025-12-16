package com.ziyibao.service;

import org.springframework.stereotype.Service;

import java.text.ParseException;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.TimeZone;

@Service
public class EbbinghausService {
  public String next(String addIso, int reviewCount, int masteryLevel) {
    double[] base = new double[]{20.0 / (60.0 * 24.0), 1, 3, 7, 15, 30, 60};
    int idx = Math.min(reviewCount, base.length - 1);
    if (masteryLevel == 0) idx = Math.max(0, idx - 1);
    else if (masteryLevel == 2) idx = Math.min(base.length - 1, idx + 1);
    double days = base[idx];
    SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'");
    f.setTimeZone(TimeZone.getTimeZone("UTC"));
    Date add;
    try { add = f.parse(addIso); } catch (ParseException e) { add = new Date(); }
    long ms = (long) (days * 24 * 60 * 60 * 1000);
    Date next = new Date(add.getTime() + ms);
    return f.format(next);
  }
}
