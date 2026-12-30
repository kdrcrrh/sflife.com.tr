package com.zehra.oyun;

import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Rect;
import android.graphics.RectF;
import android.util.LruCache;
import android.view.MotionEvent;
import android.view.VelocityTracker;
import android.view.View;
import android.view.ViewConfiguration;
import android.widget.OverScroller;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

public class OyunView extends View {
    private static final float GEN = 1280.0f;
    private static final float YUK = 720.0f;
    private final Map<String, Parca> adaGore;
    private float basX;
    private float basY;
    private final Paint boya;
    private final float dp;
    private boolean gizli;
    private int grup;
    private Nesne hayalet;
    private VelocityTracker hiz;
    private final OverScroller kaydirici;
    private final SharedPreferences kayit;
    private final int kayma;
    private float menuKonum;
    private Parca menudenParca;
    private int mod;
    private final List<Nesne> nesneler;
    private final List<Parca> parcalar;
    private final LruCache<String, Bitmap> resimler;
    private String sahne;
    private Nesne secili;
    private float sikBas;
    private float sikOlcek;
    private float sonX;
    private float sonY;
    private long temizleZamani;
    private float tutX;
    private float tutY;
    private Nesne tutulan;
    private static final String[] SAHNELER = {"okul", "restoran", "orman"};
    private static final String[] SAHNE_ADI = {"Okul", "Restoran", "Orman"};
    private static final String[] GRUPLAR = {"zehra", "anne", "baba", "esya", "hayvan"};
    private static final String[] GRUP_ADI = {"Zehra", "Anne", "Baba", "Eşyalar", "Kedi Köpek"};
    private static final String[] DUGMELER = {"+", "−", "Çevir", "Öne", "Sil"};

    private static final class Parca {
        float boy;
        String dosya;
        String grup;
        String sahne;

        private Parca() {
        }
    }

    private static final class Nesne {
        float olcek;
        Parca p;
        boolean ters;
        float x;
        float y;

        private Nesne() {
            this.olcek = 1.0f;
        }
    }

    public OyunView(Context context) {
        super(context);
        this.parcalar = new ArrayList();
        this.adaGore = new HashMap();
        this.nesneler = new ArrayList();
        this.boya = new Paint(3);
        this.grup = 0;
        this.menuKonum = 0.0f;
        this.dp = context.getResources().getDisplayMetrics().density;
        this.kayma = ViewConfiguration.get(context).getScaledTouchSlop();
        this.kaydirici = new OverScroller(context);
        this.kayit = context.getSharedPreferences("sahneler", 0);
        this.resimler = new LruCache<String, Bitmap>((int) (Runtime.getRuntime().maxMemory() / 3)) { // from class: com.zehra.oyun.OyunView.1
            @Override // android.util.LruCache
            public int sizeOf(String str, Bitmap bitmap) {
                return bitmap.getRowBytes() * bitmap.getHeight();
            }
        };
        listeOku();
    }

    private void listeOku() {
        int i;
        try {
            InputStream open = getContext().getAssets().open("liste.json");
            try {
                ByteArrayOutputStream byteArrayOutputStream = new ByteArrayOutputStream();
                byte[] bArr = new byte[4096];
                while (true) {
                    int read = open.read(bArr);
                    if (read <= 0) {
                        break;
                    } else {
                        byteArrayOutputStream.write(bArr, 0, read);
                    }
                }
                JSONArray jSONArray = new JSONArray(byteArrayOutputStream.toString("UTF-8"));
                for (i = 0; i < jSONArray.length(); i++) {
                    JSONObject jSONObject = jSONArray.getJSONObject(i);
                    Parca parca = new Parca();
                    parca.dosya = jSONObject.getString("dosya");
                    parca.grup = jSONObject.getString("grup");
                    parca.sahne = jSONObject.optString("sahne", "");
                    parca.boy = (float) jSONObject.getDouble("boy");
                    this.parcalar.add(parca);
                    this.adaGore.put(parca.dosya, parca);
                }
                if (open != null) {
                    open.close();
                }
            } finally {
            }
        } catch (IOException | JSONException e) {
            throw new IllegalStateException("liste.json okunamadı", e);
        }
    }

