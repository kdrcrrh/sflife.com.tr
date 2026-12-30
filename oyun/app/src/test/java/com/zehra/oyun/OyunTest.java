package com.zehra.oyun;

import static org.junit.Assert.*;
import static org.robolectric.Shadows.shadowOf;

import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.os.SystemClock;
import android.view.MotionEvent;
import java.io.*;
import java.security.MessageDigest;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.*;
import org.robolectric.annotation.*;

@RunWith(RobolectricTestRunner.class)
@Config(sdk = 34, qualifiers = "w800dp-h400dp-land-xhdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
public class OyunTest {
    private final Context c = RuntimeEnvironment.getApplication();

    private static void dokun(OyunView v, int e, float x, float y) {
        long t = SystemClock.uptimeMillis();
        MotionEvent m = MotionEvent.obtain(t, t, e, x, y, 0);
        v.onTouchEvent(m);
        m.recycle();
    }

    private static void resim(OyunView v, String ad) throws IOException {
        Bitmap b = Bitmap.createBitmap(1600, 800, Bitmap.Config.ARGB_8888);
        v.draw(new Canvas(b));
        new File("build/ekran").mkdirs();
        try (OutputStream o = new FileOutputStream("build/ekran/" + ad + ".png")) { b.compress(Bitmap.CompressFormat.PNG, 100, o); }
    }

    private OyunView ac() {
        OyunView v = new OyunView(c);
        v.layout(0, 0, 1600, 800);
        return v;
    }

    @Test public void sahneKurulurVeKaydedilir() throws Exception {
        OyunView v = ac();
        resim(v, "acilis");
        dokun(v, MotionEvent.ACTION_UP, 260, 400); // okul
        float[] sekme = {220, 430, 640, 1060}; // Zehra, Anne, Baba, Kedi Köpek
        for (int i = 0; i < 4; i++) {
            dokun(v, MotionEvent.ACTION_DOWN, sekme[i], 30);
            dokun(v, MotionEvent.ACTION_UP, sekme[i], 30);
            resim(v, "menu" + i);
            for (int k = 0; k < 2; k++) {
                float x = 1000 + 160 * k;
                dokun(v, MotionEvent.ACTION_DOWN, x, 130);
                dokun(v, MotionEvent.ACTION_MOVE, x, 190);
                dokun(v, MotionEvent.ACTION_MOVE, 160 + i * 390 + k * 190, 560);
                dokun(v, MotionEvent.ACTION_UP, 160 + i * 390 + k * 190, 560);
            }
        }
        resim(v, "sahne");
        v.kaydet();
        String k = c.getSharedPreferences("sahneler", 0).getString("okul", "");
        assertEquals(8, new org.json.JSONArray(k).length());
        assertTrue(v.geri());
    }

    @Test public void listedekiButunResimlerAcilir() throws Exception {
        byte[] b;
        try (InputStream g = c.getAssets().open("liste.json")) { b = new byte[g.available()]; new java.io.DataInputStream(g).readFully(b); }
        org.json.JSONArray l = new org.json.JSONArray(new String(b, "UTF-8"));
        java.util.Map<String, Integer> say = new java.util.HashMap<>();
        for (int i = 0; i < l.length(); i++) {
            org.json.JSONObject o = l.getJSONObject(i);
            try (InputStream g = c.getAssets().open(o.getString("dosya"))) {
                Bitmap r = android.graphics.BitmapFactory.decodeStream(g);
                assertNotNull(o.getString("dosya"), r);
                assertTrue(o.getString("dosya"), r.hasAlpha() && android.graphics.Color.alpha(r.getPixel(0, 0)) < 255);
            }
            say.merge(o.getString("grup"), 1, Integer::sum);
        }
        assertEquals(63, (int) say.get("hayvan"));
        assertEquals(18, (int) say.get("zehra"));
    }

    @Test public void guncellemeIndirilirBozukDosyaAtilir() throws Exception {
        final byte[] apk = new byte[200000];
        new java.util.Random(1).nextBytes(apk);
        final java.net.ServerSocket h = new java.net.ServerSocket(0);
        new Thread(() -> {
            try {
                while (true) try (java.net.Socket k = h.accept()) {
                    BufferedReader r = new BufferedReader(new InputStreamReader(k.getInputStream()));
                    while (!r.readLine().isEmpty()) { }
                    OutputStream o = k.getOutputStream();
                    o.write(("HTTP/1.1 200 OK\r\nConnection: close\r\nContent-Length: " + apk.length + "\r\n\r\n").getBytes());
                    o.write(apk);
                    o.flush();
                }
            } catch (IOException bitti) { }
        }).start();
        try {
            String kok = "http://127.0.0.1:" + h.getLocalPort() + "/";
            StringBuilder s = new StringBuilder();
            for (byte b : MessageDigest.getInstance("SHA-256").digest(apk)) s.append(String.format("%02x", b));
            String j = "{\"kod\":9,\"ad\":\"9\",\"apk\":\"a.apk\",\"yeni\":[\"x\"],\"sha256\":\"%s\"}";
            Guncelleme.indirDosya(c, kok, new Guncelleme.Surum(String.format(j, s)), null);
            assertEquals(apk.length, Guncelleme.dosya(c).length());
            Intent n = Guncelleme.kurIstegi(c);
            Robolectric.setupContentProvider(ApkSaglayici.class, n.getData().getAuthority());
            try (InputStream g = c.getContentResolver().openInputStream(n.getData())) { assertEquals(apk[0], (byte) g.read()); }
            try {
                Guncelleme.indirDosya(c, kok, new Guncelleme.Surum(String.format(j, "00")), null);
                fail();
            } catch (IOException beklenen) { assertFalse(Guncelleme.dosya(c).exists()); }
        } finally { h.close(); }
    }

    @Test public void yeniSurumSorulur() throws Exception {
        AnaEkran e = Robolectric.buildActivity(AnaEkran.class).setup().get();
        new Guncelleme(e).sor(new Guncelleme.Surum("{\"kod\":9,\"ad\":\"9\",\"apk\":\"a\",\"sha256\":\"0\"}"));
        assertEquals("Yeni sürüm var: 9", shadowOf(org.robolectric.shadows.ShadowAlertDialog.getLatestAlertDialog()).getTitle());
    }
}
