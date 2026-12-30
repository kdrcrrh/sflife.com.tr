package com.zehra.oyun;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;

/** İndirilen güncelleme dosyasını (yalnız onu) Android'in paket yükleyicisine açar. */
public class ApkSaglayici extends ContentProvider {
    @Override public boolean onCreate() { return true; }

    @Override public ParcelFileDescriptor openFile(Uri uri, String kip) throws FileNotFoundException {
        return ParcelFileDescriptor.open(Guncelleme.dosya(getContext()), ParcelFileDescriptor.MODE_READ_ONLY);
    }

    @Override public String getType(Uri uri) { return Guncelleme.APK_TURU; }

    @Override public Cursor query(Uri uri, String[] s, String k, String[] a, String sira) {
        File f = Guncelleme.dosya(getContext());
        MatrixCursor c = new MatrixCursor(new String[] {OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE});
        c.addRow(new Object[] {f.getName(), f.length()});
        return c;
    }

    @Override public Uri insert(Uri uri, ContentValues d) { return null; }
    @Override public int delete(Uri uri, String k, String[] a) { return 0; }
    @Override public int update(Uri uri, ContentValues d, String k, String[] a) { return 0; }
}