    private Bitmap resim(String str) {
        Bitmap bitmap = this.resimler.get(str);
        if (bitmap != null) {
            return bitmap;
        }
        try {
            InputStream open = getContext().getAssets().open(str);
            try {
                Bitmap decodeStream = BitmapFactory.decodeStream(open);
                if (open != null) {
                    open.close();
                }
                if (decodeStream != null) {
                    this.resimler.put(str, decodeStream);
                }
                return decodeStream;
            } finally {
            }
        } catch (IOException unused) {
            return null;
        }
    }

    private float olcek() {
        return Math.max(getWidth() / GEN, getHeight() / YUK);
    }

    private float solKenar() {
        return (getWidth() - (olcek() * GEN)) / 2.0f;
    }

    private float ustKenar() {
        return (getHeight() - (olcek() * YUK)) / 2.0f;
    }

    private float sahneX(float f) {
        return (f - solKenar()) / olcek();
    }

    private float sahneY(float f) {
        return (f - ustKenar()) / olcek();
    }

    private float sekmeBoy() {
        return Math.min(this.dp * 38.0f, getHeight() * 0.095f);
    }

    private float seritBoy() {
        return Math.min(this.dp * 76.0f, getHeight() * 0.18f);
    }

    private float menuBoy() {
        return sekmeBoy() + (this.gizli ? 0.0f : seritBoy());
    }

    private float hucre() {
        return seritBoy() * 1.05f;
    }

    private List<Parca> menudekiler() {
        ArrayList arrayList = new ArrayList();
        for (Parca parca : this.parcalar) {
            if (parca.grup.equals(GRUPLAR[this.grup]) && (parca.sahne.isEmpty() || parca.sahne.equals(this.sahne))) {
                arrayList.add(parca);
            }
        }
        return arrayList;
    }

    private float enCokKaydirma() {
        return Math.max(0.0f, (menudekiler().size() * hucre()) - getWidth());
    }

    private RectF alan(Nesne nesne) {
        Bitmap resim = resim(nesne.p.dosya);
        float f = nesne.p.boy * nesne.olcek;
        float width = (resim == null ? f : (resim.getWidth() * f) / resim.getHeight()) / 2.0f;
        float f2 = f / 2.0f;
        return new RectF(nesne.x - width, nesne.y - f2, nesne.x + width, nesne.y + f2);
    }

    @Override // android.view.View
    protected void onDraw(Canvas canvas) {
        if (this.sahne == null) {
            secimCiz(canvas);
            return;
        }
        float olcek = olcek();
        canvas.save();
        canvas.translate(solKenar(), ustKenar());
        canvas.scale(olcek, olcek);
        Bitmap resim = resim("arka/" + this.sahne + ".jpg");
        this.boya.setColor(-7819064);
        if (resim != null) {
            canvas.drawBitmap(resim, (Rect) null, new RectF(0.0f, 0.0f, GEN, YUK), this.boya);
        } else {
            canvas.drawRect(0.0f, 0.0f, GEN, YUK, this.boya);
        }
        Iterator<Nesne> it = this.nesneler.iterator();
        while (it.hasNext()) {
            nesneCiz(canvas, it.next());
        }
        Nesne nesne = this.hayalet;
        if (nesne != null) {
            nesneCiz(canvas, nesne);
        }
        canvas.restore();
        menuCiz(canvas);
        if (this.secili != null) {
            dugmeleriCiz(canvas);
        }
    }

    private void nesneCiz(Canvas canvas, Nesne nesne) {
        Bitmap resim = resim(nesne.p.dosya);
        if (resim == null) {
            return;
        }
        RectF alan = alan(nesne);
        this.boya.setColor(-1);
        canvas.save();
        if (nesne.ters) {
            canvas.scale(-1.0f, 1.0f, nesne.x, nesne.y);
        }
        canvas.drawBitmap(resim, (Rect) null, alan, this.boya);
        canvas.restore();
        if (nesne == this.secili) {
            this.boya.setStyle(Paint.Style.STROKE);
            this.boya.setStrokeWidth(4.0f);
            this.boya.setColor(-16121);
            canvas.drawRoundRect(alan, 14.0f, 14.0f, this.boya);
            this.boya.setStyle(Paint.Style.FILL);
        }
    }

