package online.digital26.asmaclock;

import android.content.Context;
import android.content.Intent;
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
        if (view != null) openExternally(view.getContext(), uri);
        return true;
    }

    @Override
    public boolean shouldOverrideUrlLoading(WebView view, String url) {
        Uri uri = url == null ? null : Uri.parse(url);
        if (stayInApp(uri)) {
            return super.shouldOverrideUrlLoading(view, url);
        }
        if (view != null) openExternally(view.getContext(), uri);
        return true;
    }

    static boolean canOpenExternally(Uri uri) {
        if (uri == null) return false;
        String scheme = uri.getScheme();
        if ("tel".equalsIgnoreCase(scheme)) {
            String number = uri.getSchemeSpecificPart();
            return number != null && number.matches("[+0-9*#().,; -]{3,40}");
        }
        if (!"https".equalsIgnoreCase(scheme)) return false;
        String host = uri.getHost();
        if (host == null) return false;
        String name = host.toLowerCase(java.util.Locale.ROOT);
        String[] allowed = {
            "github.com", "githubusercontent.com", "asmaulhusnal.vercel.app",
            "wa.me", "whatsapp.com", "instagram.com", "facebook.com",
            "tiktok.com", "youtube.com", "youtu.be", "linkedin.com",
            "x.com", "twitter.com"
        };
        for (String domain : allowed) {
            if (name.equals(domain) || name.endsWith("." + domain)) return true;
        }
        return false;
    }

    static boolean openExternally(Context context, Uri uri) {
        if (context == null || !canOpenExternally(uri)) return false;
        try {
            Intent intent = new Intent(
                "tel".equalsIgnoreCase(uri.getScheme()) ? Intent.ACTION_DIAL : Intent.ACTION_VIEW,
                uri
            );
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            context.startActivity(intent);
            return true;
        } catch (Exception ignored) {
            return false;
        }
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
