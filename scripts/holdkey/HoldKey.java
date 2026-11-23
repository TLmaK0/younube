import android.os.SystemClock;
import android.view.InputDevice;
import android.view.KeyEvent;
import java.lang.reflect.Method;

/**
 * Holds a key down for a while, with the repeats a real remote sends (issue #70): `input keyevent`
 * only taps, and the emulator console's keys do not reach Google TV apps. Runs as the shell user
 * through app_process, the way `input` does. See scripts/tv-holdkey.sh.
 * Usage: HoldKey <keycode> <hold-ms> [repeat-every-ms, default 50] [first-repeat-ms, default 400]
 */
public class HoldKey {
    public static void main(String[] args) throws Exception {
        int code = Integer.parseInt(args[0]);
        long hold = Long.parseLong(args[1]);
        long every = args.length > 2 ? Long.parseLong(args[2]) : 50;
        long first = args.length > 3 ? Long.parseLong(args[3]) : 400;
        Class<?> im = Class.forName("android.hardware.input.InputManager");
        Object manager = im.getMethod("getInstance").invoke(null);
        Method inject = im.getMethod("injectInputEvent", android.view.InputEvent.class, int.class);
        long down = SystemClock.uptimeMillis();
        int repeat = 0;
        send(inject, manager, down, down, KeyEvent.ACTION_DOWN, code, 0);
        long next = down + first;
        while (next < down + hold) {
            SystemClock.sleep(Math.max(0, next - SystemClock.uptimeMillis()));
            send(inject, manager, down, next, KeyEvent.ACTION_DOWN, code, ++repeat);
            next += every;
        }
        SystemClock.sleep(Math.max(0, down + hold - SystemClock.uptimeMillis()));
        send(inject, manager, down, SystemClock.uptimeMillis(), KeyEvent.ACTION_UP, code, 0);
        System.out.println("held " + code + " " + hold + " ms, " + repeat + " repeats");
    }

    private static void send(Method inject, Object manager, long down, long at, int action, int code, int repeat)
            throws Exception {
        KeyEvent e = new KeyEvent(down, at, action, code, repeat, 0, -1, 0, 0, InputDevice.SOURCE_KEYBOARD);
        inject.invoke(manager, e, 2); // INJECT_INPUT_EVENT_MODE_WAIT_FOR_FINISH
    }
}
