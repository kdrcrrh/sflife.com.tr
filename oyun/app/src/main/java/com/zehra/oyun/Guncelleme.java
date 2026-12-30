package com.zehra.oyun;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.ProgressDialog;
import android.content.Context;
import android.content.DialogInterface;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Açılışta sitedeki surum.json'a bakar; yeni sürüm varsa sorar, indirir, yükleyiciyi açar. */
final class Guncelleme {
    static final String ADRES = "https://sflife.com.tr/oyun/";
    static final String APK_TURU = "application/vnd.android.package-archive";
    private static final int EN_BUYUK = 100 * 1024 * 1024;

    interface Ilerleme { void yuzde(int y); }

    static final class Surum {
        final int kod;
        final String ad, apk, sha256, yeni;

        Surum(String json) throws JSONException {
            JSONObject o = new JSONObject(json);
            kod = o.getInt("kod");
            ad = o.getString("ad");
            apk = o.getString("apk");
            sha256 = o.getString("sha256");
            JSONArray l = o.optJSONArray("yeni");
            StringBuilder b = new StringBuilder();
            for (int i = 0; l != null && i < l.length(); i++) b.append("• ").append(l.getString(i)).append('\n');
            yeni = b.toString();
        }
    }

    private final Activity ekran;

    Guncelleme(Activity ekran) { this.ekran = ekran; }

    static File dosya(Context c) { return new File(c.getFilesDir(), "guncelleme.apk"); }

    static int kurulu(Context c) {
        try {
            return c.getPackageManager().getPackageInfo(c.getPackageName(), 0).versionCode;
        } catch (PackageManager.NameNotFoundException e) {
            return Integer.MAX_VALUE;
        }
    }

    /** İnternet yoksa ya da site yanıt vermezse sessizce geçer; oyun her durumda oynanır. */
    void denetle() {
        new Thread(new Runnable() {
            @Override public void run() {
                try {
                    ByteArrayOutputStream b = new ByteArrayOutputStream();
                    al(ADRES + "surum.json", b, 64 * 1024, null);
                    final Surum s = new Surum(b.toString("UTF-8"));
                    if (s.kod <= kurulu(ekran)) {
                        dosya(ekran).delete();
                        return;
                    }
                    ekranda(new Runnable() { @Override public void run() { sor(s); } });
                } catch (IOException | JSONException | RuntimeException e) {
                    // sonraki açılışta yeniden bakılır
                }
            }
        }).start();
    }

    private void ekranda(final Runnable is) {
        ekran.runOnUiThread(new Runnable() {
            @Override public void run() { if (!ekran.isFinishing()) is.run(); }
        });
    }

    void sor(final Surum s) {
        new AlertDialog.Builder(ekran)
                .setTitle("Yeni sürüm var: " + s.ad)
                .setMessage(s.yeni + "\nSahnelerin silinmez.")
                .setPositiveButton("Güncelle", new DialogInterface.OnClickListener() {
                    @Override public void onClick(DialogInterface d, int w) { indir(s); }
                })
                .setNegativeButton("Sonra", null)
                .show();
    }

    private void indir(final Surum s) {
        final ProgressDialog p = new ProgressDialog(ekran);
        p.setProgressStyle(ProgressDialog.STYLE_HORIZONTAL);
        p.setMessage("İndiriliyor…");
        p.setCancelable(false);
        p.show();
        new Thread(new Runnable() {
            @Override public void run() {
                boolean tamam;
                try {
                    indirDosya(ekran, ADRES, s, new Ilerleme() {
                        @Override public void yuzde(int y) { p.setProgress(y); }
                    });
                    tamam = true;
                } catch (IOException | RuntimeException e) {
                    tamam = false;
                }
                final boolean oldu = tamam;
                ekranda(new Runnable() {
                    @Override public void run() {
                        p.dismiss();
                        if (oldu) kur(); else hata("İndirilemedi. İnternet bağlantına bakıp oyunu yeniden aç.");
                    }
                });
            }
        }).start();
    }

    static void indirDosya(Context c, String kok, Surum s, Ilerleme i) throws IOException {
        File f = dosya(c);
        String ozet;
        OutputStream o = new FileOutputStream(f);
        try {
            ozet = al(kok + s.apk, o, EN_BUYUK, i);
        } finally {
            o.close();
        }
        if (!ozet.equalsIgnoreCase(s.sha256)) {
            f.delete();
            throw new IOException("dosya eksik ya da bozuk");
        }
    }

    private void kur() {
        try {
            ekran.startActivity(kurIstegi(ekran));
        } catch (RuntimeException e) {
            hata("Yükleyici açılamadı. " + ADRES + " adresinden indirebilirsin.");
        }
    }

    static Intent kurIstegi(Context c) {
        Intent n = new Intent(Intent.ACTION_VIEW);
        if (Build.VERSION.SDK_INT >= 24) {
            n.setDataAndType(Uri.parse("content://" + c.getPackageName() + ".apk/guncelleme.apk"), APK_TURU);
            n.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        } else {
            // Eski Android content:// adresinden kuramaz; dosya yükleyiciye okunur yapılır.
            c.getFilesDir().setExecutable(true, false);
            dosya(c).setReadable(true, false);
            n.setDataAndType(Uri.fromFile(dosya(c)), APK_TURU);
        }
        return n;
    }

    private void hata(String m) {
        new AlertDialog.Builder(ekran).setMessage(m).setPositiveButton("Tamam", null).show();
    }

    /** Adresi akışa yazar, SHA-256 özetini döndürür. */
    static String al(String adres, OutputStream o, int enBuyuk, Ilerleme i) throws IOException {
        HttpURLConnection b = (HttpURLConnection) new URL(adres).openConnection();
        b.setConnectTimeout(10000);
        b.setReadTimeout(20000);
        b.setUseCaches(false);
        try {
            if (b.getResponseCode() != 200) throw new IOException("yanıt " + b.getResponseCode());
            MessageDigest m = MessageDigest.getInstance("SHA-256");
            int boy = b.getContentLength(), top = 0, son = -1, n;
            byte[] t = new byte[16384];
            InputStream g = b.getInputStream();
            while ((n = g.read(t)) > 0) {
                top += n;
                if (top > enBuyuk) throw new IOException("çok büyük");
                o.write(t, 0, n);
                m.update(t, 0, n);
                int y = boy > 0 ? (int) (100L * top / boy) : 0;
                if (i != null && y != son) i.yuzde(son = y);
            }
            StringBuilder s = new StringBuilder();
            for (byte x : m.digest()) s.append(String.format("%02x", x));
            return s.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new IOException(e.toString());
        } finally {
            b.disconnect();
        }
    }
}
