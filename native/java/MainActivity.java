package com.arthurfranco.nicks;

import android.os.Bundle;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(NicksPlugin.class);
        super.onCreate(savedInstanceState);
        NicksPlugin.apply(this, true); // tela cheia desde a abertura
        // Gesto/botão de voltar: o Nicks fecha a tela de cima (HQ, coleção, ajustes...).
        // Só quando já está na estante é que o app vai para o fundo.
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (bridge == null || bridge.getWebView() == null) { moveTaskToBack(true); return; }
                bridge.getWebView().evaluateJavascript(
                    "(function(){try{return window.nicksBack&&window.nicksBack()?'1':'0'}catch(e){return '0'}})()",
                    v -> { if (!"\"1\"".equals(v)) moveTaskToBack(true); });
            }
        });
    }
}
