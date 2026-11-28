import sys
sys.path.insert(0, "/workspace/Clases-Prueba-TL/TOP_LEARNING_E1601_2_BIBLIOTECA_2026_11_22/fuentes_editables/design")
from svgkit import *
OUT = "/workspace/Clases-Prueba-TL/TOP_LEARNING_E1601_2_BIBLIOTECA_2026_11_22/recursos_visuales/diagramas/vercel_excel_local_vs_function.svg"
TITLE = "Por qué una Vercel Function no lee el Excel de tu laptop"
DESC = ("Diagrama de tres zonas de izquierda a derecha. A la izquierda, tu laptop con el archivo Puerto_AM_Base_Datos_DEMO.xlsx, "
        "que solo existe en ese equipo. En el centro, una Vercel Function en la nube de Vercel, con sistema de archivos de solo lectura "
        "y una carpeta temporal /tmp que es efímera y propia de cada instancia. Una flecha punteada roja del Excel hacia la Function "
        "indica que no hay lectura en vivo. A la derecha, una base de datos externa como Supabase, donde sí persisten los datos. "
        "Una flecha verde lleva los datos del Excel a la base mediante exportación o sincronización, y otra flecha lleva las lecturas "
        "y escrituras de la Function a la base.")
s = Svg(800, 468, TITLE, DESC)
s.text(16, 30, "El Excel de tu laptop no existe para la nube", 20, 800, MID)
s.text(16, 50, "Una Function corre en servidores de Vercel, no en tu computadora", 13.5, 500, SOFT)
# zonas
s.rect(16, 74, 210, 290, VIOS, VIO, 2, 14)
s.text(121, 100, "Tu laptop", 17, 800, VIOD, "middle")
s.rect(310, 74, 210, 290, TEALS, TEAL, 2, 14)
s.text(415, 100, "Nube de Vercel", 17, 800, TEAL, "middle")
s.rect(604, 74, 180, 290, ORAS, ORA, 2, 14)
s.text(694, 100, "Base externa", 17, 800, ORA, "middle")
# laptop
s.node(30, 130, 182, 86, "Excel de Puerto A&M", ["Puerto_AM_Base_", "Datos_DEMO.xlsx"], WHITE, VIO, tsize=14, ssize=12.5)
s.node(30, 236, 182, 100, "Ruta local", ["C:\\Users\\…\\datos.xlsx", "No es una dirección de Internet"], WHITE, RULE2, tsize=14, ssize=12.5, dash="5 4")
# function
s.node(324, 130, 182, 86, "Vercel Function", ["Tu FastAPI, bajo demanda"], WHITE, TEAL, tsize=15, ssize=12.5)
s.node(324, 236, 182, 100, "Disco de la Function", ["Solo lectura + /tmp efímero", "Se pierde al detenerse"], WHITE, RED, tsize=14, ssize=12.5, dash="5 4")
# db
s.icon_db(676, 118, 36, 40, ORA)
s.node(618, 170, 152, 76, "Supabase (Postgres)", ["Datos que persisten"], WHITE, ORA, tsize=14, ssize=12.5)
s.node(618, 262, 152, 74, "Pedidos y reservas", ["Sobreviven a reinicios"], WHITE, RULE2, tsize=13.5, ssize=12.5)
# flechas
s.arrow([(212, 173), (324, 173)], RED, 2.6, dash="7 6")
s.icon_cross(268, 173, 11, RED)
s.text(268, 146, "sin lectura", 12.5, 700, RED, "middle")
s.text(268, 160, "en vivo", 12.5, 700, RED, "middle")
s.arrow([(506, 200), (618, 208)], TEAL, 2.6)
s.text(562, 190, "lee y escribe", 12.5, 700, TEAL, "middle")
# sincronizacion
s.path("M121 340 L121 400 L694 400 L694 340", "none", TEAL, 2.6)
s.arrow([(694, 380), (694, 342)], TEAL, 2.6)
s.rect(210, 386, 420, 28, WHITE, None, 0, 6)
s.text(420, 405, "Exportar o sincronizar (lo diseñas y lo pruebas)", 13.5, 700, TEAL, "middle")
s.icon_warn(30, 448, 9, ORA)
s.text(46, 453, "Cada cambio del Excel exige exportar, subir y volver a desplegar; la nube no lo ve sola.", 12.5, 600, INK)
s.save(OUT)
print("ok")
