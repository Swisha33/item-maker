package com.itemmaker.app;

import android.app.Activity;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.PushbackInputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.file.Files;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.zip.GZIPInputStream;

/** Item Maker for Android: the same editor as on the computer, shown full screen, with the files saved to Downloads. */
public class MainActivity extends Activity {
    private static final int PICK_FILE = 7;
    private WebView web;
    private final ExecutorService loader = Executors.newFixedThreadPool(3);
    private ValueCallback<Uri[]> fileCallback;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);      // keeps the item, the shelf and the saved pieces
        s.setAllowFileAccess(true);
        s.setSupportZoom(false);
        web.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        web.addJavascriptInterface(new Host(), "AndroidHost");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return !"file".equals(r.getUrl().getScheme());   // the app never leaves its own pages
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = cb;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                try {
                    startActivityForResult(Intent.createChooser(i, "Pick an Item Maker file"), PICK_FILE);
                } catch (Exception e) {
                    fileCallback = null;
                    return false;
                }
                return true;
            }
        });
        setContentView(web);
        if (saved == null) web.loadUrl("file:///android_asset/www/index.html");
        else web.restoreState(saved);
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request != PICK_FILE || fileCallback == null) return;
        Uri[] picked = result == RESULT_OK && data != null && data.getData() != null ? new Uri[] { data.getData() } : null;
        fileCallback.onReceiveValue(picked);
        fileCallback = null;
    }

    @Override
    public void onBackPressed() {
        // first close whatever is open inside the editor; leave the app only when nothing is
        web.evaluateJavascript("!!(window.ItemMaker && window.ItemMaker.back())", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String handled) {
                if (!"true".equals(handled)) moveTaskToBack(true);
            }
        });
    }

    @Override protected void onPause() { super.onPause(); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }

    /** What the editor can ask the phone to do. */
    private class Host {
        /** Loads the shape or the picture of a Roblox item by its number, and keeps a copy on the phone. */
        @JavascriptInterface
        public void fetchAsset(final String id) {
            if (id == null || !id.matches("\\d{1,18}")) return;
            loader.execute(new Runnable() {
                @Override
                public void run() {
                    String data = "";
                    try {
                        File dir = new File(getCacheDir(), "roblox"), f = new File(dir, id);
                        byte[] b;
                        if (f.exists()) b = Files.readAllBytes(f.toPath());
                        else {
                            b = download("https://assetdelivery.roblox.com/v1/asset/?id=" + id);
                            dir.mkdirs();
                            Files.write(f.toPath(), b);
                        }
                        data = Base64.encodeToString(b, Base64.NO_WRAP);
                    } catch (Exception e) {
                        // no connection, or Roblox does not hand it out: the editor keeps showing the flat picture
                    }
                    final String js = "window.RIM_ASSET && RIM_ASSET('" + id + "','" + data + "')";
                    runOnUiThread(new Runnable() {
                        @Override
                        public void run() {
                            web.evaluateJavascript(js, null);
                        }
                    });
                }
            });
        }

        private byte[] download(String url) throws Exception {
            HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
            c.setConnectTimeout(12000);
            c.setReadTimeout(12000);
            try (PushbackInputStream raw = new PushbackInputStream(c.getInputStream(), 2)) {
                // Roblox may send it packed
                int a = raw.read(), b = raw.read();
                if (b >= 0) raw.unread(b);
                if (a >= 0) raw.unread(a);
                InputStream in = a == 0x1f && b == 0x8b ? new GZIPInputStream(raw) : raw;
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                byte[] part = new byte[16384];
                for (int n; (n = in.read(part)) > 0; ) {
                    out.write(part, 0, n);
                    if (out.size() > 12000000) throw new Exception("too big");
                }
                return out.toByteArray();
            } finally {
                c.disconnect();
            }
        }

        /** Opens a download page in the browser. Only GitHub, where the updates are. */
        @JavascriptInterface
        public void open(final String url) {
            if (url == null || !url.startsWith("https://github.com/")) return;
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
                    } catch (Exception e) {
                        Toast.makeText(MainActivity.this, "No browser found", Toast.LENGTH_LONG).show();
                    }
                }
            });
        }

        @JavascriptInterface
        public void save(final String name, final String base64, final String mime, final boolean share) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        String safe = name.replaceAll("[^\\p{L}\\p{N}_.\\- ]", "_");
                        ContentValues v = new ContentValues();
                        v.put(MediaStore.Downloads.DISPLAY_NAME, safe);
                        v.put(MediaStore.Downloads.MIME_TYPE, mime);
                        v.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/ItemMaker");
                        Uri uri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                        OutputStream os = getContentResolver().openOutputStream(uri);
                        os.write(Base64.decode(base64, Base64.DEFAULT));
                        os.close();
                        Toast.makeText(MainActivity.this, "Saved in Downloads / ItemMaker", Toast.LENGTH_LONG).show();
                        if (share) {
                            Intent send = new Intent(Intent.ACTION_SEND);
                            send.setType(mime);
                            send.putExtra(Intent.EXTRA_STREAM, uri);
                            send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                            startActivity(Intent.createChooser(send, "Send " + safe));
                        }
                    } catch (Exception e) {
                        Toast.makeText(MainActivity.this, "Could not save the file", Toast.LENGTH_LONG).show();
                    }
                }
            });
        }
    }
}