    private void yazi(Canvas canvas, String str, RectF rectF, float f, int i) {
        this.boya.setColor(i);
        this.boya.setTextAlign(Paint.Align.CENTER);
        this.boya.setFakeBoldText(true);
        this.boya.setTextSize(f);
        float measureText = this.boya.measureText(str);
        if (measureText > rectF.width() * 0.9f) {
            this.boya.setTextSize(((f * rectF.width()) * 0.9f) / measureText);
        }
        canvas.drawText(str, rectF.centerX(), rectF.centerY() - ((this.boya.ascent() + this.boya.descent()) / 2.0f), this.boya);
    }

    private RectF kart(int i) {
        float width = getWidth() * 0.03f;
        float width2 = (getWidth() - (4.0f * width)) / 3.0f;
        float height = getHeight() * 0.36f;
        float f = width + (i * (width2 + width));
        return new RectF(f, height, width2 + f, ((9.0f * width2) / 16.0f) + height);
    }

    private void secimCiz(Canvas canvas) {
        canvas.drawColor(-10832666);
        yazi(canvas, "Nerede oynayalım?", new RectF(0.0f, getHeight() * 0.08f, getWidth(), getHeight() * 0.28f), getHeight() * 0.11f, -1);
        for (int i = 0; i < 3; i++) {
            RectF kart = kart(i);
            this.boya.setColor(-1);
            RectF rectF = new RectF(kart.left - (this.dp * 6.0f), kart.top - (this.dp * 6.0f), kart.right + (this.dp * 6.0f), kart.bottom + (this.dp * 48.0f));
            float f = this.dp;
            canvas.drawRoundRect(rectF, f * 16.0f, f * 16.0f, this.boya);
            Bitmap resim = resim("arka/" + SAHNELER[i] + ".jpg");
            if (resim != null) {
                canvas.drawBitmap(resim, (Rect) null, kart, this.boya);
            }
            yazi(canvas, SAHNE_ADI[i], new RectF(kart.left, kart.bottom, kart.right, kart.bottom + (this.dp * 44.0f)), this.dp * 24.0f, -14730409);
        }
    }

    private RectF sekme(int i) {
        float sekmeBoy = sekmeBoy() * 1.6f;
        float width = (getWidth() - (4.6f * sekmeBoy)) / GRUPLAR.length;
        return new RectF((i * width) + sekmeBoy, 0.0f, sekmeBoy + ((i + 1) * width), sekmeBoy());
    }

    private RectF evDugmesi() {
        return new RectF(0.0f, 0.0f, sekmeBoy() * 1.6f, sekmeBoy());
    }

    private RectF gizleDugmesi() {
        return new RectF(getWidth() - (sekmeBoy() * 4.8f), 0.0f, getWidth() - (sekmeBoy() * 2.8f), sekmeBoy());
    }

    private RectF temizleDugmesi() {
        return new RectF(getWidth() - (sekmeBoy() * 2.8f), 0.0f, getWidth(), sekmeBoy());
    }

    private void menuCiz(Canvas canvas) {
        int i;
        Bitmap resim;
        this.boya.setColor(-285212673);
        canvas.drawRect(0.0f, 0.0f, getWidth(), menuBoy(), this.boya);
        yazi(canvas, "Geri", evDugmesi(), sekmeBoy() * 0.45f, -14730409);
        int i2 = 0;
        int i3 = 0;
        while (true) {
            i = -1;
            if (i3 >= GRUPLAR.length) {
                break;
            }
            RectF sekme = sekme(i3);
            this.boya.setColor(i3 == this.grup ? -10832666 : -1839627);
            RectF rectF = new RectF(sekme.left + 3.0f, sekme.top + 3.0f, sekme.right - 3.0f, sekme.bottom - 3.0f);
            float f = this.dp;
            canvas.drawRoundRect(rectF, f * 10.0f, f * 10.0f, this.boya);
            yazi(canvas, GRUP_ADI[i3], sekme, sekmeBoy() * 0.48f, i3 == this.grup ? -1 : -14730409);
            i3++;
        }
        yazi(canvas, this.gizli ? "Menü aç" : "Gizle", gizleDugmesi(), sekmeBoy() * 0.45f, -14730409);
        yazi(canvas, System.currentTimeMillis() < this.temizleZamani ? "Emin misin?" : "Temizle", temizleDugmesi(), sekmeBoy() * 0.45f, -4179669);
        if (this.gizli) {
            return;
        }
        List<Parca> menudekiler = menudekiler();
        float hucre = hucre();
        float sekmeBoy = sekmeBoy();
        float menuBoy = menuBoy();
        this.boya.setColor(-1);
        while (i2 < menudekiler.size()) {
            float f2 = (i2 * hucre) - this.menuKonum;
            if (f2 + hucre >= 0.0f && f2 <= getWidth() && (resim = resim(menudekiler.get(i2).dosya)) != null) {
                float min = Math.min((hucre - 10.0f) / resim.getWidth(), ((menuBoy - sekmeBoy) - 10.0f) / resim.getHeight());
                float f3 = f2 + (hucre / 2.0f);
                float f4 = (sekmeBoy + menuBoy) / 2.0f;
                this.boya.setColor(i);
                float width = (resim.getWidth() * min) / 2.0f;
                float height = (resim.getHeight() * min) / 2.0f;
                canvas.drawBitmap(resim, (Rect) null, new RectF(f3 - width, f4 - height, f3 + width, f4 + height), this.boya);
            }
            i2++;
            i = -1;
        }
    }

