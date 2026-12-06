package online.digital26.asmaclock;

import android.net.Uri;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeWebViewClient;

public class AsmaWebViewClient extends BridgeWebViewClient {
    public AsmaWebViewClient(Bridge bridge) {
        super(bridge);
    }

    @Override
    public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
        Uri uri = request != null ? request.getUrl() : null;
        if (stayInApp(uri)) {
            return super.shouldOverrideUrlLoading(view, request);
        }
        return true;
    }

    static boolean stayInApp(Uri uri) {
        if (uri == null) return false;
        String scheme = uri.getScheme();
        if (scheme == null) return false;
        if ("about".equalsIgnoreCase(scheme) || "data".equalsIgnoreCase(scheme)) return true;
        if (!"https".equalsIgnoreCase(scheme) && !"http".equalsIgnoreCase(scheme)) return false;
        String host = uri.getHost();
        if (host == null) return false;
        String name = host.toLowerCase();
        return "localhost".equals(name) || "127.0.0.1".equals(name);
    }
}
