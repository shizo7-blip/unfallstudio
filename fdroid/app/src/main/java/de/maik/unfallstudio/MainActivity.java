/* SPDX-License-Identifier: GPL-3.0-or-later
 * Unfallstudio — IN ENTWICKLUNG / DEVELOPMENT BUILD
 * Copyright (C) 2026 Unfallstudio contributors.
 * Visible development watermark: app/assets/www/development.js.
 */
package de.maik.unfallstudio;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.util.Base64;
import android.webkit.*;
import java.io.*;
import java.util.*;
import org.json.JSONObject;

public final class MainActivity extends Activity {
    private static final String ORIGIN = "https://appassets.androidplatform.net/";
    private static final int OPEN_FILE = 401, SAVE_FILE = 402;
    private WebView web;
    private ValueCallback<Uri[]> chooser;
    private File pendingSave;
    private final Map<String, File> prepared = Collections.synchronizedMap(new HashMap<>());
    private final long maxBytes = 100_000_000L;

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        web = new WebView(this);
        setContentView(web);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setMediaPlaybackRequiresUserGesture(false);
        web.addJavascriptInterface(new FilesBridge(), "OfflineFiles");
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                // Local project images, map data and generated exports have no network origin.
                if ("data".equals(uri.getScheme()) || "blob".equals(uri.getScheme())) return null;
                if ("https".equals(uri.getScheme()) && "appassets.androidplatform.net".equals(uri.getHost())) {
                    String path = uri.getPath();
                    if (path == null || path.contains("..") || path.contains("\\")) return blocked();
                    if (path.equals("/")) path = "/index.html";
                    String mime = path.endsWith(".js") ? "application/javascript" : path.endsWith(".css") ? "text/css" : path.endsWith(".png") ? "image/png" : path.endsWith(".webp") ? "image/webp" : path.endsWith(".svg") ? "image/svg+xml" : path.endsWith(".webmanifest") ? "application/manifest+json" : "text/html";
                    try { return new WebResourceResponse(mime, "UTF-8", getAssets().open("www" + path)); }
                    catch (IOException e) { return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", Collections.emptyMap(), new ByteArrayInputStream(new byte[0])); }
                }
                String host = uri.getHost();
                if ("https".equals(uri.getScheme()) && ("data.geobasis-bb.de".equals(host) || "isk.geobasis-bb.de".equals(host))) return null;
                return blocked();
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if (request.getUrl().toString().startsWith(ORIGIN)) return false;
                if (request.isForMainFrame() && request.hasGesture() && "https".equals(request.getUrl().getScheme())) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, request.getUrl())); } catch (Exception ignored) { }
                }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (chooser != null) chooser.onReceiveValue(null);
                chooser = callback;
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
                try { startActivityForResult(intent, OPEN_FILE); return true; }
                catch (Exception e) { chooser = null; callback.onReceiveValue(null); return true; }
            }
        });
        web.loadUrl(ORIGIN + "index.html");
    }
    private WebResourceResponse blocked() {
        return new WebResourceResponse("text/plain", "UTF-8", 403, "Blocked", Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }
    private void message(String text) { runOnUiThread(() -> web.evaluateJavascript("if(typeof status==='function')status(" + JSONObject.quote(text) + ")", null)); }
    private static String safeName(String value) {
        String name = value == null ? "Unfallstudio-Datei" : value.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "_");
        return name.substring(0, Math.min(name.length(), 180));
    }
    private final class FilesBridge {
        @JavascriptInterface public synchronized String begin(String name, String mime) {
            if (prepared.size() >= 3) return "";
            try { String id = UUID.randomUUID().toString(); File file = File.createTempFile("unfallstudio-", ".export", getCacheDir()); prepared.put(id, file); return id; }
            catch (IOException e) { return ""; }
        }
        @JavascriptInterface public synchronized boolean append(String id, String encoded) {
            File file = prepared.get(id);
            if (file == null || encoded == null || encoded.length() > 70_000) return false;
            try { byte[] bytes = Base64.decode(encoded, Base64.DEFAULT); if (file.length() + bytes.length > maxBytes) return false; try (OutputStream output = new FileOutputStream(file, true)) { output.write(bytes); } return true; }
            catch (Exception e) { return false; }
        }
        @JavascriptInterface public void finish(String id, String name, String mime) {
            final File file;
            synchronized (this) { file = prepared.remove(id); }
            if (file == null) { message("Exportdatei fehlt. Bitte erneut speichern."); return; }
            runOnUiThread(() -> {
                if (pendingSave != null) { file.delete(); message("Zuerst den offenen Speicherdialog abschließen."); return; }
                pendingSave = file;
                Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mime != null && mime.matches("[a-zA-Z0-9.+-]+/[a-zA-Z0-9.+-]+") ? mime : "application/octet-stream");
                intent.putExtra(Intent.EXTRA_TITLE, safeName(name));
                try { startActivityForResult(intent, SAVE_FILE); }
                catch (Exception e) { pendingSave.delete(); pendingSave = null; message("Kein Speicherdialog verfügbar."); }
            });
        }
        @JavascriptInterface public synchronized void cancel(String id) { File file = prepared.remove(id); if (file != null) file.delete(); }
    }
    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request == OPEN_FILE && chooser != null) {
            List<Uri> uris = new ArrayList<>();
            if (result == RESULT_OK && data != null) {
                if (data.getClipData() != null) for (int i = 0; i < data.getClipData().getItemCount(); i++) uris.add(data.getClipData().getItemAt(i).getUri());
                else if (data.getData() != null) uris.add(data.getData());
            }
            chooser.onReceiveValue(uris.isEmpty() ? null : uris.toArray(new Uri[0])); chooser = null;
        }
        if (request == SAVE_FILE && pendingSave != null) {
            File file = pendingSave; pendingSave = null;
            if (result != RESULT_OK || data == null || data.getData() == null) { file.delete(); message("Speichern abgebrochen. Projekt bleibt in der App erhalten."); return; }
            Uri destination = data.getData();
            new Thread(() -> {
                try (InputStream input = new FileInputStream(file); OutputStream output = getContentResolver().openOutputStream(destination, "wt")) {
                    if (output == null) throw new IOException();
                    byte[] buffer = new byte[65536]; int count;
                    while ((count = input.read(buffer)) != -1) output.write(buffer, 0, count);
                    output.flush(); message("Datei gespeichert.");
                } catch (Exception e) { message("Datei konnte nicht gespeichert werden. Bitte erneut versuchen."); }
                finally { file.delete(); }
            }, "Unfallstudio-export").start();
        }
    }
    @Override public void onBackPressed() { if (web.canGoBack()) web.goBack(); else super.onBackPressed(); }
    @Override protected void onDestroy() { if (chooser != null) chooser.onReceiveValue(null); if (pendingSave != null) pendingSave.delete(); synchronized (prepared) { for (File file : prepared.values()) file.delete(); prepared.clear(); } if (web != null) { web.removeJavascriptInterface("OfflineFiles"); web.destroy(); } super.onDestroy(); }
}
