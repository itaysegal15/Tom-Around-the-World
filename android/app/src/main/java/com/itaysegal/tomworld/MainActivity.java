package com.itaysegal.tomworld;

import android.accounts.Account;
import android.accounts.AccountManager;
import android.app.Activity;
import android.content.SharedPreferences;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import com.google.android.gms.auth.api.identity.AuthorizationRequest;
import com.google.android.gms.auth.api.identity.AuthorizationResult;
import com.google.android.gms.auth.api.identity.Identity;
import com.google.android.gms.common.api.Scope;
import org.json.JSONObject;
import java.util.Collections;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** Tom around the world: the game's website in a full-screen window. Updates come from the site itself. */
public class MainActivity extends Activity {
    private static final String URL = "https://itaysegal15.github.io/Tom-Around-the-World/";
    private WebView web;
    private static final int SIGN_IN = 7, PICK = 8;
    private static final String DRIVE_APPDATA = "https://www.googleapis.com/auth/drive.appdata";

    /** The game asks for a Google token for the backup (window.TomAndroid.signIn); the answer goes to KQ.Cloud._native. */
    public class Bridge {
        // interactive: the parent picks the Google account (every time); quiet: the account picked before
        @JavascriptInterface public void signIn(final boolean interactive) { runOnUiThread(() -> { if (interactive) pick(); else authorize(false); }); }
        // disconnect: forget the account (the next connect asks again which one)
        @JavascriptInterface public void signOut() { prefs().edit().remove("account").apply(); }
    }

    private SharedPreferences prefs() { return getSharedPreferences("backup", MODE_PRIVATE); }

    @SuppressWarnings("deprecation")
    private void pick() {
        Intent i = Build.VERSION.SDK_INT >= 26
            ? AccountManager.newChooseAccountIntent(null, null, new String[] { "com.google" }, null, null, null, null)
            : AccountManager.newChooseAccountIntent(null, null, new String[] { "com.google" }, true, null, null, null, null);
        try { startActivityForResult(i, PICK); } catch (Exception e) { authorize(true); }
    }

    private void authorize(boolean interactive) {
        String name = prefs().getString("account", null);
        if (!interactive && name == null) { answer(null); return; }
        AuthorizationRequest.Builder b = AuthorizationRequest.builder()
            .setRequestedScopes(Collections.singletonList(new Scope(DRIVE_APPDATA)));
        if (name != null) b.setAccount(new Account(name, "com.google"));
        AuthorizationRequest req = b.build();
        Identity.getAuthorizationClient(this).authorize(req)
            .addOnSuccessListener(res -> {
                if (res.hasResolution()) {
                    if (!interactive || res.getPendingIntent() == null) { answer(null); return; }
                    try { startIntentSenderForResult(res.getPendingIntent().getIntentSender(), SIGN_IN, null, 0, 0, 0); }
                    catch (Exception e) { answer(null); }
                } else answer(res.getAccessToken());
            })
            .addOnFailureListener(e -> answer(null));
    }

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (code == PICK) {
            String name = data == null ? null : data.getStringExtra(AccountManager.KEY_ACCOUNT_NAME);
            if (result != RESULT_OK || name == null) { answer(null); return; }
            prefs().edit().putString("account", name).apply();
            authorize(true);
            return;
        }
        if (code != SIGN_IN) return;
        try {
            AuthorizationResult r = Identity.getAuthorizationClient(this).getAuthorizationResultFromIntent(data);
            answer(r.getAccessToken());
        } catch (Exception e) { answer(null); }
    }

    private void answer(String token) {
        if (web == null) return;
        String t = token == null ? "null" : JSONObject.quote(token);
        web.evaluateJavascript("window.KQ && KQ.Cloud && KQ.Cloud._native && KQ.Cloud._native(" + t + ")", null);
    }

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        Window w = getWindow();
        w.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams lp = w.getAttributes();
            lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            w.setAttributes(lp);
        }
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(5, 8, 36));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setUserAgentString(s.getUserAgentString() + " TomApp/2");
        web.addJavascriptInterface(new Bridge(), "TomAndroid");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if ("itaysegal15.github.io".equals(u.getHost())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { /* nothing to open it */ }
                return true;
            }
        });
        setContentView(web);
        if (saved != null) web.restoreState(saved); else web.loadUrl(URL);
        hideBars();
    }

    /** Sticky immersive: the system bars appear over the game for a moment and hide again – the game never shrinks. */
    private void hideBars() {
        Window w = getWindow();
        if (Build.VERSION.SDK_INT >= 30) {
            w.setDecorFitsSystemWindows(false);
            WindowInsetsController c = w.getInsetsController();
            if (c != null) {
                c.hide(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            w.getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
        }
    }

    @Override public void onWindowFocusChanged(boolean has) { super.onWindowFocusChanged(has); if (has) hideBars(); }
    @Override protected void onResume() { super.onResume(); hideBars(); if (web != null) web.onResume(); }
    @Override protected void onPause() { if (web != null) web.onPause(); super.onPause(); }
    @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); if (web != null) web.saveState(out); }
    /** Back does nothing: a swipe must not close the game. */
    @Override public void onBackPressed() { }
}
