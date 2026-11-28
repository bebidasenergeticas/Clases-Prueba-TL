# -*- coding: utf-8 -*-
from lib import *


def build():
    h = []
    h.append('''<section class="cover" data-guide-number="01">
  <div class="cover-top"><span class="brand">Top Learning</span><span>Biblioteca de clase · E1601.2</span></div>
  <div class="cover-main">
    <p class="kicker">Guía 01 de 05 · OpenRouter</p>
    <h1 class="cover-title">Guía 01 · OpenRouter desde cero</h1>
    <p class="cover-subtitle">API keys seguras, modelos gratuitos consultados en vivo y el chat del restaurante y del dashboard, paso a paso.</p>
  </div>
  <dl class="cover-meta">
    <div><dt>Grupo</dt><dd>E1601.2 — Inteligencia Artificial</dd></div>
    <div><dt>Módulo</dt><dd>Vibe Coding y Análisis de Datos · Semana 13/28, Nivel 1</dd></div>
    <div><dt>Profesor</dt><dd>Kevin Daniel Martínez Orozco —<br>Profesor de IA Aplicada y Automatización</dd></div>
    <div><dt>Número de guía</dt><dd>Guía 01 de 05</dd></div>
    <div><dt>Fecha de la clase</dt><dd>Fecha de la clase: 22/11/2026</dd></div>
    <div><dt>Verificación técnica</dt><dd>Verificación técnica: 23/11/2026</dd></div>
  </dl>
</section>

<section class="toc-page">
  <h1 class="toc-title">Contenido</h1>
  <nav class="toc" data-auto aria-label="Tabla de contenido"></nav>
</section>
''')

    h.append('''<section class="chapter unnumbered" id="como-usar">
  <header class="chapter-head">
    <p class="chapter-kicker">Antes de empezar</p>
    <h1 class="chapter-title">Cómo usar esta guía</h1>
    <p class="lead">Esta guía te lleva de <strong>cero</strong> a un chat que responde con un modelo gratuito de OpenRouter <strong>sin exponer tu API key</strong>. Si te perdiste en la clase (alrededor del minuto 01:05), empieza en el capítulo 2.</p>
  </header>

  <h2 class="no-toc">Lo que vas a lograr</h2>
  <div class="checklist-box"><h3>Al terminar podrás…</h3>
    <ul class="checklist">
      <li>Crear una API key con <strong>nombre, límite y caducidad</strong>, y revocarla si hace falta.</li>
      <li>Encontrar un modelo gratuito <strong>hoy</strong> (no «el» modelo de la clase) y comprobar su disponibilidad en vivo.</li>
      <li>Hacer una petición desde <strong>Python</strong> y desde <strong>PowerShell / curl</strong> en Windows.</li>
      <li>Conectar un <strong>backend</strong> a un chat de Puerto A&amp;M sin que la clave llegue al navegador.</li>
      <li>Separar dos asistentes con su <code>soul.md</code> y diagnosticar 401, 402, 404, 429, 5xx y CORS.</li>
    </ul>
  </div>

  <h2 class="no-toc">Etiquetas: qué pasó en clase y qué se añadió después</h2>
  <p>Cada fragmento lleva una etiqueta de origen. Aquí las tres que más importan en esta guía, con ejemplos reales de lo que vas a leer:</p>
  <table class="table">
    <thead><tr><th style="width:44mm">Etiqueta</th><th>Qué significa en esta guía</th><th>Ejemplo</th></tr></thead>
    <tbody>
      <tr><td><span class="tag en-clase"></span></td><td>Ocurrió en la sesión del 22/11/2026 (≈ 01:05–01:35 para OpenRouter).</td><td>El profesor creó una key de 7 días y probó el chat del dashboard.</td></tr>
      <tr><td><span class="tag complemento"></span></td><td>Recomendación del profesor posterior o ampliada; no es documentación oficial.</td><td>Poner caducidad de 7 días a las keys de práctica.</td></tr>
      <tr><td><span class="tag actualizacion"></span></td><td>Dato de documentación oficial, con URL y fecha de verificación.</td><td>Límites de los modelos <code>:free</code>.</td></tr>
      <tr><td><span class="tag aclaracion"></span></td><td>Matiz técnico posterior, con fuente primaria.</td><td>Una API en la nube no es procesamiento local.</td></tr>
      <tr><td><span class="tag pendiente"></span></td><td>No se pudo comprobar en esta producción.</td><td>Las pantallas que exigen sesión iniciada.</td></tr>
    </tbody>
  </table>
  <p class="small muted">También verás <span class="tag prompt-mejorado"></span>, <span class="tag demo"></span> y <span class="tag reconstruccion"></span>.</p>
''')

    h.append('''
  <aside class="callout key-warning">
    <p class="callout-title">NUNCA pegues una API key en el chat de clases, en código frontend o en GitHub.</p>
    <p>Solo vive en el <strong>backend</strong>, en una variable de entorno o en un <code>.env</code> que nunca se sube. Si ya la expusiste, <strong>revócala de inmediato</strong> y crea otra (capítulo 2, «Si ya la expusiste»).</p>
  </aside>
''')

    h.append('''
  <h2 class="no-toc">Qué se verificó el 23/11/2026 y qué no</h2>
  <p>Esta guía distingue con honestidad lo comprobado de lo que depende de tu cuenta. Ninguna prueba usó una clave real.</p>
  <table class="table">
    <thead><tr><th>Elemento</th><th style="width:30mm">Estado</th><th>Cómo se comprobó</th></tr></thead>
    <tbody>
      <tr><td>Catálogo de modelos gratuitos y su disponibilidad</td><td class="ok">Verificado</td><td>Consulta real al catálogo público (477 modelos de texto; 13 gratuitos tras filtrar).</td></tr>
      <tr><td>Errores 401 reales</td><td class="ok">Verificado</td><td>Peticiones reales con claves <strong>falsas</strong> y sin clave (capítulo 7).</td></tr>
      <tr><td>Scripts Python y curl</td><td class="ok">Verificado</td><td>Ejecutados en Linux contra el servicio real (401) y contra un servidor simulado local (éxito, 429, 402…).</td></tr>
      <tr><td>Respuesta 200, 402, 403, 429 y 5xx reales</td><td class="warn">Pendiente</td><td>Exigen clave válida; se simularon en local. Tú compruebas el 200 en X-OR-03.</td></tr>
      <tr><td>Registro, pantalla «Keys» y ajustes de privacidad</td><td class="warn">Pendiente</td><td>Requieren sesión: se enseñan con esquemas rotulados y documentación oficial.</td></tr>
      <tr><td>Comandos de PowerShell en Windows</td><td class="warn">Pendiente</td><td>Sintaxis estándar; no se ejecutaron en un Windows real.</td></tr>
    </tbody>
  </table>
</section>
''')
    return "\n".join(h)