    private RectF dugme(int i) {
        float min = Math.min(this.dp * 48.0f, getHeight() * 0.11f);
        float f = 0.2f * min;
        float width = (getWidth() - ((min * 5.0f) + (5.0f * f))) + (i * (min + f));
        return new RectF(width, (getHeight() - min) - f, min + width, getHeight() - f);
    }

    private void dugmeleriCiz(Canvas canvas) {
        int i = 0;
        while (true) {
            String[] strArr = DUGMELER;
            if (i >= strArr.length) {
                return;
            }
            RectF dugme = dugme(i);
            this.boya.setColor(i == 4 ? -1618884 : -285212673);
            canvas.drawCircle(dugme.centerX(), dugme.centerY(), dugme.width() / 2.0f, this.boya);
            yazi(canvas, strArr[i], dugme, dugme.width() * (i < 2 ? 0.6f : 0.32f), i == 4 ? -1 : -14730409);
            i++;
        }
    }

    @Override // android.view.View
    public boolean onTouchEvent(MotionEvent motionEvent) {
        float x = motionEvent.getX();
        float y = motionEvent.getY();
        if (this.sahne == null) {
            if (motionEvent.getActionMasked() == 1) {
                for (int i = 0; i < 3; i++) {
                    RectF kart = kart(i);
                    if (x >= kart.left && x <= kart.right && y >= kart.top && y <= kart.bottom + (this.dp * 48.0f)) {
                        ac(SAHNELER[i]);
                    }
                }
            }
            return true;
        }
        int actionMasked = motionEvent.getActionMasked();
        if (actionMasked == 0) {
            basla(x, y);
        } else if (actionMasked == 1) {
            birak(x, y);
        } else if (actionMasked == 2) {
            tasi(motionEvent, x, y);
        } else if (actionMasked != 3) {
            if (actionMasked == 5 && motionEvent.getPointerCount() == 2 && this.mod != 4 && this.secili != null) {
                this.mod = 5;
                this.sikBas = aralik(motionEvent);
                this.sikOlcek = this.secili.olcek;
            }
        } else {
            this.hayalet = null;
            this.tutulan = null;
            this.mod = 0;
        }
        invalidate();
        return true;
    }

    private static float aralik(MotionEvent motionEvent) {
        float x = motionEvent.getX(0) - motionEvent.getX(1);
        float y = motionEvent.getY(0) - motionEvent.getY(1);
        return Math.max(1.0f, (float) Math.sqrt((x * x) + (y * y)));
    }

