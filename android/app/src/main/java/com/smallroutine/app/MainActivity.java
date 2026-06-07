package com.smallroutine.app;

import android.app.Activity;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.webkit.ConsoleMessage;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import android.window.OnBackInvokedDispatcher;

import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

public class MainActivity extends Activity {
    private static final String ASSET_HOST = "appassets.androidplatform.net";
    private static final String START_URL = "https://" + ASSET_HOST + "/index.html";
    private static final long EXIT_BACK_WINDOW_MS = 1800L;
    private static final String BACK_HANDLER_SCRIPT =
            "(function(){" +
                    "try{" +
                    "if(typeof window.SmallRoutineBack==='function'&&window.SmallRoutineBack())return true;" +
                    "var modal=document.querySelector('#modal-root');" +
                    "if(modal&&!modal.hidden){" +
                    "var close=document.querySelector('[data-action=close-modal]');" +
                    "if(close)close.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));" +
                    "return true;" +
                    "}" +
                    "var tabs=['today','routines','review','settings'];" +
                    "var active=document.querySelector('[data-tab-target].is-active');" +
                    "var index=tabs.indexOf(active&&active.dataset.tabTarget);" +
                    "if(index>0){" +
                    "var target=document.querySelector('[data-tab-target='+tabs[index-1]+']');" +
                    "if(target){" +
                    "target.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));" +
                    "return true;" +
                    "}" +
                    "}" +
                    "return false;" +
                    "}catch(error){return false;}" +
                    "})();";
    private FrameLayout rootView;
    private WebView webView;
    private boolean backHandlingInProgress = false;
    private long lastBackPressedAt = 0L;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        configureSystemChrome();

        rootView = new FrameLayout(this);
        rootView.setLayoutParams(new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
        ));
        rootView.setBackgroundColor(Color.rgb(247, 248, 251));
        applySystemBarInsets(rootView);

        webView = new WebView(this);
        webView.setLayoutParams(new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
        ));
        webView.setBackgroundColor(Color.rgb(247, 248, 251));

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

        rootView.addView(webView);
        setContentView(rootView);
        rootView.post(rootView::requestApplyInsets);
        webView.loadUrl(START_URL);
        registerBackHandler();
    }

    private void configureSystemChrome() {
        Window window = getWindow();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            window.setDecorFitsSystemWindows(false);
        }
        window.setStatusBarColor(Color.rgb(247, 248, 251));
        window.setNavigationBarColor(Color.rgb(247, 248, 251));

        int flags = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            flags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        }
        window.getDecorView().setSystemUiVisibility(flags);
    }

    private void applySystemBarInsets(View view) {
        view.setOnApplyWindowInsetsListener((target, insets) -> {
            int topInset;
            int bottomInset;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                Insets bars = insets.getInsets(WindowInsets.Type.systemBars());
                topInset = bars.top;
                bottomInset = bars.bottom;
            } else {
                topInset = insets.getSystemWindowInsetTop();
                bottomInset = insets.getSystemWindowInsetBottom();
            }
            target.setPadding(0, topInset, 0, bottomInset);
            return insets;
        });
    }

    @Override
    public void onBackPressed() {
        handleBackPressed();
    }

    private void registerBackHandler() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT,
                    this::handleBackPressed
            );
        }
    }

    private void handleBackPressed() {
        if (webView == null) {
            handleRootBackPressed();
            return;
        }

        if (backHandlingInProgress) {
            return;
        }

        backHandlingInProgress = true;
        webView.evaluateJavascript(
                BACK_HANDLER_SCRIPT,
                handled -> {
                    backHandlingInProgress = false;
                    if ("true".equals(handled)) {
                        lastBackPressedAt = 0L;
                        return;
                    }

                    if (webView.canGoBack()) {
                        lastBackPressedAt = 0L;
                        webView.goBack();
                        return;
                    }

                    handleRootBackPressed();
                }
        );
    }

    private void handleRootBackPressed() {
        long now = System.currentTimeMillis();
        if (now - lastBackPressedAt <= EXIT_BACK_WINDOW_MS) {
            finish();
            return;
        }

        lastBackPressedAt = now;
        Toast.makeText(this, "한 번 더 누르면 앱을 종료합니다.", Toast.LENGTH_SHORT).show();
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
