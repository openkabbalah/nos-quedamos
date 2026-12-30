"""Abre el APK en el emulador, entra al modo de prueba y saca capturas de cada pantalla."""
import re, subprocess, sys, time

APK, OUT = sys.argv[1], sys.argv[2]
APP = "ar.com.nosquedamos.panel"


def adb(*args):
    return subprocess.run(["adb", *args], check=True, capture_output=True).stdout


def find(label):
    for attempt in range(20):
        adb("shell", "uiautomator", "dump", "/sdcard/ui.xml")
        xml = adb("exec-out", "cat", "/sdcard/ui.xml").decode("utf-8", "ignore")
        for node in re.findall(r"<node [^>]*>", xml):
            texts = re.findall(r'(?:text|content-desc)="([^"]*)"', node)
            if any(t == label or t.startswith(label + ",") for t in texts):
                x1, y1, x2, y2 = map(int, re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', node).groups())
                return (x1 + x2) // 2, (y1 + y2) // 2
        # Si no está a la vista, baja un poco por la lista.
        if attempt >= 2:
            adb("shell", "input", "swipe", "500", "1600", "500", "900", "300")
        time.sleep(1)
    shot("error-" + re.sub(r"\W+", "-", label))
    raise SystemExit("No se encontró: " + label)


def tap(label):
    x, y = find(label)
    adb("shell", "input", "tap", str(x), str(y))
    time.sleep(3)


def shot(name):
    with open(f"{OUT}/{name}.png", "wb") as f:
        f.write(adb("exec-out", "screencap", "-p"))


def back():
    adb("shell", "input", "keyevent", "4")
    time.sleep(2)


adb("install", "-r", APK)
adb("shell", "monkey", "-p", APP, "-c", "android.intent.category.LAUNCHER", "1")
time.sleep(12)
shot("01-ingreso")
tap("Probar con datos de ejemplo")
shot("02-hoy")
tap("Calendario")
shot("03-calendario")
tap("Reservas")
shot("04-reservas")
tap("Más")
shot("05-mas")
tap("Reportes")
shot("06-reportes")
back()
tap("Ajustes")
tap("Alojamiento")
shot("07-ajustes")
back()
back()
tap("Hoy")
tap("Nueva reserva")
shot("08-nueva")