    private void basla(float f, float f2) {
        this.sonX = f;
        this.basX = f;
        this.sonY = f2;
        this.basY = f2;
        this.mod = 0;
        if (this.secili != null) {
            for (int i = 0; i < DUGMELER.length; i++) {
                if (dugme(i).contains(f, f2)) {
                    dugmeyeBas(i);
                    return;
                }
            }
        }
        if (f2 < sekmeBoy()) {
            if (evDugmesi().contains(f, f2)) {
                geri();
                return;
            }
            if (temizleDugmesi().contains(f, f2)) {
                temizle();
                return;
            }
            if (gizleDugmesi().contains(f, f2)) {
                this.gizli = !this.gizli;
                return;
            }
            for (int i2 = 0; i2 < GRUPLAR.length; i2++) {
                if (sekme(i2).contains(f, f2)) {
                    this.grup = i2;
                    this.gizli = false;
                    this.menuKonum = 0.0f;
                    this.kaydirici.forceFinished(true);
                }
            }
            return;
        }
        Parca parca = null;
        if (f2 < menuBoy()) {
            this.kaydirici.forceFinished(true);
            List<Parca> menudekiler = menudekiler();
            int hucre = (int) ((f + this.menuKonum) / hucre());
            if (hucre >= 0 && hucre < menudekiler.size()) {
                parca = menudekiler.get(hucre);
            }
            this.menudenParca = parca;
            this.hiz = VelocityTracker.obtain();
            this.mod = 1;
            return;
        }
        float sahneX = sahneX(f);
        float sahneY = sahneY(f2);
        this.secili = null;
        for (int size = this.nesneler.size() - 1; size >= 0; size--) {
            Nesne nesne = this.nesneler.get(size);
            if (dokunuyor(nesne, sahneX, sahneY)) {
                this.tutulan = nesne;
                this.secili = nesne;
                this.tutX = nesne.x - sahneX;
                this.tutY = nesne.y - sahneY;
                this.mod = 3;
                return;
            }
        }
    }

    private boolean dokunuyor(Nesne nesne, float f, float f2) {
        RectF alan = alan(nesne);
        Bitmap resim = resim(nesne.p.dosya);
        if (resim == null || !alan.contains(f, f2)) {
            return false;
        }
        float width = (f - alan.left) / alan.width();
        if (nesne.ters) {
            width = 1.0f - width;
        }
        return (resim.getPixel(Math.min(resim.getWidth() - 1, (int) (width * ((float) resim.getWidth()))), Math.min(resim.getHeight() - 1, (int) (((f2 - alan.top) / alan.height()) * ((float) resim.getHeight())))) >>> 24) > 40;
    }

    private void tasi(MotionEvent motionEvent, float f, float f2) {
        Nesne nesne;
        Nesne nesne2;
        int i = this.mod;
        if (i == 5) {
            if (motionEvent.getPointerCount() < 2 || (nesne2 = this.secili) == null) {
                return;
            }
            nesne2.olcek = sinirla((this.sikOlcek * aralik(motionEvent)) / this.sikBas);
            return;
        }
        if (i == 1) {
            this.hiz.addMovement(motionEvent);
            float abs = Math.abs(f - this.basX);
            float f3 = f2 - this.basY;
            if (this.menudenParca != null && f3 > this.kayma && f3 > abs) {
                Nesne nesne3 = new Nesne();
                this.hayalet = nesne3;
                nesne3.p = this.menudenParca;
                this.mod = 4;
            } else if (abs > this.kayma) {
                this.mod = 2;
            }
        }
        if (this.mod == 2 && this.menudenParca != null && f2 > menuBoy() + this.kayma) {
            Nesne nesne4 = new Nesne();
            this.hayalet = nesne4;
            nesne4.p = this.menudenParca;
            this.mod = 4;
        }
        int i2 = this.mod;
        if (i2 == 2) {
            this.hiz.addMovement(motionEvent);
            this.menuKonum = Math.max(0.0f, Math.min(enCokKaydirma(), this.menuKonum - (f - this.sonX)));
        } else if (i2 == 3 && (nesne = this.tutulan) != null) {
            nesne.x = sahneX(f) + this.tutX;
            this.tutulan.y = sahneY(f2) + this.tutY;
        } else if (i2 == 4) {
            this.hayalet.x = sahneX(f);
            this.hayalet.y = sahneY(f2);
        }
        this.sonX = f;
        this.sonY = f2;
    }

