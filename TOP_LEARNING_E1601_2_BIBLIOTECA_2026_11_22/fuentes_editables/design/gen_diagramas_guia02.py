#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
gen_diagramas_guia02.py — Diagramas SVG ORIGINALES adicionales de la guía 02 (GitHub Web y CLI).
Uso:  python3 gen_diagramas_guia02.py   (escribe en <raiz>/recursos_visuales/diagramas/)
Genera: github_cuatro_codigos.svg, flujo_gh_auth_login.svg, flujo_local_a_pages.svg
"""
from pathlib import Path
from svgkit import *

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "recursos_visuales" / "diagramas"
OUT.mkdir(parents=True, exist_ok=True)
ALT = {}


def done(svg, name):
    svg.save(OUT / f"{name}.svg")
    ALT[name] = (svg.title, svg.desc)


def cuatro_codigos():
    s = Svg(800, 600, "Los cuatro códigos distintos de GitHub",
            "Cuatro tarjetas. 1) Código de la app autenticadora TOTP, de 6 dígitos: aparece tras la contraseña si tienes 2FA, se escribe en el navegador y cambia cada pocos segundos. "
            "2) Código de recuperación 2FA: solo si perdiste el segundo factor, se escribe en el navegador en More options, es de un solo uso. "
            "3) Código de verificación de dispositivo: llega al correo cuando entras desde un dispositivo nuevo sin 2FA, se escribe en el navegador y vale una hora. "
            "4) Código de un solo uso de gh con formato XXXX-XXXX: aparece en la terminal al ejecutar gh auth login, se escribe en github.com/login/device y caduca en unos 15 minutos. "
            "Regla: un flujo a la vez y nunca pegar un código en un chat.")
    s.text(16, 30, "Cuatro códigos, cuatro lugares", 20, 800, MID)
    s.text(16, 50, "Si GitHub te pide «un código», primero averigua cuál de estos es", 13.5, 500, SOFT)
    cards = [
        (12, 70, "1 · App autenticadora (TOTP)", "6 dígitos", VIO, VIOS,
         ["Aparece: al iniciar sesión, después de la contraseña, si activaste 2FA.",
          "Se escribe: en el navegador, en github.com.",
          "Caduca: cambia cada pocos segundos."]),
        (406, 70, "2 · Código de recuperación 2FA", "de un solo uso", ORA, ORAS,
         ["Aparece: no llega solo; lo guardaste al activar 2FA.",
          "Se escribe: en el navegador, en «More options».",
          "Caduca: cada código sirve una sola vez."]),
        (12, 290, "3 · Verificación de dispositivo", "llega al correo", TEAL, TEALS,
         ["Aparece: al entrar desde un dispositivo nuevo, sin 2FA.",
          "Se escribe: en el navegador; el código llega a tu correo.",
          "Caduca: vale una hora."]),
        (406, 290, "4 · Código de gh", "formato XXXX-XXXX", BLUE, BLUES,
         ["Aparece: en la terminal, al ejecutar gh auth login.",
          "Se escribe: en github.com/login/device (en el navegador).",
          "Caduca: unos 15 minutos; repite el comando si pasó."]),
    ]
    for x, y, t, sub, c, cs, lines in cards:
        s.rect(x, y, 382, 200, cs, c, 2, 14)
        s.rect(x, y, 382, 44, c, None, 0, 14); s.rect(x, y + 24, 382, 20, c, None, 0, 0)
        s.text(x + 16, y + 28, t, 15, 800, WHITE)
        s.badge(x + 366, y + 60, sub, c, WHITE, 12, 700, 0.3, anchor="end")
        yy = y + 100
        for ln in lines:
            last = s.para(x + 16, yy, ln, 352, 13.5, 400, INK, lh=17)
            yy = last + 26
    s.rect(12, 506, 776, 76, MID, None, 0, 14)
    s.icon_warn(40, 544, 14, ORAB)
    s.text(66, 535, "Regla de oro: un flujo a la vez, y ningún código va a un chat.", 16, 800, WHITE)
    s.text(66, 558, "Ni al chat de la clase, ni a un prompt, ni a un repositorio. Los de recuperación se guardan sin conexión.", 12.5, 500, "#D9D6EE")
    done(s, "github_cuatro_codigos")


def flujo_gh_login():
    s = Svg(800, 470, "Flujo de gh auth login con código de dispositivo",
            "Cinco pasos en orden. 1) En PowerShell escribes gh auth login y eliges GitHub.com y HTTPS. 2) La terminal muestra un código de un solo uso con formato XXXX-XXXX (en el dibujo es un ejemplo falso). "
            "3) Pulsas Enter y se abre el navegador en github.com/login/device. 4) En el navegador inicias sesión, completas tu 2FA si la tienes, escribes el código y autorizas. "
            "5) Vuelves a la terminal y ejecutas gh auth status para comprobar que la sesión quedó iniciada.")
    s.text(16, 30, "gh auth login: la terminal y el navegador se pasan un código", 19, 800, MID)
    s.text(16, 50, "Tú haces cada paso; nadie más necesita tus códigos", 13.5, 500, SOFT)
    # terminal (izquierda)
    s.rect(12, 70, 372, 300, MID, None, 0, 14)
    s.rect(12, 70, 372, 28, GRAPH, None, 0, 14); s.rect(12, 84, 372, 14, GRAPH, None, 0, 0)
    s.text(26, 90, "Windows PowerShell", 12.5, 600, "#C9CCE0")
    lines = [("PS> gh auth login", TEALB), ("? Where do you use GitHub?  GitHub.com", "#D9D6EE"),
             ("? Preferred protocol: HTTPS", "#D9D6EE"),
             ("! First copy your one-time code: ", "#D9D6EE"), ("     ABCD-1234   (ejemplo falso)", ORAB),
             ("Press Enter to open github.com in your browser", "#D9D6EE"),
             ("... (autorizas en el navegador) ...", "#D9D6EE"), ("[confirmación de sesión iniciada]", TEALB)]
    for i, (t, c) in enumerate(lines):
        s.text(26, 124 + i * 26, t, 12.8, 500, c, mono=True)
    # navegador (derecha)
    s.rect(416, 70, 372, 300, WHITE, VIO, 2, 14)
    s.rect(416, 70, 372, 34, VIOS, VIO, 2, 14); s.rect(416, 90, 372, 14, VIOS, None, 0, 0)
    s.rect(436, 78, 250, 18, WHITE, RULE2, 1.2, 9)
    s.text(446, 91, "github.com/login/device", 12.5, 600, MID, mono=True)
    s.text(436, 140, "Device Activation", 16, 800, MID)
    s.text(436, 164, "Escribe el código que mostró tu terminal", 13, 400, SOFT)
    for i, ch in enumerate("ABCD-1234"):
        x = 436 + i * 34
        if ch == "-":
            s.text(x + 14, 212, "-", 20, 700, SOFT, "middle")
        else:
            s.rect(x, 186, 30, 38, IVORY, RULE2, 1.5, 6)
            s.text(x + 15, 213, ch, 18, 700, MID, "middle", mono=True)
    s.rect(436, 244, 120, 34, VIO, None, 0, 8)
    s.text(496, 266, "Continue", 14, 700, WHITE, "middle")
    s.text(436, 306, "Si tienes 2FA, GitHub pide antes", 13, 500, SOFT)
    s.text(436, 324, "tu código de la app (código 1).", 13, 500, SOFT)
    s.text(436, 350, "Después: Authorize (Autorizar)", 13, 700, TEAL)
    s.arrow([(384, 190), (416, 190)], ORA, 3, head=11)
    # pasos inferiores
    steps = ["1 Escribe gh auth login", "2 Copia el código XXXX-XXXX", "3 Abre /login/device y pégalo", "4 Autoriza (con tu 2FA)", "5 gh auth status"]
    xs = [12, 170, 328, 486, 644]
    for x, t in zip(xs, steps):
        s.rect(x, 392, 144, 62, TEALS, TEAL, 1.6, 10)
        s.para(x + 10, 414, t, 126, 12.6, 700, MID, lh=15.5)
    for x in xs[:-1]:
        s.arrow([(x + 144, 423), (x + 158, 423)], TEAL, 2.4, head=8)
    done(s, "flujo_gh_auth_login")


def flujo_local_a_pages():
    s = Svg(800, 410, "De carpeta local a sitio publicado con GitHub Pages",
            "Seis estaciones de izquierda a derecha. Tu carpeta local con index.html y .gitignore; git add y git commit guardan una versión en tu computadora; gh repo create con push la sube al repositorio en GitHub; "
            "en Settings Pages eliges Deploy from a branch, rama main y carpeta raíz; GitHub construye el sitio; la URL pública es usuario.github.io/repositorio. "
            "El archivo .env queda fuera por el .gitignore y nunca sube. Pages solo sirve archivos estáticos.")
    s.text(16, 30, "Del proyecto local a una URL pública", 20, 800, MID)
    s.text(16, 50, "Seis estaciones; la clave nunca viaja", 13.5, 500, SOFT)
    st = [("Tu carpeta", "index.html, styles.css, .gitignore", VIO, VIOS),
          ("git add + commit", "Guarda una versión en TU compu", VIO, VIOS),
          ("gh repo create --push", "Sube esa versión a GitHub", TEAL, TEALS),
          ("Repositorio", "Tu proyecto ya vive en github.com", TEAL, TEALS),
          ("Settings → Pages", "Deploy from a branch · main · root", ORA, ORAS),
          ("URL pública", "El enlace termina en github.io", ORA, ORAS)]
    w = 118; gap = 13.6
    for i, (t, b, c, cs) in enumerate(st):
        x = 12 + i * (w + gap)
        s.rect(x, 90, w, 150, cs, c, 2, 12)
        s.circle(x + 18, 108, 12, c); s.text(x + 18, 113, str(i + 1), 14, 800, WHITE, "middle")
        s.para(x + 8, 146, t, w - 16, 14, 800, MID, lh=17)
        s.para(x + 8, 192, b, w - 16, 12.4, 400, SOFT, lh=15)
        if i < 5:
            s.arrow([(x + w, 165), (x + w + gap, 165)], SOFT, 2.4, head=8)
    # zonas
    s.rect(12, 252, 2 * w + gap, 6, VIO, None, 0, 3); s.text(12, 276, "En tu computadora", 13.5, 700, VIOD)
    s.rect(12 + 2 * (w + gap), 252, 2 * w + gap, 6, TEAL, None, 0, 3); s.text(12 + 2 * (w + gap), 276, "En GitHub", 13.5, 700, TEAL)
    s.rect(12 + 4 * (w + gap), 252, 2 * w + gap, 6, ORA, None, 0, 3); s.text(12 + 4 * (w + gap), 276, "En Internet (público)", 13.5, 700, ORA)
    # .env
    s.rect(12, 304, 380, 92, REDS, RED, 1.8, 12)
    s.icon_cross(40, 332, 12)
    s.text(62, 330, ".env NO sube", 15, 800, REDD)
    s.para(62, 350, "El .gitignore lo deja fuera. Si ya estaba commiteado, hay que revocar la clave.", 318, 12.8, 400, INK, lh=16)
    s.rect(408, 304, 380, 92, MID, None, 0, 12)
    s.icon_lock(424, 322, 26, TEALB)
    s.text(462, 330, "Pages solo sirve estáticos", 15, 800, WHITE)
    s.para(462, 350, "No ejecuta Python ni FastAPI y no guarda secretos: todo lo publicado lo lee cualquiera.", 312, 12.8, 400, "#D9D6EE", lh=16)
    done(s, "flujo_local_a_pages")


if __name__ == "__main__":
    cuatro_codigos(); flujo_gh_login(); flujo_local_a_pages()
    for k, (t, d) in ALT.items():
        print(f"## {k}.svg\n\n**Título:** {t}\n\n**Descripción:** {d}\n")
