package online.digital26.asmaclock;

import android.content.Intent;
import android.os.Bundle;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(AsmaAlarmsPlugin.class);
        registerPlugin(GoogleCredentialPlugin.class);
        super.onCreate(savedInstanceState);
        if (getBridge() != null && getBridge().getWebView() != null) {
            WebView view = getBridge().getWebView();
            view.setWebViewClient(new AsmaWebViewClient(getBridge()));
            view.setOnLongClickListener(v -> {
                WebView.HitTestResult hit = view.getHitTestResult();
                int type = hit == null ? WebView.HitTestResult.UNKNOWN_TYPE : hit.getType();
                return type == WebView.HitTestResult.IMAGE_TYPE
                    || type == WebView.HitTestResult.SRC_IMAGE_ANCHOR_TYPE
                    || type == WebView.HitTestResult.SRC_ANCHOR_TYPE
                    || type == WebView.HitTestResult.PHONE_TYPE
                    || type == WebView.HitTestResult.EMAIL_TYPE
                    || type == WebView.HitTestResult.GEO_TYPE;
            });
            view.postDelayed(() -> {
                deliverTaskIntent(getIntent());
                deliverCivicAuth(getIntent());
            }, 900);
        }
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView view = getBridge() == null ? null : getBridge().getWebView();
                if (view == null) {
                    setEnabled(false);
                    getOnBackPressedDispatcher().onBackPressed();
                    return;
                }
                view.evaluateJavascript(
                    "(function(){try{if(typeof AsmaBack==='function'&&AsmaBack())return '1';}catch(e){}return '0';})()",
                    value -> {
                        if (value != null && value.contains("1")) return;
                        if (view.canGoBack()) {
                            view.goBack();
                            return;
                        }
                        setEnabled(false);
                        getOnBackPressedDispatcher().onBackPressed();
                    }
                );
            }
        });
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        deliverTaskIntent(intent);
        deliverCivicAuth(intent);
    }

    private void deliverTaskIntent(Intent intent) {
        if (intent == null || getBridge() == null || getBridge().getWebView() == null) return;
        String salah = intent.getStringExtra(AdhanPlayerService.EXTRA_SALAH);
        String fast = intent.getStringExtra("fast");
        if (salah == null && fast == null) return;
        String js;
        if (salah != null && salah.matches("^(fajr|dhuhr|asr|maghrib|isha)$")) {
            startService(new Intent(this, AdhanPlayerService.class).setAction(AdhanPlayerService.ACTION_STOP));
            js = "(function(){try{if(window.AsmaMarkSalah)window.AsmaMarkSalah('" + salah + "');}catch(e){}})()";
        } else if ("1".equals(fast)) {
            js = "(function(){try{if(window.AsmaMarkFast)window.AsmaMarkFast(true);}catch(e){}})()";
        } else {
            return;
        }
        getBridge().getWebView().evaluateJavascript(js, null);
        intent.removeExtra(AdhanPlayerService.EXTRA_SALAH);
        intent.removeExtra("fast");
    }

    private void deliverCivicAuth(Intent intent) {
        if (intent == null || getBridge() == null || getBridge().getWebView() == null) return;
        android.net.Uri data = intent.getData();
        if (data == null) return;
        if (!"online.digital26.asmaclock".equals(data.getScheme()) || !"civic-auth".equals(data.getHost())) return;
        String verifier = data.getQueryParameter("neon_auth_session_verifier");
        if (verifier == null || !verifier.matches("^[A-Za-z0-9._~-]{8,512}$")) {
            android.util.Log.e("AsmaCivicAuth", "Google return did not include a usable session verifier");
            return;
        }
        String url = "https://localhost/civic.html?neon_auth_session_verifier=" + android.net.Uri.encode(verifier);
        getBridge().getWebView().loadUrl(url);
        intent.setData(null);
    }
}
