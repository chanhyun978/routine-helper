package com.smallroutine.app;

import android.app.Activity;
import android.net.Uri;
import android.os.Bundle;
import android.view.ViewGroup;
import android.webkit.ConsoleMessage;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

public class MainActivity extends Activity {
    private static final String ASSET_HOST = "appassets.androidplatform.net";
    private static final String START_URL = "https://" + ASSET_HOST + "/index.html";
    private WebView webView;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        webView = new WebView(this);
        webView.setLayoutParams(new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
        ));
        applySystemBarInsets(webView);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);

        webView.setWebViewClient(new LocalAssetWebViewClient());
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onConsoleMessage(ConsoleMessage consoleMessage) {
                return super.onConsoleMessage(consoleMessage);
            }
        });

        setContentView(webView);
        webView.loadUrl(START_URL);
    }

    private void applySystemBarInsets(WebView view) {
        view.setOnApplyWindowInsetsListener((target, insets) -> {
            target.setPadding(0, insets.getSystemWindowInsetTop(), 0, insets.getSystemWindowInsetBottom());
            return insets;
        });
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
            return;
        }
        super.onBackPressed();
    }

    private final class LocalAssetWebViewClient extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            return openAssetResponse(request.getUrl());
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            return !ASSET_HOST.equals(uri.getHost());
        }

        private WebResourceResponse openAssetResponse(Uri uri) {
            if (!"https".equals(uri.getScheme()) || !ASSET_HOST.equals(uri.getHost())) {
                return null;
            }

            String path = uri.getPath();
            if (path == null || path.equals("/") || path.isBlank()) {
                path = "/index.html";
            }

            if (path.contains("..")) {
                return textResponse(403, "Forbidden");
            }

            String assetPath = "www" + path;
            try {
                InputStream stream = getAssets().open(assetPath);
                WebResourceResponse response = new WebResourceResponse(
                        mimeType(assetPath),
                        encodingFor(assetPath),
                        stream
                );
                response.setResponseHeaders(headersFor(assetPath));
                return response;
            } catch (IOException error) {
                return textResponse(404, "Not found: " + path);
            }
        }

        private WebResourceResponse textResponse(int statusCode, String body) {
            WebResourceResponse response = new WebResourceResponse(
                    "text/plain",
                    "UTF-8",
                    new java.io.ByteArrayInputStream(body.getBytes(java.nio.charset.StandardCharsets.UTF_8))
            );
            response.setStatusCodeAndReasonPhrase(statusCode, statusCode == 403 ? "Forbidden" : "Not Found");
            return response;
        }

        private Map<String, String> headersFor(String assetPath) {
            Map<String, String> headers = new HashMap<>();
            headers.put("Access-Control-Allow-Origin", "https://" + ASSET_HOST);
            if (assetPath.endsWith(".html")) {
                headers.put("Cache-Control", "no-store");
            }
            return headers;
        }

        private String encodingFor(String assetPath) {
            String lower = assetPath.toLowerCase(Locale.ROOT);
            if (lower.endsWith(".png") || lower.endsWith(".jpg") || lower.endsWith(".jpeg") ||
                    lower.endsWith(".webp") || lower.endsWith(".ico")) {
                return null;
            }
            return "UTF-8";
        }

        private String mimeType(String assetPath) {
            String lower = assetPath.toLowerCase(Locale.ROOT);
            if (lower.endsWith(".html")) return "text/html";
            if (lower.endsWith(".css")) return "text/css";
            if (lower.endsWith(".js")) return "text/javascript";
            if (lower.endsWith(".json")) return "application/json";
            if (lower.endsWith(".webmanifest")) return "application/manifest+json";
            if (lower.endsWith(".png")) return "image/png";
            if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
            if (lower.endsWith(".svg")) return "image/svg+xml";
            if (lower.endsWith(".webp")) return "image/webp";
            if (lower.endsWith(".ico")) return "image/x-icon";
            return "application/octet-stream";
        }
    }
}
