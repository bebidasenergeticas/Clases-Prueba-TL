// Chat de demostración: respuestas predefinidas, sin IA y sin claves.
const log = document.getElementById("log");
const reglas = [
  { palabras: ["menu", "carta", "platillo"],
    texto: "La carta DEMO está arriba: seis platillos ficticios." },
  { palabras: ["horario", "abren", "hora"],
    texto: "Horario DEMO: martes a domingo de 13:00 a 22:00." },
  { palabras: ["reserva", "mesa"],
    texto: "Esto es una demo estática: no se guarda ninguna reserva." },
];
const SIN_REGLA =
  "Respuesta predefinida: no entiendo eso. La IA real requiere un backend.";

function agregar(clase, texto) {
  const p = document.createElement("p");
  p.className = clase;
  p.textContent = texto;
  log.appendChild(p);
}
function responder(mensaje) {
  const m = mensaje.toLowerCase();
  const regla = reglas.find(function (r) {
    return r.palabras.some(function (w) { return m.includes(w); });
  });
  return regla ? regla.texto : SIN_REGLA;
}
document.getElementById("form").addEventListener("submit", function (e) {
  e.preventDefault();
  const input = document.getElementById("msg");
  const mensaje = input.value.trim();
  if (!mensaje) return;
  agregar("u", "Tú: " + mensaje);
  // Solo modo demostración: con API_BASE_URL vacía no se llama a ningún servidor.
  agregar("a", "Puerto A&M (demo): " + responder(mensaje));
  input.value = "";
});
