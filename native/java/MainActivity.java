package com.arthurfranco.nicks;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(NicksPlugin.class);
        super.onCreate(savedInstanceState);
        NicksPlugin.apply(this, true); // tela cheia desde a abertura
    }
}
