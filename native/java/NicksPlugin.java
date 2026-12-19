package com.arthurfranco.nicks;

import android.app.Activity;
import android.graphics.Color;
import android.os.Build;
import android.view.DisplayCutout;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowManager;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

// Tela cheia de verdade: o app desenha por baixo das barras e da câmera.
@CapacitorPlugin(name = "Nicks")
public class NicksPlugin extends Plugin {

    static void apply(Activity a, boolean on) {
        Window w = a.getWindow();
        WindowCompat.setDecorFitsSystemWindows(w, !on);
        w.setStatusBarColor(on ? Color.TRANSPARENT : Color.parseColor("#e2302a"));
        w.setNavigationBarColor(on ? Color.TRANSPARENT : Color.parseColor("#121016"));
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams lp = w.getAttributes();
            if (!on) lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_DEFAULT;
            else if (Build.VERSION.SDK_INT >= 30) lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS;
            else lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            w.setAttributes(lp);
        }
        WindowInsetsControllerCompat c = WindowCompat.getInsetsController(w, w.getDecorView());
        if (on) {
            c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            c.hide(WindowInsetsCompat.Type.systemBars());
        } else {
            c.show(WindowInsetsCompat.Type.systemBars());
        }
    }

    @PluginMethod
    public void setFull(PluginCall call) {
        boolean on = Boolean.TRUE.equals(call.getBoolean("on", true));
        getActivity().runOnUiThread(() -> {
            apply(getActivity(), on);
            call.resolve();
        });
    }

    // Área ocupada pela câmera, em pixels de CSS, para o app não esconder texto atrás dela.
    @PluginMethod
    public void cutout(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            JSObject r = new JSObject();
            float d = getActivity().getResources().getDisplayMetrics().density;
            int t = 0, b = 0, l = 0, rr = 0;
            if (Build.VERSION.SDK_INT >= 28) {
                WindowInsets wi = getActivity().getWindow().getDecorView().getRootWindowInsets();
                DisplayCutout dc = wi == null ? null : wi.getDisplayCutout();
                if (dc != null) { t = dc.getSafeInsetTop(); b = dc.getSafeInsetBottom(); l = dc.getSafeInsetLeft(); rr = dc.getSafeInsetRight(); }
            }
            r.put("top", t / d); r.put("bottom", b / d); r.put("left", l / d); r.put("right", rr / d);
            call.resolve(r);
        });
    }
}
