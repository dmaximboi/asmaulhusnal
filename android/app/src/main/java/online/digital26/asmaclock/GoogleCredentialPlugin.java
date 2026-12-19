package online.digital26.asmaclock;

import android.content.Intent;
import android.net.Uri;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialOption;
import androidx.credentials.CustomCredential;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.exceptions.GetCredentialException;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.libraries.identity.googleid.GetGoogleIdOption;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;
import java.util.concurrent.Executor;
import android.util.Log;

@CapacitorPlugin(name = "GoogleCredential")
public class GoogleCredentialPlugin extends Plugin {
    private static final String TAG = "AsmaGoogleCredential";
    private static final String GOOGLE_ID_TOKEN_TYPE =
        "com.google.android.libraries.identity.googleid.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL";
    private static final String MODERATOR_URL = "https://asmaulhusnal.vercel.app/civic-review-portal-7m4q9x.html";

    @PluginMethod
    public void signIn(PluginCall call) {
        String webClientId = call.getString("webClientId");
        if (webClientId == null || !webClientId.endsWith(".apps.googleusercontent.com")) {
            call.reject("failed");
            return;
        }
        String nonce = call.getString("nonce");
        try {
            requestGoogle(call, oneTap(webClientId, nonce), webClientId, nonce, true);
        } catch (Exception error) {
            Log.e(TAG, "Credential request could not be started: " + error.getClass().getSimpleName() + ": " + String.valueOf(error.getMessage()));
            call.reject("failed");
        }
    }

    private GetGoogleIdOption oneTap(String webClientId, String nonce) {
        GetGoogleIdOption.Builder option = new GetGoogleIdOption.Builder()
            .setServerClientId(webClientId)
            .setFilterByAuthorizedAccounts(false)
            .setAutoSelectEnabled(false);
        if (nonce != null && !nonce.isEmpty()) option.setNonce(nonce);
        return option.build();
    }

    private GetSignInWithGoogleOption signInWithGoogle(String webClientId, String nonce) {
        GetSignInWithGoogleOption.Builder option = new GetSignInWithGoogleOption.Builder(webClientId);
        if (nonce != null && !nonce.isEmpty()) option.setNonce(nonce);
        return option.build();
    }

    private static String failCode(GetCredentialException error) {
        String name = error != null && error.getClass() != null ? error.getClass().getSimpleName() : "";
        String msg = error != null && error.getMessage() != null ? error.getMessage() : "";
        String low = (name + " " + msg).toLowerCase();
        if (low.contains("timeout") || low.contains("network") || low.contains("terminat") || low.contains("unreachable")) {
            return "timeout";
        }
        if (low.contains("cancel") || low.contains("interrupt") || low.contains("closed")) {
            return "cancelled";
        }
        if (low.contains("unavail") || low.contains("play services") || low.contains("nocredential")
            || low.contains("developer") || low.contains("not available")) {
            return "unavailable";
        }
        return "failed";
    }

    private void requestGoogle(PluginCall call, CredentialOption option, String webClientId, String nonce, boolean allowRetry) {
        GetCredentialRequest request = new GetCredentialRequest.Builder()
            .addCredentialOption(option)
            .build();
        CredentialManager manager = CredentialManager.create(getContext());
        Executor executor = ContextCompat.getMainExecutor(getContext());
        manager.getCredentialAsync(getActivity(), request, null, executor,
            new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                @Override
                public void onResult(GetCredentialResponse response) {
                    try {
                        Credential credential = response.getCredential();
                        if (!(credential instanceof CustomCredential)) {
                            call.reject("failed");
                            return;
                        }
                        CustomCredential custom = (CustomCredential) credential;
                        if (!GOOGLE_ID_TOKEN_TYPE.equals(custom.getType())) {
                            call.reject("failed");
                            return;
                        }
                        GoogleIdTokenCredential google = GoogleIdTokenCredential.createFrom(custom.getData());
                        String idToken = google.getIdToken();
                        if (idToken == null || idToken.isEmpty()) {
                            call.reject("failed");
                            return;
                        }
                        JSObject result = new JSObject();
                        result.put("idToken", idToken);
                        result.put("displayName", google.getDisplayName());
                        result.put("profilePictureUri", google.getProfilePictureUri() == null ? null : google.getProfilePictureUri().toString());
                        call.resolve(result);
                    } catch (Exception error) {
                        call.reject("failed");
                    }
                }
                @Override
                public void onError(GetCredentialException error) {
                    String code = failCode(error);
                    if (allowRetry) {
                        try {
                            // Google's recommended explicit button flow is the fallback when
                            // the account chooser is dismissed, no account is available, or
                            // an existing account needs re-authentication.
                            requestGoogle(call, signInWithGoogle(webClientId, nonce), webClientId, nonce, false);
                            return;
                        } catch (Exception retryError) {
                            Log.e(TAG, "Explicit Google sign-in fallback could not start: " + retryError.getClass().getSimpleName() + ": " + String.valueOf(retryError.getMessage()));
                            call.reject(code);
                            return;
                        }
                    }
                    Log.e(TAG, "Google Credential Manager failed: " + code + " / " + (error == null ? "null" : error.getClass().getSimpleName() + ": " + error.getMessage()));
                    call.reject(code);
                }
            });
    }

    @PluginMethod
    public void openBrowser(PluginCall call) {
        String url = call.getString("url");
        try {
            Uri uri = Uri.parse(url == null ? "" : url);
            String host = uri.getHost() == null ? "" : uri.getHost().toLowerCase();
            String path = uri.getPath() == null ? "" : uri.getPath();
            if (!"https".equalsIgnoreCase(uri.getScheme()) || !host.endsWith(".neon.tech") || !path.contains("/sign-in/social/init")) {
                Log.e(TAG, "Refused to open a sign-in address that is not the Neon Auth start page");
                call.reject("failed");
                return;
            }
            Intent intent = new Intent(Intent.ACTION_VIEW, uri);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception error) {
            Log.e(TAG, "Google sign-in browser could not open: " + error.getClass().getSimpleName() + ": " + String.valueOf(error.getMessage()));
            call.reject("unavailable");
        }
    }

    @PluginMethod
    public void openModerator(PluginCall call) {
        try {
            Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(MODERATOR_URL));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception error) {
            call.reject("failed");
        }
    }
}
