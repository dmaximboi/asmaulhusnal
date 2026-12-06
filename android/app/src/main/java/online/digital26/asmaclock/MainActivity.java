package online.digital26.asmaclock;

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
            getBridge().getWebView().setWebViewClient(new AsmaWebViewClient(getBridge()));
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
}
