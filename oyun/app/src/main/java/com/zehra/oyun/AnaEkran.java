package com.zehra.oyun;

import android.app.Activity;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;

public class AnaEkran extends Activity {
    private OyunView oyun;

    @Override
    protected void onCreate(Bundle durum) {
        super.onCreate(durum);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        oyun = new OyunView(this);
        setContentView(oyun);
        tamEkran();
        if (durum == null) new Guncelleme(this).denetle();
    }

    private void tamEkran() {
        if (Build.VERSION.SDK_INT >= 19) {
            getWindow().getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        }
    }

    @Override
    public void onWindowFocusChanged(boolean odakta) {
        super.onWindowFocusChanged(odakta);
        if (odakta) tamEkran();
    }

    @Override
    protected void onPause() {
        oyun.kaydet();
        super.onPause();
    }

    @Override
    public void onBackPressed() {
        if (!oyun.geri()) super.onBackPressed();
    }
}
