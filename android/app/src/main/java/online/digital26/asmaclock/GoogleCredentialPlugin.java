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

@CapacitorPlugin(name = "GoogleCredential")
public class GoogleCredentialPlugin extends Plugin {
    private static final String GOOGLE_ID_TOKEN_TYPE =
        "com.google.android.libraries.identity.googleid.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL";
    private static final String MODERATOR_URL = "https://asmaulhusnal.netlify.app/civic-review-portal-7m4q9x.html";

    @PluginMethod
    public void signIn(PluginCall call) {
        String webClientId = call.getString("webClientId");
        if (webClientId == null || !webClientId.endsWith(".apps.googleusercontent.com")) {
            call.reject("A valid Google Web OAuth client ID is required.");
            return;
        }
        String nonce = call.getString("nonce");
        try {
            GetSignInWithGoogleOption.Builder button = new GetSignInWithGoogleOption.Builder(webClientId);
            if (nonce != null && !nonce.isEmpty()) button.setNonce(nonce);
            requestGoogle(call, button.build());
        } catch (Exception firstError) {
            try {
                GetGoogleIdOption.Builder oneTap = new GetGoogleIdOption.Builder()
                    .setServerClientId(webClientId)
                    .setFilterByAuthorizedAccounts(false)
                    .setAutoSelectEnabled(false);
                if (nonce != null && !nonce.isEmpty()) oneTap.setNonce(nonce);
                requestGoogle(call, oneTap.build());
            } catch (Exception error) {
                call.reject("Could not start Google sign-in.", error);
            }
        }
    }

    private void requestGoogle(PluginCall call, CredentialOption option) {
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
                            call.reject("Google returned an unsupported credential type.");
                            return;
                        }
                        CustomCredential custom = (CustomCredential) credential;
                        if (!GOOGLE_ID_TOKEN_TYPE.equals(custom.getType())) {
                            call.reject("Google did not return an ID token credential.");
                            return;
                        }
                        GoogleIdTokenCredential google = GoogleIdTokenCredential.createFrom(custom.getData());
                        String idToken = google.getIdToken();
                        if (idToken == null || idToken.isEmpty()) {
                            call.reject("Google returned an empty ID token.");
                            return;
                        }
                        JSObject result = new JSObject();
                        result.put("idToken", idToken);
                        result.put("displayName", google.getDisplayName());
                        result.put("profilePictureUri", google.getProfilePictureUri() == null ? null : google.getProfilePictureUri().toString());
                        call.resolve(result);
                    } catch (Exception error) {
                        call.reject("Could not read the Google credential.", error);
                    }
                }
                @Override
                public void onError(GetCredentialException error) {
                    String detail = error.getClass().getSimpleName();
                    if (error.getMessage() != null && !error.getMessage().trim().isEmpty()) {
                        detail += ": " + error.getMessage().trim();
                    }
                    call.reject("Google sign-in could not complete (" + detail + ").", error);
                }
            });
    }

    @PluginMethod
    public void openModerator(PluginCall call) {
        try {
            Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(MODERATOR_URL));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception error) {
            call.reject("Could not open the moderator website.", error);
        }
    }
}