    private void birak(float f, float f2) {
        Nesne nesne;
        VelocityTracker velocityTracker;
        int i = this.mod;
        if (i == 1 && this.menudenParca != null) {
            Nesne nesne2 = new Nesne();
            nesne2.p = this.menudenParca;
            nesne2.x = 640.0f;
            nesne2.y = (sahneY(getHeight()) - (nesne2.p.boy / 2.0f)) - 30.0f;
            this.nesneler.add(nesne2);
            this.secili = nesne2;
            ekranda(nesne2);
        } else if (i == 2 && (velocityTracker = this.hiz) != null) {
            velocityTracker.computeCurrentVelocity(1000);
            this.kaydirici.fling((int) this.menuKonum, 0, (int) (-this.hiz.getXVelocity()), 0, 0, (int) enCokKaydirma(), 0, 0);
        } else if (i != 4 || this.hayalet == null) {
            if (i == 3 && this.tutulan != null && f2 < menuBoy()) {
                this.nesneler.remove(this.tutulan);
                this.secili = null;
            } else if (this.mod == 3 && (nesne = this.tutulan) != null) {
                ekranda(nesne);
            }
        } else if (f2 > menuBoy()) {
            this.nesneler.add(this.hayalet);
            Nesne nesne3 = this.hayalet;
            this.secili = nesne3;
            ekranda(nesne3);
        }
        VelocityTracker velocityTracker2 = this.hiz;
        if (velocityTracker2 != null) {
            velocityTracker2.recycle();
            this.hiz = null;
        }
        this.hayalet = null;
        this.tutulan = null;
        this.mod = 0;
    }

    private void ekranda(Nesne nesne) {
        nesne.y = Math.min(nesne.y, sahneY(getHeight()) - ((nesne.p.boy * nesne.olcek) / 2.0f));
        nesne.x = Math.max(sahneX(0.0f), Math.min(sahneX(getWidth()), nesne.x));
    }

    @Override // android.view.View
    public void computeScroll() {
        if (this.kaydirici.computeScrollOffset()) {
            this.menuKonum = this.kaydirici.getCurrX();
            invalidate();
        }
    }

    private static float sinirla(float f) {
        return Math.max(0.3f, Math.min(3.0f, f));
    }

    private void dugmeyeBas(int i) {
        Nesne nesne = this.secili;
        if (i == 0) {
            nesne.olcek = sinirla(nesne.olcek * 1.15f);
            return;
        }
        if (i == 1) {
            nesne.olcek = sinirla(nesne.olcek / 1.15f);
            return;
        }
        if (i == 2) {
            nesne.ters = !nesne.ters;
        } else if (i == 3) {
            this.nesneler.remove(nesne);
            this.nesneler.add(nesne);
        } else {
            this.nesneler.remove(nesne);
            this.secili = null;
        }
    }

    private void temizle() {
        if (System.currentTimeMillis() < this.temizleZamani) {
            this.nesneler.clear();
            this.secili = null;
            this.temizleZamani = 0L;
        } else {
            this.temizleZamani = System.currentTimeMillis() + 2500;
            postInvalidateDelayed(2600L);
        }
    }

    private void ac(String str) {
        this.sahne = str;
        this.grup = 0;
        this.menuKonum = 0.0f;
        this.secili = null;
        this.nesneler.clear();
        try {
            JSONArray jSONArray = new JSONArray(this.kayit.getString(str, "[]"));
            for (int i = 0; i < jSONArray.length(); i++) {
                JSONObject jSONObject = jSONArray.getJSONObject(i);
                Nesne nesne = new Nesne();
                nesne.p = this.adaGore.get(jSONObject.getString("d"));
                if (nesne.p != null) {
                    nesne.x = (float) jSONObject.getDouble("x");
                    nesne.y = (float) jSONObject.getDouble("y");
                    nesne.olcek = (float) jSONObject.getDouble("k");
                    nesne.ters = jSONObject.getBoolean("t");
                    this.nesneler.add(nesne);
                }
            }
        } catch (JSONException unused) {
            this.nesneler.clear();
        }
        invalidate();
    }

    void kaydet() {
        if (this.sahne == null) {
            return;
        }
        JSONArray jSONArray = new JSONArray();
        try {
            for (Nesne nesne : this.nesneler) {
                jSONArray.put(new JSONObject().put("d", nesne.p.dosya).put("x", nesne.x).put("y", nesne.y).put("k", nesne.olcek).put("t", nesne.ters));
            }
            this.kayit.edit().putString(this.sahne, jSONArray.toString()).apply();
        } catch (JSONException unused) {
        }
    }

    boolean geri() {
        if (this.sahne == null) {
            return false;
        }
        kaydet();
        this.sahne = null;
        this.secili = null;
        invalidate();
        return true;
    }
}
