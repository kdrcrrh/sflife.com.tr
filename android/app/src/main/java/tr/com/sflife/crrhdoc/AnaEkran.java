package tr.com.sflife.crrhdoc;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.OutputStream;

/** CRRH-DOC sitesini gösterir; sitenin ürettiği Word/PDF dosyasını kullanıcının seçtiği yere kaydeder. */
public class AnaEkran extends Activity {
    private static final String ALAN = "sflife.com.tr", ADRES = "https://" + ALAN + "/crrhdoc/";
    private static final int KAYDET = 1;
    private WebView web;
    private byte[] bekleyen;

    @Override
    protected void onCreate(Bundle durum) {
        super.onCreate(durum);
        web = new WebView(this);
        WebSettings ayar = web.getSettings();
        ayar.setJavaScriptEnabled(true);
        ayar.setDomStorageEnabled(true);
        ayar.setAllowFileAccess(false);
        ayar.setAllowContentAccess(false);
        web.addJavascriptInterface(new Kopru(), "CrrhKopru");
        web.setWebViewClient(new WebViewClient() {
            // Köprü yalnız kendi sitemize açık: başka adres tarayıcıda açılır.
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest istek) {
                Uri u = istek.getUrl();
                String yol = u.getPath() == null ? "" : u.getPath();
                if ("https".equals(u.getScheme()) && ALAN.equals(u.getHost()) && yol.startsWith("/crrhdoc/")) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException ignored) { }
                return true;
            }

            @Override
            public void onReceivedError(WebView v, WebResourceRequest istek, WebResourceError hata) {
                if (!istek.isForMainFrame()) return;
                v.loadDataWithBaseURL(null, "<meta name=viewport content='width=device-width'><body style='font-family:sans-serif;text-align:center;padding:48px 24px'>"
                        + "<h2>Bağlantı Kurulamadı</h2><p>İnternet bağlantınızı kontrol edin.</p><p><a href='" + ADRES + "'>Yeniden Dene</a></p>", "text/html", "utf-8", null);
            }
        });
        setContentView(web);
        web.loadUrl(ADRES);
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack(); else super.onBackPressed();
    }

    private final class Kopru {
        @JavascriptInterface
        public void kaydet(String ad, String tur, String veri) {
            byte[] dosya = Base64.decode(veri, Base64.DEFAULT);
            runOnUiThread(() -> {
                bekleyen = dosya;
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(tur).putExtra(Intent.EXTRA_TITLE, ad);
                try { startActivityForResult(i, KAYDET); } catch (ActivityNotFoundException e) { bildir("Dosya kaydedilemedi."); }
            });
        }
    }

    @Override
    protected void onActivityResult(int istek, int sonuc, Intent veri) {
        if (istek != KAYDET) return;
        byte[] dosya = bekleyen;
        bekleyen = null;
        if (sonuc != RESULT_OK || veri == null || veri.getData() == null || dosya == null) return;
        try (OutputStream o = getContentResolver().openOutputStream(veri.getData())) {
            o.write(dosya);
            bildir("Dosya kaydedildi.");
        } catch (Exception e) {
            bildir("Dosya kaydedilemedi.");
        }
    }

    private void bildir(String m) { Toast.makeText(this, m, Toast.LENGTH_LONG).show(); }
}
