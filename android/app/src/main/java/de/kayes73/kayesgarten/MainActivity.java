package de.kayes73.kayesgarten;

import android.app.Activity;
import android.content.pm.ActivityInfo;
import android.graphics.Color;
import android.os.Bundle;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** Zeigt das Spiel (assets/index.html) in einer WebView an. */
public class MainActivity extends Activity {
    private WebView web;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        // Tablets dürfen drehen, Handys bleiben im Hochformat
        setRequestedOrientation(getResources().getConfiguration().smallestScreenWidthDp >= 600
            ? ActivityInfo.SCREEN_ORIENTATION_FULL_USER
            : ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
        getWindow().setStatusBarColor(Color.parseColor("#3f7d3a"));
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true); // Spielstand (localStorage)
        s.setAllowFileAccess(true);
        s.setMediaPlaybackRequiresUserGesture(false); // Musik & Töne
        web.setBackgroundColor(Color.parseColor("#cfe8b8"));
        web.setWebViewClient(new WebViewClient());
        setContentView(web);
        if (state != null) web.restoreState(state);
        else web.loadUrl("file:///android_asset/index.html");
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    /** Zurück-Taste: im Level zum Garten, im Garten App schließen. */
    @Override
    public void onBackPressed() {
        web.evaluateJavascript(
            "(function(){var m=document.getElementById('modal');"
            + "if(m&&!m.classList.contains('hidden'))return 1;"
            + "var sh=document.getElementById('run-shop');"
            + "if(sh&&!sh.classList.contains('hidden')){sh.classList.add('hidden');return 1}"
            + "var map={'help-screen':'help-back','game-screen':'back-btn','market-screen':'market-back','run-screen':'run-back'};"
            + "for(var id in map){var s=document.getElementById(id);"
            + "if(s&&s.classList.contains('active')){document.getElementById(map[id]).click();return 1}}"
            + "return 0})()",
            v -> { if (!"1".equals(v)) finish(); });
    }

    @Override protected void onPause() {
        web.evaluateJavascript("window.Sound&&Sound.suspend()", null);
        super.onPause(); web.onPause();
    }
    @Override protected void onResume() {
        super.onResume(); web.onResume();
        web.evaluateJavascript("window.Sound&&Sound.resume()", null);
    }
}
